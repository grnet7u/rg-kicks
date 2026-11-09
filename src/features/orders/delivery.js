// Ulaanbaatar delivery details. create_checkout in the checkout migration repeats these rules.

export const DISTRICTS = [
  { mn: 'Багануур', en: 'Baganuur' },
  { mn: 'Багахангай', en: 'Bagakhangai' },
  { mn: 'Баянгол', en: 'Bayangol' },
  { mn: 'Баянзүрх', en: 'Bayanzurkh' },
  { mn: 'Налайх', en: 'Nalaikh' },
  { mn: 'Сонгинохайрхан', en: 'Songinokhairkhan' },
  { mn: 'Сүхбаатар', en: 'Sukhbaatar' },
  { mn: 'Хан-Уул', en: 'Khan-Uul' },
  { mn: 'Чингэлтэй', en: 'Chingeltei' },
];

// Fictional test addresses for demos (no real person). Each passes validateDelivery and create_checkout.
export const DEMO_ADDRESSES = [
  { district: 'Сүхбаатар', address: 'Демо: 1-р хороо, Энхтайвны өргөн чөлөө, 10-р байр, 2-р орц, 15 тоот', phone: '99000001' },
  { district: 'Хан-Уул', address: 'Демо: 15-р хороо, Зайсан, 25-р байр, 1-р орц, 40 тоот', phone: '88000002' },
  { district: 'Баянзүрх', address: 'Демо: 26-р хороо, 13-р хороолол, 5-р байр, 3-р орц, 72 тоот', phone: '95000003' },
];

export const districtLabel =(value, lang) => DISTRICTS.find((d) => d.mn === value)?.[lang] ?? value;

// Returns a message key per invalid field; empty object means valid.
export function validateDelivery({ district, address, phone }) {
  const errors = {};
  if (!DISTRICTS.some((d) => d.mn === district)) errors.district = 'checkout.err.district';
  if (address.trim().length < 5 || address.trim().length > 300) errors.address = 'checkout.err.address';
  if (!/^\+?[0-9]{8,12}$/.test(phone)) errors.phone = 'account.badPhone';
  return errors;
}
