import { useId } from 'react';
import Icon from '../../components/Icon.jsx';
import { usePreferences } from '../../lib/preferences.jsx';
import { FACETS, formatMnt, HEIGHTS, PRICE_BUCKETS } from './filters.js';
import { SWATCHES } from './ShoeArt.jsx';

// Readable label for one facet value; also used by the active-filter chips.
export function useOptionLabel(options) {
  const { t, lang } = usePreferences();
  return (facet, value) => {
    switch (facet) {
      case 'gender': case 'height': case 'sale': case 'color': return t(`filters.${facet}.${value}`);
      case 'size': return `EU ${value}`;
      case 'price': {
        const b = PRICE_BUCKETS.find((x) => x.id === value);
        return b.max === null ? t('filters.price.over', { n: formatMnt(b.min - 1) }) : t('filters.price.upTo', { min: formatMnt(b.min), max: formatMnt(b.max) });
      }
      case 'collection': {
        const c = options?.collectionNames[value];
        return c ? (lang === 'mn' ? c.name_mn : c.name_en) : value;
      }
      default: return value; // brand and athlete are stored as display text
    }
  };
}

// Sections open by default; the long lists start closed unless something in them is selected.
const START_CLOSED = ['collection', 'brand', 'athlete'];

export default function FilterSidebar({ filters, options, onToggle }) {
  const { t } = usePreferences();
  const label = useOptionLabel(options);
  const id = useId();

  return (
    <div className="grid gap-1">
      {/* Quick links share the `height` param with the Shoe Height section, so they always agree. */}
      <ul className="mb-3 grid gap-1 border-b border-line pb-4" aria-label={t('filters.section.height')}>
        {HEIGHTS.map((h) => (
          <li key={h}>
            <button type="button" aria-pressed={filters.height.includes(h)} onClick={() => onToggle('height', h)}
              className="min-h-10 w-full rounded-lg px-2 text-left font-medium hover:bg-ink/5 aria-pressed:bg-ink aria-pressed:text-inverse">
              {t(`filters.quick.${h}`)}
            </button>
          </li>
        ))}
      </ul>

      {FACETS.map((facet) => {
        const values = options[facet];
        if (!values.length) return null;
        const selected = filters[facet].length;
        return (
          <details key={facet} open={selected > 0 || !START_CLOSED.includes(facet)} className="group border-b border-line py-1">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-lg px-2 font-medium hover:bg-ink/5 [&::-webkit-details-marker]:hidden">
              <span>{t(`filters.section.${facet}`)}{selected > 0 && <span className="text-muted"> ({selected})</span>}</span>
              <Icon name="chevronRight" className="rotate-90 transition group-open:-rotate-90" />
            </summary>
            <fieldset className={`pb-3 pt-1 ${facet === 'size' ? 'grid grid-cols-3 gap-2' : facet === 'color' ? 'grid grid-cols-3 gap-x-1 gap-y-3' : 'grid gap-0.5'}`}>
              <legend className="sr-only">{t(`filters.section.${facet}`)}</legend>
              {values.map((value) => {
                const checked = filters[facet].includes(value);
                const inputId = `${id}-${facet}-${value}`;
                const input = <input id={inputId} type="checkbox" checked={checked} onChange={() => onToggle(facet, value)} className={facet === 'size' || facet === 'color' ? 'sr-only' : 'size-4 accent-current'} />;
                if (facet === 'size') {
                  return (
                    <label key={value} htmlFor={inputId} className={`grid min-h-11 cursor-pointer place-items-center rounded-lg border text-sm has-[:focus-visible]:outline-2 ${checked ? 'border-ink bg-ink text-inverse' : 'border-line hover:border-ink'}`}>
                      {input}{label(facet, value)}
                    </label>
                  );
                }
                if (facet === 'color') {
                  return (
                    <label key={value} htmlFor={inputId} className="grid cursor-pointer justify-items-center gap-1 rounded-lg p-1 text-xs has-[:focus-visible]:outline-2">
                      {input}
                      <span aria-hidden="true" style={{ background: value === 'multi' ? 'conic-gradient(#d23a32,#e2b42b,#3fae4a,#2f5fd0,#5b3a9e,#d23a32)' : SWATCHES[value] }}
                        className={`grid size-8 place-items-center rounded-full border border-line ${checked ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''}`}>
                        {checked && <Icon name="check" className={value === 'white' || value === 'yellow' ? 'text-black' : 'text-white'} />}
                      </span>
                      {label(facet, value)}
                    </label>
                  );
                }
                return (
                  <label key={value} htmlFor={inputId} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-ink/5">
                    {input}{label(facet, value)}
                  </label>
                );
              })}
            </fieldset>
          </details>
        );
      })}
    </div>
  );
}
