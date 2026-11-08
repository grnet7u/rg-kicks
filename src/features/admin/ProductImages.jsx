import { useEffect, useState } from 'react';
import { Field, Notice } from '../../components/Field.jsx';
import Icon from '../../components/Icon.jsx';
import { usePreferences } from '../../lib/preferences.jsx';
import { imageUrl } from '../catalog/api.js';
import { deleteImage, uploadImage } from './api.js';
import { checkImage } from './productForm.js';

// Upload with local preview; type/size are rejected here before any request, and again by the bucket.
export default function ProductImages({ product, onChange }) {
  const { t } = usePreferences();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [state, setState] = useState({ busy: false, error: '' });

  useEffect(() => {
    if (!file) return setPreview('');
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(event) {
    const chosen = event.target.files[0] ?? null;
    const error = chosen && checkImage(chosen);
    setFile(error ? null : chosen);
    setState({ busy: false, error: error ? t(error) : '' });
    if (error) event.target.value = '';
  }

  async function run(action) {
    setState({ busy: true, error: '' });
    try {
      await action();
      setState({ busy: false, error: '' });
      onChange();
      return true;
    } catch {
      setState({ busy: false, error: t('state.error') });
      return false;
    }
  }

  async function upload(event) {
    event.preventDefault();
    const alt = new FormData(event.currentTarget).get('alt').trim();
    const position = product.product_images.length;
    const form = event.currentTarget;
    if (!(await run(() => uploadImage(product, file, alt, position)))) return;
    form.reset();
    setFile(null);
  }

  return (
    <section className="grid gap-4 rounded-2xl border border-line bg-surface p-5" aria-labelledby="images-title">
      <h2 id="images-title" className="text-xl font-semibold">{t('admin.images')}</h2>
      <Notice tone="error">{state.error}</Notice>
      {product.product_images.length === 0 ? <p className="text-sm text-muted">{t('admin.noImages')}</p> : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {product.product_images.map((image) => (
            <li key={image.id} className="grid gap-2">
              <img src={imageUrl(image)} alt={image.alt || product.name} className="aspect-square w-full rounded-xl border border-line object-cover" />
              <button type="button" className="btn btn-ghost" disabled={state.busy} onClick={() => run(() => deleteImage(image))}>
                <Icon name="trash" />{t('admin.delete')}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={upload} className="grid gap-3">
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">{t('admin.imageFile')}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="text-sm file:btn file:btn-ghost file:mr-3" />
          <span className="text-xs text-muted">{t('admin.imageHint')}</span>
        </label>
        {preview && <img src={preview} alt={t('admin.preview')} className="aspect-square w-40 rounded-xl border border-line object-cover" />}
        <Field label={t('admin.imageAlt')} name="alt" maxLength={120} />
        <button className="btn btn-primary w-fit" disabled={!file || state.busy}>
          <Icon name="upload" />{state.busy ? t('state.loading') : t('admin.upload')}
        </button>
      </form>
    </section>
  );
}
