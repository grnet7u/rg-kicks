import { createContext, useContext, useEffect, useState } from 'react';
import { parseStoredWishlist, toggleSlug } from './wishlist.js';

// Single owner of the wishlist (product slugs), saved in localStorage like the cart.
const WishlistContext = createContext(null);
const KEY = 'wishlist';

function load() {
  try { return parseStoredWishlist(localStorage.getItem(KEY)); } catch { return []; }
}

export function WishlistProvider({ children }) {
  const [slugs, setSlugs] = useState(load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(slugs)); } catch { /* session-only wishlist */ }
  }, [slugs]);

  const value = {
    slugs,
    count: slugs.length,
    has: (slug) => slugs.includes(slug),
    toggle: (slug) => setSlugs((current) => toggleSlug(current, slug)),
  };
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export const useWishlist = () => useContext(WishlistContext);
