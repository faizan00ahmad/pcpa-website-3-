"use server";

import { revalidatePath } from "next/cache";
import type { GalleryEvent, GalleryItem } from "@/content/gallery";
import { showDate } from "@/lib/dates";
import { requireAdmin } from "@/lib/server/auth";
import { BlockError, restoreBlock, saveBlock } from "@/lib/server/blocks";
import { chosen, storeUpload, UploadError } from "@/lib/server/files";
import { checkGallery, GALLERY_KEY, getGallery, type GalleryData } from "@/lib/server/gallery";
import { byOrder } from "@/lib/order";
import type { ActionResult } from "../ActionForm";

const text = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);
const count = (form: FormData, name: string, max: number) => Math.min(Number(form.get(name)) || 0, max);
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "album";
const MAX_NEW = 20;

export async function saveGallery(form: FormData): Promise<ActionResult> {
  await requireAdmin("content");
  try {
    const albums: GalleryEvent[] = [];
    const photos: GalleryItem[] = [];
    const taken = new Set<string>();
    let added = 0;
    for (let i = 0; i < count(form, "a_n", 60); i++) {
      if (form.get(`a_del_${i}`)) continue;
      const title = text(form, `a_title_${i}`);
      if (!title) continue;
      let id = text(form, `a_id_${i}`, 80);
      if (!id) {
        const base = slugify(title);
        id = base;
        for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
      }
      taken.add(id);
      const sort = text(form, `a_date_${i}`, 10);
      const album: GalleryEvent = { id, cat: text(form, `a_cat_${i}`) === "meetings" ? "meetings" : "events", title };
      const place = text(form, `a_place_${i}`);
      if (place) album.place = place;
      if (sort && showDate(sort)) {
        album.date = showDate(sort);
        album.sort = sort;
      }
      albums.push(album);

      const own: { item: GalleryItem; order: number; at: number }[] = [];
      for (let j = 0; j < count(form, `a_pn_${i}`, 300); j++) {
        if (form.get(`p_del_${i}_${j}`)) continue;
        const src = text(form, `p_src_${i}_${j}`, 300);
        if (!src) continue;
        const item: GalleryItem = { src, w: Number(form.get(`p_w_${i}_${j}`)) || 1600, h: Number(form.get(`p_h_${i}_${j}`)) || 1200, event: id, caption: text(form, `p_cap_${i}_${j}`), alt: text(form, `p_alt_${i}_${j}`, 300) };
        own.push({ item, order: Number(text(form, `p_ord_${i}_${j}`, 6)) || j + 1, at: j });
      }
      photos.push(...byOrder(own));
      for (const file of form.getAll(`a_files_${i}`)) {
        const f = chosen(file);
        if (!f) continue;
        if (++added > MAX_NEW) throw new BlockError(`Add at most ${MAX_NEW} new photos at a time.`);
        const saved = await storeUpload(f, "images");
        const src = saved.url;
        const caption = f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 100) || "Photo";
        photos.push({ src, w: saved.w ?? 1600, h: saved.h ?? 1200, event: id, caption, alt: `${caption} – ${title}` });
      }
    }
    // dated albums first (newest first), undated ones after, each keeping the order of the form
    const ordered = albums
      .map((a, n) => ({ a, n }))
      .sort((x, y) => (y.a.sort ?? "").localeCompare(x.a.sort ?? "") || x.n - y.n)
      .map(({ a }) => a);
    const data: GalleryData = { albums: ordered, photos: ordered.flatMap((a) => photos.filter((p) => p.event === a.id)) };
    await saveBlock(GALLERY_KEY, data, `Albums ${data.albums.length}, photos ${data.photos.length}`, checkGallery, await getGallery());
  } catch (error) {
    if (error instanceof UploadError || error instanceof BlockError) return { error: error.message };
    throw error;
  }
  revalidatePath("/admin/gallery");
  return { message: "Saved. The website shows the change now." };
}

export async function restoreGallery(form: FormData) {
  await requireAdmin("content");
  await restoreBlock(GALLERY_KEY, Number(form.get("id")));
  revalidatePath("/admin/gallery");
}
