import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { Field, inputClass, Notice } from '../components/Field.jsx';
import Icon from '../components/Icon.jsx';
import Status from '../components/Status.jsx';
import { fetchAdminProduct, fetchCategoryOptions, saveProduct, saveVariants } from '../features/admin/api.js';
import ProductImages from '../features/admin/ProductImages.jsx';
import { parseProduct, parseVariants, STATUSES } from '../features/admin/productForm.js';
import { COLORS, GENDERS, HEIGHTS } from '../features/catalog/filters.js';
import { SWATCHES } from '../features/catalog/ShoeArt.jsx';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

// /admin/products/new and /admin/products/:id share this page.
export default function AdminProductEditPage() {
  const { id } = useParams();
  const { t } = usePreferences();
  const page = useAsync(async () => {
    const [categories, product] = await Promise.all([fetchCategoryOptions(), id ? fetchAdminProduct(id) : null]);
    return { categories, product };
  }, id ?? 'new');

  if (page.status === 'loading' && !page.data) return <p>{t('state.loading')}</p>;
  const notFound = page.status === 'ready' && id && !page.data.product;

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6">
      <Link to="/admin/products" className="w-fit text-sm text-muted underline">{t('admin.back')}</Link>
      <Status status={page.status} retry={page.retry}>
        {notFound ? <p>{t('product.notFound')}</p> : page.data && (
          <>
            {/* key remounts the form after each save (updated_at changes), so variant rows get their new ids */}
            <ProductForm key={`${id ?? 'new'}-${page.data.product?.updated_at}`} categories={page.data.categories} product={page.data.product} reload={page.retry} />
            {page.data.product && <ProductImages product={page.data.product} onChange={page.retry} />}
          </>
        )}
      </Status>
    </div>
  );
}

const toRows = (product) => (product?.product_variants ?? []).map((v) => ({ id: v.id, size: String(Number(v.size_eu)), stock: String(v.stock) }));

function ProductForm({ categories, product, reload }) {
  const { t, lang } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();
  const [rows, setRows] = useState(() => (product ? toRows(product) : [{ size: '', stock: '' }]));
  const [state, setState] = useState({ busy: false, errors: [], info: location.state?.notice ? t(location.state.notice) : '' });

  const setRow = (index, field, value) => setRows((all) => all.map((r, i) => (i === index ? { ...r, [field]: value } : r)));

  async function submit(event) {
    event.preventDefault();
    const { values, errors } = parseProduct(new FormData(event.currentTarget));
    const { variants, error } = parseVariants(rows);
    const keys = [...new Set([...Object.values(errors), ...(error ? [error] : [])])];
    if (keys.length) return setState({ busy: false, errors: keys, info: '' });

    setState({ busy: true, errors: [], info: '' });
    try {
      const saved = await saveProduct(product?.id, values);
      await saveVariants(saved, variants, product?.product_variants ?? []);
      navigate(`/admin/products/${saved.id}`, { replace: true, state: { notice: 'admin.saved' } });
      if (product) reload();
    } catch (err) {
      const key = err?.code === '23505' ? 'admin.err.slugTaken' : err?.code === '23503' ? 'admin.err.variantInOrders' : 'state.error';
      setState({ busy: false, errors: [key], info: '' });
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 rounded-2xl border border-line bg-surface p-5">
      <h1 className="text-3xl font-bold tracking-tight">{product ? t('admin.editTitle') : t('admin.newTitle')}</h1>
      <Notice tone="error">{state.errors.map((key) => t(key)).join(' ')}</Notice>
      <Notice>{state.info}</Notice>

      <Field label={t('admin.name')} name="name" required maxLength={120} defaultValue={product?.name} />
      <Field label={t('admin.slug')} name="slug" pattern="[a-z0-9-]+" defaultValue={product?.slug} hint={t('admin.slugHint')} />
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">{t('shop.category')}</span>
          <select name="category_id" required defaultValue={product?.category_id ?? ''} className={inputClass}>
            <option value="" disabled>—</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name_en}</option>)}
          </select>
        </label>
        <Field label={t('admin.price')} name="price_mnt" type="number" min="1" step="1" inputMode="numeric" required defaultValue={product?.price_mnt} />
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">{t('admin.statusLabel')}</span>
          <select name="status" defaultValue={product?.status ?? 'draft'} className={inputClass}>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`admin.status.${s}`)}</option>)}
          </select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t('admin.compareAt')} name="compare_at_mnt" type="number" min="1" step="1" inputMode="numeric"
          defaultValue={product?.compare_at_mnt ?? ''} hint={t('admin.compareAtHint')} />
        {[['gender', GENDERS, 'men'], ['height', HEIGHTS, 'low']].map(([name, list, fallback]) => (
          <label key={name} className="grid content-start gap-1.5 text-sm">
            <span className="font-medium">{t(`filters.section.${name}`)}</span>
            <select name={name} defaultValue={product?.[name] ?? fallback} className={inputClass}>
              {list.map((v) => <option key={v} value={v}>{t(`filters.${name}.${v}`)}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('filters.section.brand')} name="brand" maxLength={40} defaultValue={product?.brand ?? 'Nike'} />
        <Field label={t('filters.section.athlete')} name="athlete" maxLength={60} defaultValue={product?.athlete ?? 'Kobe Bryant'} />
      </div>
      <fieldset className="grid gap-3 rounded-xl border border-line p-3">
        <legend className="px-1 text-sm font-medium">{t('review.title')}</legend>
        <Field label={t('admin.videoUrl')} name="review_video_url" type="url" placeholder="https://www.youtube.com/watch?v=…" defaultValue={product?.review_video_url ?? ''} hint={t('admin.videoHint')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('admin.videoTitle')} name="review_video_title" maxLength={150} defaultValue={product?.review_video_title ?? ''} />
          <Field label={t('admin.videoChannel')} name="review_video_channel" maxLength={80} defaultValue={product?.review_video_channel ?? ''} />
        </div>
      </fieldset>
      <fieldset className="grid gap-2 text-sm">
        <legend className="mb-1.5 font-medium">{t('filters.section.color')}</legend>
        <div className="flex flex-wrap gap-2">
          {COLORS.map((c) => (
            <label key={c} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line px-3 has-[:checked]:border-ink has-[:checked]:bg-ink/10 has-[:checked]:font-semibold has-[:focus-visible]:outline-2">
              <input type="checkbox" name="colors" value={c} defaultChecked={product?.colors?.includes(c)} className="sr-only" />
              <span aria-hidden="true" className="size-4 rounded-full border border-line" style={{ background: SWATCHES[c] }} />
              {t(`filters.color.${c}`)}
            </label>
          ))}
        </div>
      </fieldset>
      {['mn', 'en'].map((l) => (
        <label key={l} className="grid gap-1.5 text-sm">
          <span className="font-medium">{t(`admin.description.${l}`)}</span>
          <textarea name={`description_${l}`} rows={3} lang={l} defaultValue={product?.[`description_${l}`]} className={`${inputClass} py-2`} />
        </label>
      ))}
      <Field label={t('admin.sourceUrl')} name="source_url" type="url" placeholder="https://niketown.mn/…" defaultValue={product?.source_url ?? ''} />

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">{t('admin.variants')}</legend>
        {rows.map((row, i) => (
          <div key={row.id ?? `new-${i}`} className="flex items-end gap-2">
            <Field label={t('admin.sizeEu')} type="number" min="1" step="0.5" inputMode="decimal" value={row.size} onChange={(e) => setRow(i, 'size', e.target.value)} />
            <Field label={t('admin.stock')} type="number" min="0" step="1" inputMode="numeric" value={row.stock} onChange={(e) => setRow(i, 'stock', e.target.value)} />
            <button type="button" className="btn btn-ghost px-3" onClick={() => setRows((all) => all.filter((_, j) => j !== i))}>
              <Icon name="x" label={t('admin.removeSize', { size: row.size || '?' })} />
            </button>
          </div>
        ))}
        <button type="button" className="btn btn-ghost w-fit" onClick={() => setRows((all) => [...all, { size: '', stock: '' }])}>
          <Icon name="plus" />{t('admin.addSize')}
        </button>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" disabled={state.busy}>{state.busy ? t('state.loading') : t('admin.save')}</button>
        {product?.status === 'published' && (
          <Link to={`/product/${product.slug}`} className="text-sm underline" lang={lang}>{t('admin.viewInShop')}</Link>
        )}
      </div>
    </form>
  );
}
