/** Creator credit under the wordmark. In-flow — never overlaid on the map. */
export default function BrandByline({ className = "" }: { className?: string }) {
  return (
    <p
      className={`font-mono text-[9px] leading-snug tracking-[0.1em] text-slate-300 sm:text-[11px] sm:tracking-[0.16em] ${className}`}
    >
      Made with{" "}
      <span className="byline-heart" aria-label="love" role="img">
        ❤
      </span>{" "}
      by <span className="byline-glow">Yati Ajit Singh</span> and{" "}
      <span className="byline-glow">Shubhangam</span>
    </p>
  );
}
