/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/auth";
import { blockVersions } from "@/lib/server/blocks";
import { GALLERY_KEY, getGallery } from "@/lib/server/gallery";
import { ActionForm } from "../ActionForm";
import { AdminShell, when } from "../AdminShell";
import { restoreGallery, saveGallery } from "./actions";

export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryAdmin() {
  await requireAdmin("content");
  const { albums, photos } = await getGallery();
  const versions = await blockVersions(GALLERY_KEY);
  const rows = albums.length + 1;

  return (
    <AdminShell current="/admin/gallery">
      <h1>Gallery</h1>
      <p className="adm-muted">
        Albums and photos of the Photo Gallery page. Add photos to an album with the file box (JPG, PNG or WebP, up to 5 MB each, up to 20 new photos per save); the file name becomes the caption, which you can edit afterwards. Removing an album removes its photos from the website.
      </p>
      <ActionForm action={saveGallery} submit="Save gallery">
        <input type="hidden" name="a_n" value={rows} />
        {Array.from({ length: rows }, (_, i) => {
          const a = albums[i];
          const own = a ? photos.filter((p) => p.event === a.id) : [];
          return (
            <fieldset key={a?.id ?? "new"} className="adm-card">
              <legend>{a ? a.title : "Add an album"}</legend>
              <input type="hidden" name={`a_id_${i}`} value={a?.id ?? ""} />
              <input type="hidden" name={`a_pn_${i}`} value={own.length} />
              <label htmlFor={`a_title_${i}`}>Album title</label>
              <input id={`a_title_${i}`} name={`a_title_${i}`} defaultValue={a?.title} maxLength={200} />
              <label htmlFor={`a_cat_${i}`}>Kind</label>
              <select id={`a_cat_${i}`} name={`a_cat_${i}`} defaultValue={a?.cat ?? "events"}>
                <option value="meetings">Meeting</option>
                <option value="events">Event or ceremony</option>
              </select>
              <label htmlFor={`a_place_${i}`}>Place (optional)</label>
              <input id={`a_place_${i}`} name={`a_place_${i}`} defaultValue={a?.place} maxLength={200} />
              <label htmlFor={`a_date_${i}`}>Date (optional; dated albums are listed first, newest first)</label>
              <input id={`a_date_${i}`} name={`a_date_${i}`} type="date" defaultValue={a?.sort} />
              {own.map((p, j) => (
                <div key={p.src} className="adm-card">
                  <input type="hidden" name={`p_src_${i}_${j}`} value={p.src} />
                  <input type="hidden" name={`p_w_${i}_${j}`} value={p.w} />
                  <input type="hidden" name={`p_h_${i}_${j}`} value={p.h} />
                  <img className="adm-preview" src={p.src} alt={p.alt} />
                  <label htmlFor={`p_ord_${i}_${j}`}>Position in the album (1 is first)</label>
                  <input id={`p_ord_${i}_${j}`} name={`p_ord_${i}_${j}`} type="number" min={1} max={999} defaultValue={j + 1} />
                  <label htmlFor={`p_cap_${i}_${j}`}>Caption</label>
                  <input id={`p_cap_${i}_${j}`} name={`p_cap_${i}_${j}`} defaultValue={p.caption} maxLength={200} />
                  <label htmlFor={`p_alt_${i}_${j}`}>Description for screen readers</label>
                  <input id={`p_alt_${i}_${j}`} name={`p_alt_${i}_${j}`} defaultValue={p.alt} maxLength={300} required />
                  <label>
                    <input type="checkbox" name={`p_del_${i}_${j}`} /> Remove this photo
                  </label>
                </div>
              ))}
              <label htmlFor={`a_files_${i}`}>Add photos</label>
              <input id={`a_files_${i}`} name={`a_files_${i}`} type="file" multiple accept="image/jpeg,image/png,image/webp" />
              {a && (
                <label>
                  <input type="checkbox" name={`a_del_${i}`} /> Remove this album and its photos
                </label>
              )}
            </fieldset>
          );
        })}
      </ActionForm>

      {versions.length > 0 && (
        <section className="adm-card">
          <h2>Earlier versions</h2>
          <p className="adm-muted">Put back an earlier saved version. The current one is kept as a version too.</p>
          {versions.map((v) => (
            <form key={v.id} action={restoreGallery}>
              <input type="hidden" name="id" value={v.id} />
              <button type="submit" className="adm-btn adm-btn-quiet">
                Restore {when(v.at)}
              </button>
            </form>
          ))}
        </section>
      )}
    </AdminShell>
  );
}
