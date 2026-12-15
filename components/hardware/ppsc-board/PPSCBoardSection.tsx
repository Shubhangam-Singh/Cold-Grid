"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

/**
 * Lazy shell for the 3D PPSC board. The board's code (about 1,100 elements of
 * CSS 3D and its artwork) is only fetched once this section comes near the
 * screen, and never during server rendering, so the Hardware page stays fast.
 */
const PPSCBoard = dynamic(() => import("./PPSCBoard"), {
  ssr: false,
  loading: () => <BoardPlaceholder />,
});

function BoardPlaceholder() {
  return (
    <div className="flex aspect-[1/0.95] w-full items-center justify-center font-mono text-[10px] uppercase tracking-[0.2em] text-slate-600">
      Loading the 3D board…
    </div>
  );
}

export default function PPSCBoardSection() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      aria-labelledby="ppsc-board-title"
      className="mt-6 overflow-hidden rounded-xl border border-slate-800 bg-slate-950/50 p-4"
    >
      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
        The PPSC board in 3D
      </div>
      <h2 id="ppsc-board-title" className="mt-1 text-base font-semibold text-slate-100">
        What the PPSC unit looks like
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-400">
        Hover to tilt it, or tap a part to see what it does. Press EN to reset the board or BOOT
        to flash new firmware.
      </p>
      <div className="mt-3 pb-2 sm:px-[4%]">{near ? <PPSCBoard /> : <BoardPlaceholder />}</div>
    </section>
  );
}
