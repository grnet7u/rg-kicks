import { createContext, useContext, useEffect, useState } from 'react';
import { addLine, parseStoredCart, setQty } from './cart.js';

// Single owner of the cart lines ({ variantId, qty }), saved in localStorage.
const CartContext = createContext(null);
const KEY = 'cart';

function load() {
  try { return parseStoredCart(localStorage.getItem(KEY)); } catch { return []; }
}

export function CartProvider({ children }) {
  const [lines, setLines] = useState(load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* session-only cart */ }
  }, [lines]);

  const value = {
    lines,
    count: lines.reduce((sum, l) => sum + l.qty, 0),
    add: (variantId, qty) => setLines((current) => addLine(current, variantId, qty)),
    setQty: (variantId, qty) => setLines((current) => setQty(current, variantId, qty)),
    remove: (variantId) => setLines((current) => setQty(current, variantId, 0)),
    clear: () => setLines([]),
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
