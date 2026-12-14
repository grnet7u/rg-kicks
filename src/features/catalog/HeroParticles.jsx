import { useEffect, useRef } from 'react';
import { heroTheme, paintTones } from './heroTheme.js';

/**
 * HeroParticles — WebGL monochrome particle visual for the R&G kicks hero.
 *
 * variant:
 *   'ball'     — rotating basketball made of particles (3D, seams left empty)
 *   'wordmark' — "R&G / KICKS" text with rising embers
 *   'emblem'   — R&G hexagon emblem (ink → muted, left to right)
 *   'cycle'    — morphs ball → wordmark → emblem every `interval` ms
 *
 * Colours follow the site theme (data-theme, else the OS): dark = light ink with additive glow,
 * light = dark ink with normal blending (additive white would vanish on a white page).
 *
 * Usage: put it as the FIRST child of a `relative overflow-hidden` container.
 * The canvas fills that container; pointer events are read from the container.
 */

const SHAPES = ['ball', 'wordmark', 'emblem'];

const VS = `
  attribute vec3 aPos;   // x, y (css px), alpha
  attribute vec4 aCol;   // r, g, b, phase
  attribute float aSize;
  uniform vec2 uRes; uniform float uTime; uniform float uDpr;
  varying vec3 vCol; varying float vA;
  void main(){
    vec2 p = aPos.xy;
    p.x += sin(uTime*1.3 + aCol.a*6.283) * 0.6;
    p.y += cos(uTime*1.1 + aCol.a*4.0) * 0.6;
    vec2 clip = (p / uRes) * 2.0 - 1.0; clip.y = -clip.y;
    gl_Position = vec4(clip, 0.0, 1.0);
    float tw = 0.55 + 0.45 * sin(uTime*2.2 + aCol.a*40.0);
    gl_PointSize = aSize * uDpr * (0.8 + 0.4*tw);
    vCol = aCol.rgb; vA = aPos.z * tw;
  }`;
const FS = `
  precision mediump float;
  varying vec3 vCol; varying float vA;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vA;
    gl_FragColor = vec4(vCol * a, a);
  }`;

export default function HeroParticles({
  variant = 'cycle',
  text = 'R&G',
  subtext = 'KICKS',
  interval = 7000,
  className = '',
}) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const gl = canvas?.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!canvas || !host || !gl) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- GL setup ---------- */
    // A GPU/driver failure leaves the canvas empty instead of throwing and taking the home page down.
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vsh = compile(gl.VERTEX_SHADER, VS);
    const fsh = compile(gl.FRAGMENT_SHADER, FS);
    const prog = gl.createProgram();
    if (vsh) gl.attachShader(prog, vsh);
    if (fsh) gl.attachShader(prog, fsh);
    gl.linkProgram(prog);
    if (!vsh || !fsh || !gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog); gl.deleteShader(vsh); gl.deleteShader(fsh);
      return undefined;
    }
    gl.useProgram(prog);
    const loc = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aCol: gl.getAttribLocation(prog, 'aCol'),
      aSize: gl.getAttribLocation(prog, 'aSize'),
      uRes: gl.getUniformLocation(prog, 'uRes'),
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uDpr: gl.getUniformLocation(prog, 'uDpr'),
    };
    const bufPos = gl.createBuffer();
    const bufCol = gl.createBuffer();
    const bufSize = gl.createBuffer();
    gl.enable(gl.BLEND);
    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const readTheme = () => heroTheme(document.documentElement.dataset.theme, darkQuery.matches);
    let theme = readTheme();
    // The fragment shader outputs premultiplied colour, so normal blending is ONE, ONE_MINUS_SRC_ALPHA.
    const applyBlend = () =>
      theme === 'dark' ? gl.blendFunc(gl.ONE, gl.ONE) : gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    applyBlend();

    /* ---------- state ---------- */
    let W = 0, H = 0, DPR = 1, N = 0, L = null;
    let shapes = {};
    let current = variant === 'cycle' ? 'ball' : variant;
    let cycleIdx = 0;
    let x, y, vx, vy, pos, col, colTarget, size, eLife, eWait, eSpeed;
    let colDirty = 0;
    const pointer = { x: 0, y: 0, active: false };
    let introDone = reduced;
    let raf = 0, rt = 0, visible = true, cancelled = false;
    const start = performance.now();
    let last = start, lastSwitch = start;
    const fontFamily = `${getComputedStyle(document.body).fontFamily || 'system-ui'}, sans-serif`;

    // The canvas has its own hero column, so shapes sit centred at full strength.
    const layout = () => ({ cx: W * 0.5, cy: H * 0.5, S: Math.min(W * 0.8, H * 0.85), fade: 1 });

    /* ---------- 2D shapes: draw → sample pixels ---------- */
    const fitFont = (ctx, str, maxW, px) => {
      ctx.font = `900 ${px}px ${fontFamily}`;
      const s = px * Math.min(1, maxW / ctx.measureText(str).width);
      ctx.font = `900 ${s}px ${fontFamily}`;
      return s;
    };

    function sample2D(draw) {
      const off = document.createElement('canvas');
      off.width = W; off.height = H;
      const ctx = off.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      draw(ctx);
      const d = ctx.getImageData(0, 0, W, H).data;
      const pts = [];
      for (let py = 0; py < H; py += 2)
        for (let px = 0; px < W; px += 2)
          if (d[(py * W + px) * 4 + 3] > 128) pts.push(px, py);
      return pts;
    }

    function makeShape2D(name) {
      const { cx, cy, S } = L;
      const pts = sample2D((ctx) => {
        if (name === 'emblem') {
          const R = S / 2;
          ctx.lineWidth = S * 0.07; ctx.lineJoin = 'round';
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 180) * (60 * i - 90);
            const px = cx + R * Math.cos(a), py = cy + R * Math.sin(a);
            if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
          }
          ctx.closePath(); ctx.stroke();
          const fs = fitFont(ctx, text, S * 0.62, S * 0.4);
          ctx.fillText(text, cx, cy + fs * 0.04);
        } else {
          // "R&G | KICKS" in one line, like BrandMark: italic R&G, a rule, then upright caps.
          ctx.font = `italic 900 100px ${fontFamily}`; const wa = ctx.measureText(text).width;
          ctx.font = `900 100px ${fontFamily}`; const wb = ctx.measureText(subtext).width;
          const f = Math.min((100 * W * 0.9) / (wa + wb + 60), H * 0.35); // 60 = 0.3em gap on each side of the rule
          const g = f * 0.3;
          let x0 = cx - ((wa + wb) * f / 100 + 2 * g) / 2;
          ctx.textAlign = 'left';
          ctx.font = `italic 900 ${f}px ${fontFamily}`; ctx.fillText(text, x0, cy);
          x0 += (wa * f) / 100 + g;
          ctx.fillRect(x0 - Math.max(f * 0.03, 1.5), cy - f * 0.42, Math.max(f * 0.06, 3), f * 0.84);
          ctx.font = `900 ${f}px ${fontFamily}`; ctx.fillText(subtext, x0 + g, cy);
        }
      });
      const M = pts.length / 2;
      if (!M) return null;
      let minY = Infinity, maxY = -Infinity;
      for (let j = 0; j < M; j++) { const v = pts[j * 2 + 1]; if (v < minY) minY = v; if (v > maxY) maxY = v; }
      const emberLine = minY + (maxY - minY) * 0.3;
      const left = cx - S / 2;
      const tX = new Float32Array(N), tY = new Float32Array(N);
      const tone = new Float32Array(N), ember = new Uint8Array(N);
      for (let i = 0; i < N; i++) {
        const j = (Math.random() * M) | 0;
        tX[i] = pts[j * 2] + (Math.random() - 0.5) * 2;
        tY[i] = pts[j * 2 + 1] + (Math.random() - 0.5) * 2;
        const sparkle = Math.random() < 0.08;
        if (sparkle) tone[i] = 0;
        else if (name === 'emblem') tone[i] = Math.min(1, ((tX[i] - left) / S) * 0.85 + Math.random() * 0.15);
        else tone[i] = 0.15 + 0.85 * Math.random() ** 0.7;
        ember[i] = !reduced && tY[i] < emberLine && Math.random() < 0.1 ? 1 : 0;
      }
      return { dynamic: false, tX, tY, tone, ember };
    }

    /* ---------- 3D basketball ---------- */
    // Particles cover the sphere surface; seams are left EMPTY (dark grooves),
    // which is what makes it read as a basketball.
    function makeBall() {
      const sph = new Float32Array(N * 3), tone = new Float32Array(N);
      const d = 0.62, gap = 0.055;
      const nearSeam = (px, py, pz) =>
        Math.abs(px) < gap ||                 // vertical great circle
        Math.abs(pz) < gap ||                 // horizontal great circle
        Math.abs(Math.abs(px) - d) < gap;     // two curved side seams
      for (let i = 0; i < N; i++) {
        let px, py, pz;
        do {
          const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
          px = s * Math.cos(th); py = u; pz = s * Math.sin(th);
        } while (nearSeam(px, py, pz));
        sph[i * 3] = px; sph[i * 3 + 1] = py; sph[i * 3 + 2] = pz;
        tone[i] = Math.random() < 0.06 ? 0 : 0.35 + Math.random() * 0.25;
      }
      return {
        dynamic: true, sph, tone, ember: new Uint8Array(N),
        tX: new Float32Array(N), tY: new Float32Array(N), light: new Float32Array(N),
      };
    }

    // rotate (Y spin + X tilt), project, and compute per-particle lighting
    const LX = -0.45, LY = -0.55, LZ = 0.7; // light from top-left-front (normalized below)
    const LN = Math.hypot(LX, LY, LZ);
    function ballTargets(s, t) {
      const { cx, cy, S } = L, R = S * 0.46;
      const ay = reduced ? 0.6 : t * 0.35, ax = 0.35;
      const cY = Math.cos(ay), sY = Math.sin(ay), cX = Math.cos(ax), sX = Math.sin(ax);
      for (let i = 0; i < N; i++) {
        const px = s.sph[i * 3], py = s.sph[i * 3 + 1], pz = s.sph[i * 3 + 2];
        const x1 = px * cY - pz * sY, z1 = px * sY + pz * cY;
        const y2 = py * cX - z1 * sX, z2 = py * sX + z1 * cX;
        s.tX[i] = cx + x1 * R;
        s.tY[i] = cy + y2 * R;
        if (z2 < 0) { s.light[i] = 0.05; continue; }          // back side: nearly hidden
        const lam = Math.max(0, (x1 * LX + y2 * LY + z2 * LZ) / LN);
        const rim = Math.pow(1 - z2, 3) * 0.5;                 // glowing edge
        s.light[i] = Math.min(1.4, 0.5 + 0.9 * lam + rim);
      }
    }

    /* ---------- build / switch ---------- */
    function build(scatter) {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = host.clientWidth; H = host.clientHeight;
      if (!W || !H) return;
      canvas.width = W * DPR; canvas.height = H * DPR;
      gl.viewport(0, 0, canvas.width, canvas.height);
      L = layout();
      N = W >= 768 ? 12000 : 6000;

      const names = variant === 'cycle' ? SHAPES : [variant];
      shapes = {};
      for (const n of names) {
        const s = n === 'ball' ? makeBall() : makeShape2D(n);
        if (s) shapes[n] = s;
      }
      if (!shapes[current]) current = Object.keys(shapes)[0];
      if (!current) return;
      const s = shapes[current];
      if (s.dynamic) ballTargets(s, 0);

      x = new Float32Array(N); y = new Float32Array(N);
      vx = new Float32Array(N); vy = new Float32Array(N);
      pos = new Float32Array(N * 3);
      eLife = new Float32Array(N); eWait = new Float32Array(N); eSpeed = new Float32Array(N);
      size = new Float32Array(N);
      col = new Float32Array(N * 4);
      colTarget = paintTones(s.tone, theme);
      for (let i = 0; i < N; i++) {
        x[i] = scatter && !reduced ? Math.random() * W : s.tX[i];
        y[i] = scatter && !reduced ? Math.random() * H : s.tY[i];
        size[i] = Math.random() < 0.08 ? 2.6 + Math.random() * 1.2 : 1.3 + Math.random() * 1.5;
        col[i * 4] = colTarget[i * 4]; col[i * 4 + 1] = colTarget[i * 4 + 1]; col[i * 4 + 2] = colTarget[i * 4 + 2];
        col[i * 4 + 3] = Math.random(); // phase
        eWait[i] = Math.random() * 6; eSpeed[i] = 0.25 + Math.random() * 0.6;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, bufCol); gl.bufferData(gl.ARRAY_BUFFER, col, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufSize); gl.bufferData(gl.ARRAY_BUFFER, size, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufPos); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
    }

    function switchTo(name) {
      if (!shapes[name]) return;
      current = name;
      colTarget = paintTones(shapes[name].tone, theme);
      colDirty = 90;
      eLife.fill(0);
      for (let i = 0; i < N; i++) { vx[i] += (Math.random() - 0.5) * 8; vy[i] += (Math.random() - 0.5) * 8; }
    }

    // Theme switch: recolour instantly and swap blending; geometry and motion stay as they are.
    function applyTheme() {
      const next = readTheme();
      if (next === theme) return;
      theme = next;
      applyBlend();
      if (!N || !shapes[current]) return;
      colTarget = paintTones(shapes[current].tone, theme);
      paintTones(shapes[current].tone, theme, col); // keeps each particle's phase in col[i*4+3]
      colDirty = 0;
      gl.bindBuffer(gl.ARRAY_BUFFER, bufCol); gl.bufferSubData(gl.ARRAY_BUFFER, 0, col);
    }

    /* ---------- per-frame ---------- */
    function update(dt, t) {
      const s = shapes[current];
      if (s.dynamic) ballTargets(s, t);
      const k = s.dynamic ? 0.08 : 0.022, damp = s.dynamic ? 0.8 : 0.86;
      const R = 90, R2 = R * R, fade = L.fade;
      for (let i = 0; i < N; i++) {
        let a = 1;
        if (s.ember[i] && introDone) {
          if (eLife[i] > 0) {
            y[i] -= eSpeed[i];
            x[i] += Math.sin(t * 2 + i) * 0.35;
            eLife[i] -= dt * 0.25;
            if (eLife[i] <= 0) { x[i] = s.tX[i]; y[i] = s.tY[i]; vx[i] = vy[i] = 0; eWait[i] = 1 + Math.random() * 5; }
            pos[i * 3] = x[i]; pos[i * 3 + 1] = y[i]; pos[i * 3 + 2] = Math.max(eLife[i], 0) * fade;
            continue;
          }
          eWait[i] -= dt;
          if (eWait[i] <= 0) eLife[i] = 1;
        }
        vx[i] += (s.tX[i] - x[i]) * k;
        vy[i] += (s.tY[i] - y[i]) * k;
        if (pointer.active) {
          const dx = x[i] - pointer.x, dy = y[i] - pointer.y, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.01) {
            const d = Math.sqrt(d2), f = (1 - d / R) * 3.2;
            vx[i] += (dx / d) * f; vy[i] += (dy / d) * f;
          }
        }
        vx[i] *= damp; vy[i] *= damp;
        x[i] += vx[i]; y[i] += vy[i];
        if (s.dynamic) a = s.light[i];
        pos[i * 3] = x[i]; pos[i * 3 + 1] = y[i]; pos[i * 3 + 2] = a * fade;
      }
      if (colDirty > 0) {
        colDirty--;
        for (let i = 0; i < N * 4; i++) if ((i & 3) !== 3) col[i] += (colTarget[i] - col[i]) * 0.08;
        gl.bindBuffer(gl.ARRAY_BUFFER, bufCol); gl.bufferSubData(gl.ARRAY_BUFFER, 0, col);
      }
    }

    const bindAttr = (buf, l, n) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0);
    };

    function render(t) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufPos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
      bindAttr(bufPos, loc.aPos, 3); bindAttr(bufCol, loc.aCol, 4); bindAttr(bufSize, loc.aSize, 1);
      gl.uniform2f(loc.uRes, W, H);
      gl.uniform1f(loc.uTime, reduced ? 0 : t);
      gl.uniform1f(loc.uDpr, DPR);
      gl.drawArrays(gl.POINTS, 0, N);
    }

    function frame(now) {
      if (cancelled) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = (now - start) / 1000;
      if (!introDone && t > 2.5) introDone = true;
      if (variant === 'cycle' && !reduced && introDone && now - lastSwitch > interval) {
        lastSwitch = now;
        cycleIdx = (cycleIdx + 1) % SHAPES.length;
        switchTo(SHAPES[cycleIdx]);
      }
      if (visible && N && shapes[current]) { update(dt, t); render(t); }
      raf = requestAnimationFrame(frame);
    }

    /* ---------- events ---------- */
    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.active = true;
    };
    const onLeave = () => { pointer.active = false; };
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(host);
    let firstResize = true;
    const ro = new ResizeObserver(() => {
      if (firstResize) { firstResize = false; return; }
      clearTimeout(rt);
      rt = setTimeout(() => build(false), 150);
    });
    ro.observe(host);
    const mo = new MutationObserver(applyTheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    darkQuery.addEventListener('change', applyTheme);

    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (cancelled) return;
      build(true);
      raf = requestAnimationFrame(frame);
    });

    /* ---------- cleanup (route change / StrictMode) ---------- */
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(rt);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      darkQuery.removeEventListener('change', applyTheme);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      gl.deleteBuffer(bufPos); gl.deleteBuffer(bufCol); gl.deleteBuffer(bufSize);
      gl.deleteProgram(prog); gl.deleteShader(vsh); gl.deleteShader(fsh);
    };
  }, [variant, text, subtext, interval]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
