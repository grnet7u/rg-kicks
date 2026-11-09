// Original side-profile sneaker drawing used until an approved photo is uploaded.
// Colors and collar height come from the product's catalog data; no brand marks are drawn.

export const SWATCHES = {
  black: '#1d1e22', blue: '#2f5fd0', brown: '#7a5232', green: '#3fae4a', grey: '#a2a6ad', multi: '#c45ad6',
  orange: '#ee7a2c', pink: '#ec8fb6', purple: '#5b3a9e', red: '#d23a32', white: '#f4f4f2', yellow: '#e2b42b',
};

const UPPER = {
  low: 'M18 84C15 68 18 56 30 52C44 48 56 48 66 52C76 57 84 62 96 64C126 66 160 66 180 74C190 78 194 82 192 84Z',
  mid: 'M18 84C14 64 18 44 28 38C42 34 58 36 66 45C76 56 86 62 98 64C128 66 160 66 180 74C190 78 194 82 192 84Z',
  high: 'M18 84C12 60 15 30 25 21C40 16 58 18 64 29C72 46 86 60 98 64C128 66 160 66 180 74C190 78 194 82 192 84Z',
};
const COLLAR_Y = { low: 50, mid: 37, high: 20 };

export default function ShoeArt({ colors = [], height = 'low', className = '' }) {
  const upper = SWATCHES[colors[0]] ?? SWATCHES.grey;
  const accent = SWATCHES[colors[1]] ?? (colors[0] === 'white' ? SWATCHES.black : SWATCHES.white);
  const cut = UPPER[height] ? height : 'low';
  return (
    <svg viewBox="0 0 210 120" aria-hidden="true" className={className}>
      <ellipse cx="105" cy="110" rx="88" ry="5" fill="currentColor" opacity="0.12" />
      {/* outsole + midsole */}
      <path d="M14 92Q12 104 24 105L182 105Q196 104 195 93L194 90L14 90Z" fill="#26272b" />
      <path d="M16 82L192 82Q198 88 194 93L16 93Q11 88 16 82Z" fill="#f4f4f2" stroke="currentColor" strokeOpacity="0.25" />
      {/* upper */}
      <path d={UPPER[cut]} fill={upper} stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
      {/* toe cap and heel counter in the accent color */}
      <path d="M152 67C172 68 189 74 192 84L160 84C158 77 156 71 152 67Z" fill={accent} opacity="0.95" />
      <path d={`M18 84C16 72 17 ${COLLAR_Y[cut] + 12} 22 ${COLLAR_Y[cut] + 8}L36 ${COLLAR_Y[cut] + 12}C33 64 34 76 37 84Z`} fill={accent} opacity="0.95" />
      {/* side panel stripe: an original wave, not a logo */}
      <path d="M50 77C78 70 104 74 124 69C136 66 146 66 156 70" fill="none" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
      {/* laces */}
      {[0, 1, 2, 3].map((i) => (
        <line key={i} x1={74 + i * 9} y1={56 + i * 2.2} x2={80 + i * 9} y2={62 + i * 1.6} stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
      ))}
      {/* collar line */}
      <path d={`M24 ${COLLAR_Y[cut] + 3}C34 ${COLLAR_Y[cut] - 1} 50 ${COLLAR_Y[cut] - 1} 60 ${COLLAR_Y[cut] + 4}`} fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
    </svg>
  );
}
