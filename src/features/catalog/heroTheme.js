// Copy of --color-ink / --color-muted in styles.css: a WebGL canvas cannot resolve light-dark() tokens.
export const HERO_PALETTE = {
  dark: { ink: [245, 246, 248], muted: [163, 167, 174] },
  light: { ink: [13, 14, 16], muted: [91, 95, 102] },
};

// An explicit data-theme wins; anything else (missing or unknown) follows the OS, like styles.css.
export function heroTheme(explicit, prefersDark) {
  if (explicit === 'dark' || explicit === 'light') return explicit;
  return prefersDark ? 'dark' : 'light';
}

// tone 0 = ink (strongest contrast), 1 = muted. Writes rgb (0..1) into out, leaving every 4th slot alone.
export function paintTones(tones, theme, out = new Float32Array(tones.length * 4)) {
  const { ink, muted } = HERO_PALETTE[theme];
  for (let i = 0; i < tones.length; i++) {
    const t = Math.min(1, Math.max(0, tones[i]));
    for (let c = 0; c < 3; c++) out[i * 4 + c] = (ink[c] + (muted[c] - ink[c]) * t) / 255;
  }
  return out;
}
