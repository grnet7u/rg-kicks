import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import Icon from '../../components/Icon.jsx';
import { usePreferences } from '../../lib/preferences.jsx';
import { supabase } from '../../lib/supabase.js';
import { fetchFacetRows } from '../catalog/api.js';
import { Price } from '../catalog/ProductCard.jsx';
import Ratings from '../catalog/Ratings.jsx';
import { youtubeId } from '../catalog/video.js';
import { greeting, inStockSizes, TOPICS, topicReply } from './replies.js';

// Floating demo assistant. Button-driven only: no text box and no AI service. Answers come from
// replies.js and the live catalog. Focus moves into the panel on open and back to the launcher on close.
export default function ChatWidget() {
  const { t, lang } = usePreferences();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [catalog, setCatalog] = useState(null);
  const launcher = useRef(null);
  const panel = useRef(null);
  const log = useRef(null);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector('button')?.focus();
    if (!catalog && supabase) fetchFacetRows().then(setCatalog, () => setCatalog([]));
  }, [open, catalog]);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' }); }, [messages]);

  function close() {
    setOpen(false);
    launcher.current?.focus();
  }

  const askTopic = (topic) => setMessages((all) => [...all, { from: 'user', text: t(`chat.topic.${topic}`) },
    { from: 'bot', ...topicReply(topic, lang, catalog ?? []), shoes: topic === 'shoes' }]);
  const askShoe = (p) => setMessages((all) => [...all, { from: 'user', text: p.name }, { from: 'bot', product: p }]);

  return (
    <>
      {open && (
        <section ref={panel} role="dialog" aria-labelledby="chat-title" onKeyDown={(e) => e.key === 'Escape' && close()}
          className="glass-strong fixed inset-x-3 bottom-20 z-50 flex max-h-[min(36rem,calc(100svh-7rem))] flex-col overflow-hidden rounded-3xl shadow-2xl sm:inset-x-auto sm:right-6 sm:w-96">
          <header className="flex items-start justify-between gap-3 border-b border-line p-4">
            <div>
              <h2 id="chat-title" className="font-semibold">{t('chat.title')}</h2>
              <p className="text-xs text-muted">{t('chat.disclaimer')}</p>
            </div>
            <button type="button" onClick={close} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-ink/10">
              <Icon name="x" label={t('chat.close')} />
            </button>
          </header>

          <ol ref={log} aria-live="polite" className="grid flex-1 content-start gap-3 overflow-y-auto p-4 text-sm">
            <li className="max-w-[85%] rounded-2xl rounded-tl-sm bg-ink/5 px-3 py-2">{greeting(lang)}</li>
            {messages.map((m, i) => (
              <li key={i} className={`grid gap-2 rounded-2xl px-3 py-2 ${m.from === 'user' ? 'max-w-[85%] justify-self-end rounded-tr-sm bg-ink text-inverse' : 'rounded-tl-sm bg-ink/5'}`}>
                <span className="sr-only">{m.from === 'user' ? t('chat.you') : t('chat.bot')}: </span>
                {m.product ? <ShoeCard product={m.product} onOpen={close} /> : m.text}
                {m.links?.map((l) => (
                  <Link key={l.to} to={l.to} onClick={close} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2 font-medium hover:border-ink">
                    {l.label}<Icon name="arrowRight" size={16} />
                  </Link>
                ))}
                {m.shoes && (catalog ?? []).map((p) => (
                  <button key={p.slug} type="button" onClick={() => askShoe(p)} className="rounded-xl border border-line bg-surface px-3 py-2 text-left font-medium hover:border-ink">
                    {p.name}
                  </button>
                ))}
              </li>
            ))}
          </ol>

          <div className="flex flex-wrap gap-2 border-t border-line p-3" role="group" aria-label={t('chat.topics')}>
            {TOPICS.map((topic) => (
              <button key={topic} type="button" onClick={() => askTopic(topic)} disabled={!catalog}
                className="min-h-9 rounded-full border border-line px-3 text-xs font-medium hover:bg-ink/5 disabled:opacity-50">
                {t(`chat.topic.${topic}`)}
              </button>
            ))}
          </div>
        </section>
      )}
      <button ref={launcher} type="button" onClick={() => (open ? close() : setOpen(true))} aria-expanded={open}
        className="btn btn-primary fixed bottom-4 right-4 z-50 size-14 rounded-full p-0 sm:bottom-6 sm:right-6">
        <Icon name={open ? 'x' : 'chat'} size={22} label={open ? t('chat.close') : t('chat.open')} />
      </button>
    </>
  );
}

// Shoe info answer: price, in-stock sizes, ratings and a link to the product page.
function ShoeCard({ product, onOpen }) {
  const { t } = usePreferences();
  const sizes = inStockSizes(product);
  return (
    <div className="grid gap-2">
      <p className="font-semibold">{product.name}</p>
      <Price product={product} />
      <p>{sizes.length ? t('chat.sizes', { sizes: sizes.join(', ') }) : t('product.soldOut')}</p>
      <Ratings rating={product.rating} compact />
      {youtubeId(product.review_video_url) && (
        <a href={product.review_video_url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between rounded-xl border border-line bg-surface px-3 py-2 font-medium hover:border-ink">
          <span className="grid"><span>{t('review.watch')}</span>{product.review_video_channel && <span className="text-xs font-normal text-muted">{product.review_video_channel}</span>}</span>
          <Icon name="external" size={16} />
        </a>
      )}
      <Link to={`/product/${product.slug}`} onClick={onOpen} className="flex items-center justify-between rounded-xl border border-line bg-surface px-3 py-2 font-medium hover:border-ink">
        {t('chat.viewShoe')}<Icon name="arrowRight" size={16} />
      </Link>
    </div>
  );
}
