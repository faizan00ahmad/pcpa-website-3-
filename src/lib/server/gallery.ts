import "server-only";
import { gallery, galleryEvents, type GalleryEvent, type GalleryItem } from "@/content/gallery";
import { getBlock } from "./blocks";

export const GALLERY_KEY = "gallery";

export type GalleryData = { albums: GalleryEvent[]; photos: GalleryItem[] };

/** Albums (newest dated first, undated after, in their order) and photos. Uses src/content/gallery.ts until saved in admin. */
export async function getGallery(): Promise<GalleryData> {
  const d = await getBlock<Partial<GalleryData>>(GALLERY_KEY, {});
  return { albums: d.albums ?? galleryEvents, photos: d.photos ?? gallery };
}

export function checkGallery(g: GalleryData): string | null {
  const ids = new Set<string>();
  for (const a of g.albums) {
    if (!a.title) return "Every album needs a title.";
    if (ids.has(a.id)) return `Two albums share the name "${a.title}".`;
    ids.add(a.id);
  }
  for (const p of g.photos) {
    if (!p.src || !ids.has(p.event)) return "A photo belongs to an album that no longer exists.";
    if (!p.alt) return "Every photo needs a description.";
  }
  return null;
}
