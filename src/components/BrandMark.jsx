// "R&G | KICKS" lockup in the R&G Techworks style: heavy italic R&G, a vertical rule, wide caps.
// Plain text so it takes the theme colour; the spaces keep the accessible name "R&G Kicks".
export default function BrandMark({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-[0.3em] font-black uppercase leading-none ${className}`}>
      <span className="italic tracking-tighter">R&amp;G</span>{' '}
      <span aria-hidden="true" className="h-[0.85em] w-[0.06em] min-w-px bg-current" />{' '}
      <span className="tracking-wide">Kicks</span>
    </span>
  );
}
