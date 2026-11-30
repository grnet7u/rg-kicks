// Cart rules. The browser keeps only variant IDs and quantities; prices and stock come from the DB.
// The totals here are a preview: the checkout server function recalculates the charged total.

export const FREE_DELIVERY_OVER = 300_000;
export const DELIVERY_FEE = 10_000; // demo fee, pending the owner's confirmation
export const MAX_QTY = 10;

// Free only when the merchandise subtotal is strictly greater than 300,000 MNT.
export const deliveryFee = (subtotal) => (subtotal > FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE);

const validQty = (n) => Number.isInteger(n) && n >= 1;

// Accepts whatever localStorage held and keeps only well-formed, de-duplicated lines.
export function parseStoredCart(raw) {
  let value;
  try { value = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(value)) return [];
  const lines = [];
  for (const line of value) {
    if (!Number.isInteger(line?.variantId) || line.variantId < 1 || !validQty(line.qty)) continue;
    if (lines.some((l) => l.variantId === line.variantId)) continue;
    lines.push({ variantId: line.variantId, qty: Math.min(line.qty, MAX_QTY) });
  }
  return lines;
}

// How many more of one size can still go into the cart: stock and the per-line cap, minus what is there.
export const addableQty = (stock, inCart = 0) => Math.max(0, Math.min(MAX_QTY, stock) - inCart);

export function addLine(lines, variantId, qty = 1) {
  const existing = lines.find((l) => l.variantId === variantId);
  if (!existing) return [...lines, { variantId, qty: Math.min(qty, MAX_QTY) }];
  return setQty(lines, variantId, existing.qty + qty);
}

export function setQty(lines, variantId, qty) {
  if (!validQty(qty)) return lines.filter((l) => l.variantId !== variantId);
  return lines.map((l) => (l.variantId === variantId ? { ...l, qty: Math.min(qty, MAX_QTY) } : l));
}

// variants: rows from fetchCartVariants. A missing variant (archived or deleted) is unavailable.
export function summarizeCart(lines, variants) {
  const byId = new Map(variants.map((v) => [v.id, v]));
  const items = lines.map((line) => {
    const variant = byId.get(line.variantId) ?? null;
    const available = Boolean(variant) && variant.stock >= line.qty;
    return { ...line, variant, available, lineTotal: variant ? variant.product.price_mnt * line.qty : 0 };
  });
  const subtotal = items.reduce((sum, i) => sum + (i.available ? i.lineTotal : 0), 0);
  // Same rule as create_checkout: no fee when nothing in the cart is shipped (demo QPay test items).
  const shipped = items.some((i) => !i.variant?.product.delivery_exempt);
  const fee = subtotal > 0 && shipped ? deliveryFee(subtotal) : 0;
  return { items, subtotal, fee, total: subtotal + fee, canCheckout: items.length > 0 && items.every((i) => i.available) };
}
