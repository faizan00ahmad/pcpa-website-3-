/**
 * The video behind the home page hero. Both sets of files are in public/video.
 * To switch back, change the last line to `export const heroVideo = previousHeroVideo;` (or december2026Video).
 */
export const previousHeroVideo = { src: "/video/hero.mp4", poster: "/video/hero-poster.jpg" }; // 1280x720, 65 s
export const december2026Video = { src: "/video/hero-2026-12.mp4", poster: "/video/hero-2026-12-poster.jpg" }; // 848x478, 46 s

const december7Video = { src: "/video/hero-2026-12-07.mp4", poster: "/video/hero-2026-12-07-poster.jpg" }; // 848x478, 46 s

const december7bVideo = { src: "/video/hero-2026-12-07b.mp4", poster: "/video/hero-2026-12-07b-poster.jpg" }; // 848x478, 46 s

// the same video, cleaned and sharpened, upscaled to 1280x720
const december7cVideo = { src: "/video/hero-2026-12-07c.mp4", poster: "/video/hero-2026-12-07c-poster.jpg" }; // 1280x720, 46 s

export const heroVideo = december7cVideo;
