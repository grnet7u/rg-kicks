// Nike men's footwear size chart (nike.com/size-fit/mens-footwear, checked 2026-11-09).
// footIn = Nike's foot length in inches; cm/JP is the box size, which Nike says differs from foot length.
export const SIZE_CHART_URL = 'https://www.nike.com/size-fit/mens-footwear';

export const NIKE_MEN = [
  { eu: 40, usM: 7, usW: 8.5, uk: 6, cmjp: 25, footIn: 9 + 11 / 16 },
  { eu: 40.5, usM: 7.5, usW: 9, uk: 6.5, cmjp: 25.5, footIn: 9 + 13 / 16 },
  { eu: 41, usM: 8, usW: 9.5, uk: 7, cmjp: 26, footIn: 10 },
  { eu: 42, usM: 8.5, usW: 10, uk: 7.5, cmjp: 26.5, footIn: 10 + 3 / 16 },
  { eu: 42.5, usM: 9, usW: 10.5, uk: 8, cmjp: 27, footIn: 10 + 5 / 16 },
  { eu: 43, usM: 9.5, usW: 11, uk: 8.5, cmjp: 27.5, footIn: 10 + 1 / 2 },
  { eu: 44, usM: 10, usW: 11.5, uk: 9, cmjp: 28, footIn: 10 + 11 / 16 },
  { eu: 44.5, usM: 10.5, usW: 12, uk: 9.5, cmjp: 28.5, footIn: 10 + 13 / 16 },
  { eu: 45, usM: 11, usW: 12.5, uk: 10, cmjp: 29, footIn: 11 },
];

export const footCm = (row) => Math.round(row.footIn * 2.54 * 10) / 10;
export const sizeRow = (eu) => NIKE_MEN.find((r) => r.eu === Number(eu)) ?? null;

// Measured foot length (cm) -> the smallest size whose foot length fits it ("between sizes, size up").
// Returns null for an unusable measurement or a foot longer than the chart covers.
export function findSize(cm) {
  const n = Number(cm);
  if (!Number.isFinite(n) || n < 15 || n > 40) return null;
  return NIKE_MEN.find((r) => footCm(r) >= n) ?? null;
}
