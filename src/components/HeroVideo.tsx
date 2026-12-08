"use client";

import { useEffect, useState } from "react";

/**
 * Looping, silent hero video that starts by itself (muted autoplay is allowed by all browsers).
 * The poster paints first and is the only thing sent before the video: the film is chosen after the page is shown,
 * a 1080p file for large screens and a lighter 720p one for phones, tablets and data saver.
 * Visitors who ask their device for less motion keep the still poster.
 */
export function HeroVideo({ poster, hd, sd, label }: { poster: string; hd: string; sd: string; label: string }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // the browser's own speed guess is unreliable right after loading, so only the explicit data-saver setting counts
    const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
    const pick = () => (!saveData && window.innerWidth > 900 ? hd : sd);
    setSrc(pick());
    // a window that is made larger (or only reaches its real size after loading) is upgraded to the 1080p film, never downgraded mid-play
    const grow = () => setSrc((now) => (now === hd ? now : pick()));
    window.addEventListener("resize", grow);
    return () => window.removeEventListener("resize", grow);
  }, [hd, sd]);
  return (
    <div className="pc-herovideo">
      <video className="pc-herovideo-el" src={src} poster={poster} autoPlay muted loop playsInline preload="metadata" aria-label={label} />
    </div>
  );
}
