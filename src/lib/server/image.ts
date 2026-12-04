import "server-only";
import { imageSize } from "../filetype";

const LONGEST = 2000;

/**
 * Pictures uploaded in the admin panel are turned upright, limited to 2000 pixels and saved without camera data (such
 * as the place a phone photo was taken). If the image library cannot run on a host, the file is kept as it is.
 * Returns null for a picture that cannot be read.
 */
export async function processImage(bytes: Buffer, ext: "jpg" | "png" | "webp"): Promise<{ bytes: Buffer; w?: number; h?: number } | null> {
  let sharp: (typeof import("sharp"))["default"];
  try {
    sharp = (await import("sharp")).default;
  } catch (error) {
    console.warn("image library not available; the picture is saved unchanged", error);
    return { bytes, ...imageSize(bytes) };
  }
  try {
    const image = sharp(bytes).rotate().resize({ width: LONGEST, height: LONGEST, fit: "inside", withoutEnlargement: true });
    const out = ext === "jpg" ? image.jpeg({ quality: 86 }) : ext === "png" ? image.png() : image.webp({ quality: 86 });
    const { data, info } = await out.toBuffer({ resolveWithObject: true });
    return { bytes: data, w: info.width, h: info.height };
  } catch {
    return null;
  }
}
