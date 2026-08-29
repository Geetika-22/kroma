"use client";

import { useEffect, useRef, useState } from "react";

export function BeforeAfter({
  before,
  after,
}: {
  before: string;
  after: string;
}) {
  const [pos, setPos] = useState(50);
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [boxW, setBoxW] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () => setBoxW(el.clientWidth);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [before, after]);

  const move = (clientX: number) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(0, Math.min(100, pct)));
  };

  const onDown = (clientX: number) => {
    dragging.current = true;
    move(clientX);
  };

  return (
    <div
      ref={ref}
      className="relative w-full overflow-hidden rounded-2xl select-none cursor-ew-resize bg-black"
      onMouseDown={(e) => onDown(e.clientX)}
      onMouseMove={(e) => dragging.current && move(e.clientX)}
      onMouseUp={() => (dragging.current = false)}
      onMouseLeave={() => (dragging.current = false)}
      onTouchStart={(e) => onDown(e.touches[0].clientX)}
      onTouchMove={(e) => dragging.current && move(e.touches[0].clientX)}
      onTouchEnd={() => (dragging.current = false)}
    >
      {/* Natural height from the edited image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={after}
        alt="edited"
        className="block w-full h-auto pointer-events-none"
        draggable={false}
      />

      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{ width: `${pos}%` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={before}
          alt="original"
          className="absolute top-0 left-0 h-full max-w-none object-cover object-top pointer-events-none"
          style={{ width: boxW ? `${boxW}px` : "100%" }}
          draggable={false}
        />
      </div>

      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white/90 shadow-[0_0_16px_rgba(255,255,255,0.5)] pointer-events-none"
        style={{ left: `${pos}%` }}
      >
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-white shadow-xl grid place-items-center">
          <svg viewBox="0 0 24 24" className="w-5 h-5 text-slate-900" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 7l-4 5 4 5" />
            <path d="M16 7l4 5-4 5" />
          </svg>
        </div>
      </div>

      <div className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-black/70 backdrop-blur text-white/90 pointer-events-none">
        Before
      </div>
      <div className="absolute top-3 right-3 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 text-white pointer-events-none">
        Kroma
      </div>
    </div>
  );
}
