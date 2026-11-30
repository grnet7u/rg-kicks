// Flies a copy of the shoe image into the header cart icon, then bumps the icon.
// Purely visual: the cart itself is updated by the caller. Skipped for reduced motion.
export function flyToCart(image) {
  const target = document.querySelector('[data-cart-icon]');
  if (!image || !target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const from = image.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width) return;

  const ghost = image.cloneNode();
  ghost.removeAttribute('id');
  ghost.alt = '';
  Object.assign(ghost.style, {
    position: 'fixed', left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`,
    margin: 0, zIndex: 60, pointerEvents: 'none', borderRadius: '1rem', objectFit: 'contain', background: '#fff',
  });
  document.body.appendChild(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const flight = ghost.animate([
    { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
    { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 60}px) scale(0.45) rotate(-12deg)`, opacity: 1, offset: 0.6 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.08) rotate(-20deg)`, opacity: 0.4 },
  ], { duration: 750, easing: 'cubic-bezier(.5,0,.75,0)' });
  flight.onfinish = () => {
    ghost.remove();
    target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 300 });
  };
}
