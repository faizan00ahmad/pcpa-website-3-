"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Keeps a drawing at one layout, shrinking the whole of it when the screen is narrower than `width`. */
export function FitWidth({ width, className, children }: { width: number; className: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const outer = box.current;
    const inner = outer?.firstElementChild as HTMLElement | null;
    if (!outer || !inner) return;
    const watch = new ResizeObserver(() => {
      inner.style.zoom = String(Math.min(1, outer.clientWidth / width));
    });
    watch.observe(outer);
    return () => watch.disconnect();
  }, [width]);
  return (
    <div ref={box} className="pc-fit">
      <div className={className}>{children}</div>
    </div>
  );
}
