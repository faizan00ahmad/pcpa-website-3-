/**
 * The video behind the home page hero. Both sets of files are in public/video.
 * To switch back, change the last line to `// The 20 November film, re-encoded from the 1080p original (the earlier 720p file had been squeezed to 0.8 Mbps and looked soft).
// hd: 1920x1080 for large screens; sd: 1280x720 for phones, tablets and slow connections; poster: shown at once while the video loads.
const heroVideo20Nov = { hd: "/video/hero-hd.mp4", sd: "/video/hero-sd.mp4", poster: "/video/hero-poster-hd.jpg" };` (or december2026Video).
 */
export const previousHeroVideo = { src: "/video/hero.mp4", poster: "/video/hero-poster.jpg" }; // 1280x720, 65 s
export const december2026Video = { src: "/video/hero-2026-12.mp4", poster: "/video/hero-2026-12-poster.jpg" }; // 848x478, 46 s

const december7Video = { src: "/video/hero-2026-12-07.mp4", poster: "/video/hero-2026-12-07-poster.jpg" }; // 848x478, 46 s

const december7bVideo = { src: "/video/hero-2026-12-07b.mp4", poster: "/video/hero-2026-12-07b-poster.jpg" }; // 848x478, 46 s

// the same video, cleaned and sharpened, upscaled to 1280x720
const december7cVideo = { src: "/video/hero-2026-12-07c.mp4", poster: "/video/hero-2026-12-07c-poster.jpg" }; // 1280x720, 46 s

// the new 13.25 video, cleaned and sharpened, 1280x720, compressed for fast loading
const december7dVideo = { src: "/video/hero-2026-12-07d.mp4", poster: "/video/hero-2026-12-07d-poster.jpg" };

// the video exactly as supplied (no re-encoding), only moved so it can start playing before it has fully downloaded
const december7fVideo = { src: "/video/hero-2026-12-07f.mp4", poster: "/video/hero-2026-12-07f-poster.jpg" }; // 848x478

// The 20 November film, re-encoded from the 1080p original (the earlier 720p file had been squeezed to 0.8 Mbps and looked soft).
// hd: 1920x1080 for large screens; sd: 1280x720 for phones, tablets and slow connections; poster: shown at once while the video loads.
const heroVideo20Nov = { hd: "/video/hero-hd.mp4", sd: "/video/hero-sd.mp4", poster: "/video/hero-poster-hd.jpg" };

// The 8 December Secretariat tour (848x478 source, upscaled to 720p). It carries a Pakistan map in its bottom-right corner, so the page keeps that corner in view.
export const heroVideo = { hd: "/video/hero-map.mp4", sd: "/video/hero-map.mp4", poster: "/video/hero-map-poster.jpg" };
export { heroVideo20Nov };
