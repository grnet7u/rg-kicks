import { useState } from 'react';
import { usePreferences } from '../../lib/preferences.jsx';
import { imageUrl } from './api.js';
import { lensStyle } from './magnifier.js';
import { ProductImage, sortedImages } from './ProductCard.jsx';

const ZOOM = 2.5;
const LENS = 180;

// All product photos: a large one with a hover magnifier (mouse only) and thumbnail buttons.
export default function ProductGallery({ product }) {
  const { t } = usePreferences();
  const images = sortedImages(product);
  const [index, setIndex] = useState(0);
  const [lens, setLens] = useState(null);
  const image = images[index];
  if (!image) return <ProductImage product={product} className="rounded-3xl border border-line" />;
  const src = imageUrl(image);

  function move(event) {
    if (event.pointerType !== 'mouse') return; // touch users tap thumbnails instead
    const box = event.currentTarget.getBoundingClientRect();
    setLens(lensStyle(event.clientX - box.left, event.clientY - box.top, box.width, box.height, ZOOM, LENS));
  }

  return (
    <div className="grid content-start gap-3">
      <div data-gallery-main className="relative cursor-crosshair overflow-hidden rounded-3xl border border-line bg-white"
        onPointerMove={move} onPointerLeave={() => setLens(null)}>
        <img src={src} alt={image.alt || product.name} className="block h-auto w-full" />
        {lens && (
          <div aria-hidden="true" className="pointer-events-none absolute rounded-full border-2 border-white bg-white bg-no-repeat shadow-2xl ring-1 ring-black/20"
            style={{ ...lens, backgroundImage: `url("${src}")` }} />
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto p-1">
          {images.map((img, i) => (
            <button key={img.storage_path} type="button" onClick={() => setIndex(i)} aria-pressed={i === index}
              aria-label={t('product.photo', { n: i + 1, total: images.length })}
              className={`size-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white sm:size-20 ${i === index ? 'border-ink' : 'border-line hover:border-muted'}`}>
              <img src={imageUrl(img)} alt="" loading="lazy" className="size-full object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
