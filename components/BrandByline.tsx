/**
 * Heart that starts as frost, warms to red like rising cargo temperature,
 * then freezes again. Pure CSS animation on an inline SVG (an emoji can't be
 * recoloured reliably on every phone).
 */
function FrostHeart() {
  return (
    <span className="byline-heart" role="img" aria-label="love">
      <svg viewBox="0 0 24 22" aria-hidden="true" focusable="false">
        <path
          className="byline-heart-body"
          d="M12 21.2l-1.45-1.32C5.4 15.2 2 12.13 2 8.35 2 5.28 4.42 2.9 7.5 2.9c1.74 0 3.41.81 4.5 2.09A6.03 6.03 0 0 1 16.5 2.9C19.58 2.9 22 5.28 22 8.35c0 3.78-3.4 6.85-8.55 11.54L12 21.2z"
        />
        <g className="byline-heart-frost">
          <path d="M7 7.2l1.6 1.6M8.6 7.2L7 8.8M7.8 6.8v2.4M6.6 8h2.4" />
          <path d="M15 11.2l1.2 1.2M16.2 11.2L15 12.4M15.6 10.9v1.8M14.7 11.8h1.8" />
          <path d="M11.4 15.2l.9.9M12.3 15.2l-.9.9" />
        </g>
      </svg>
    </span>
  );
}

/** Creator credit under the wordmark. In-flow — never overlaid on the map. */
export default function BrandByline({ className = "" }: { className?: string }) {
  return (
    <p
      className={`font-mono text-[9px] leading-snug tracking-[0.1em] text-slate-300 sm:text-[11px] sm:tracking-[0.16em] ${className}`}
    >
      Made with{" "}
      <FrostHeart />{" "}
      by <span className="byline-glow">Yati Ajit Singh</span> and{" "}
      <span className="byline-glow">Shubhangam</span>
    </p>
  );
}
