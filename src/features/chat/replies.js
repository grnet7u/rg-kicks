// Demo assistant answers. Button-driven (no free text, no AI): each topic maps to one answer built
// from the live catalog. topicReply(topic, lang, catalog) -> { text, links: [{ label, to }] }
import { DELIVERY_FEE, FREE_DELIVERY_OVER } from '../cart/cart.js';
import { formatMnt } from '../catalog/filters.js';

export const TOPICS = ['shoes', 'delivery', 'sale', 'budget', 'high', 'payment'];
export const BUDGET = FREE_DELIVERY_OVER; // "under 300,000" picks also show the free-delivery line

const T = {
  mn: {
    hello: 'Сайн байна уу! Би R&G kicks-ийн демо туслах. Доорх товчоос сонгоорой.',
    delivery: `Зөвхөн Улаанбаатар хотод хүргэнэ. Барааны дүн ${formatMnt(FREE_DELIVERY_OVER)}-с их бол хүргэлт үнэгүй, бусад тохиолдолд ${formatMnt(DELIVERY_FEE)}.`,
    payment: 'Төлбөрийг checkout хуудсаар Bonum (sandbox) ашиглан хийнэ. Төлөх дүнг сервер тооцдог. Чатад төлбөр, нууц үг, хаягаа бүү бичээрэй.',
    sale: (n) => (n ? `Одоо ${n} пүүз хямдралтай байна:` : 'Одоогоор хямдралтай пүүз алга.'),
    budget: `${formatMnt(BUDGET)}-с ихгүй үнэтэй пүүз:`,
    high: 'Өндөр ба дунд түрийтэй пүүз:',
    none: 'Тохирох пүүз алга.',
    shoes: 'Аль пүүзний мэдээллийг харах вэ?',
  },
  en: {
    hello: "Hi! I'm the R&G kicks demo assistant. Pick a button below.",
    delivery: `We deliver within Ulaanbaatar only. Delivery is free when your items total more than ${formatMnt(FREE_DELIVERY_OVER)}, otherwise ${formatMnt(DELIVERY_FEE)}.`,
    payment: "You pay on the checkout page through Bonum (sandbox). The server calculates the total. Please don't share payment details, passwords or your address in chat.",
    sale: (n) => (n ? `${n} shoes are on sale right now:` : 'Nothing is on sale right now.'),
    budget: `Shoes at or under ${formatMnt(BUDGET)}:`,
    high: 'High- and mid-top shoes:',
    none: 'No matching shoes.',
    shoes: 'Which shoe would you like to see?',
  },
};

const link = (p) => ({ label: `${p.name} · ${formatMnt(p.price_mnt)}`, to: `/product/${p.slug}` });
const byPrice = (list) => [...list].sort((a, b) => a.price_mnt - b.price_mnt);
export const inStockSizes = (p) => p.product_variants.filter((v) => v.stock > 0).map((v) => Number(v.size_eu)).sort((a, b) => a - b);

export function topicReply(topic, lang, catalog = []) {
  const t = T[lang] ?? T.en;
  const list = (text, products) => ({ text: products.length ? text : t.none, links: products.map(link) });
  switch (topic) {
    case 'delivery': return { text: t.delivery, links: [] };
    case 'payment': return { text: t.payment, links: [] };
    case 'sale': {
      const onSale = catalog.filter((p) => p.compare_at_mnt);
      return { text: t.sale(onSale.length), links: onSale.map(link) };
    }
    case 'budget': return list(t.budget, byPrice(catalog.filter((p) => p.price_mnt <= BUDGET)));
    case 'high': return list(t.high, catalog.filter((p) => p.height !== 'low'));
    case 'shoes': return { text: t.shoes, links: [] };
    default: return { text: t.hello, links: [] };
  }
}

export const greeting = (lang) => (T[lang] ?? T.en).hello;
