// What the payment QR encodes. Botxon's qrText (what bank apps scan) wins, then the https QPay
// short URL (older invoices); without an invoice the QR is a labelled demo that only opens the order page.
export function qrTarget(payment, orderUrl) {
  const qrText = payment?.qr_text;
  if (typeof qrText === 'string' && qrText.trim()) return { text: qrText, demo: false };
  const url = payment?.follow_up_url;
  if (typeof url === 'string' && /^https:\/\/\S+$/.test(url)) return { text: url, demo: false };
  return { text: orderUrl, demo: true };
}

// Bank app deeplinks come from Botxon (e.g. khanbank://...). Script-capable schemes are never
// rendered as links, and logos load only over https.
const BLOCKED_SCHEMES = new Set(['javascript', 'data', 'vbscript', 'file', 'blob', 'about']);
export function safeBankLinks(links) {
  if (!Array.isArray(links)) return [];
  return links.flatMap((l) => {
    const scheme = typeof l?.link === 'string' && /^([a-z][a-z0-9+.-]*):\S+$/i.exec(l.link.trim())?.[1].toLowerCase();
    if (!scheme || BLOCKED_SCHEMES.has(scheme) || !l.name) return [];
    const logo = typeof l.logo === 'string' && /^https:\/\/\S+$/.test(l.logo) ? l.logo : null;
    return [{ name: String(l.name), link: l.link.trim(), logo }];
  });
}

export const POLL_MS = 5000;
export const POLL_LIMIT = 84; // 7 minutes of automatic refresh, then the manual button remains
