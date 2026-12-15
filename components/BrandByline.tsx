/** Creator credit under the wordmark. In-flow — never overlaid on the map. */
export default function BrandByline({ className = "" }: { className?: string }) {
  return (
    <p
      className={`font-mono text-[9px] leading-snug tracking-[0.12em] text-slate-400 sm:text-[10px] sm:tracking-[0.2em] ${className}`}
    >
      By <span className="text-slate-100">Yati Ajit Singh</span> and{" "}
      <span className="text-slate-100">Shubhangam</span>
    </p>
  );
}
