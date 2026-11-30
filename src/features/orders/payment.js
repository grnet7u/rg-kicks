// What the payment QR encodes. A real QPay invoice URL from Botxon (saved by the checkout function, https only)
// wins; without an invoice the QR is a labelled demo that only opens the order page.
export function qrTarget(payment, orderUrl) {
  const url = payment?.follow_up_url;
  if (typeof url === 'string' && /^https:\/\/\S+$/.test(url)) return { text: url, demo: false };
  return { text: orderUrl, demo: true };
}

export const POLL_MS = 5000;
export const POLL_LIMIT = 24; // 2 minutes of automatic refresh, then the manual button remains
