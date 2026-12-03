import Image from "next/image";
import Link from "next/link";
import { getGallery } from "@/lib/server/gallery";

const pick = ["/images/slider/slide-08.jpg", "/images/slider/slide-09.jpg", "/images/slider/slide-07.jpg", "/images/slider/slide-11.jpg", "/images/slider/slide-15.jpg"];

/** Home-page preview of the photo gallery: one large photo and four small ones, each linking to its own album on the gallery page. */
export async function GalleryStrip() {
  const { albums: galleryEvents, photos: gallery } = await getGallery();
  const titleOf = (id: string) => galleryEvents.find((e) => e.id === id)?.title ?? "";
  const items = pick.map((s) => gallery.find((g) => g.src === s)).filter((g): g is (typeof gallery)[number] => Boolean(g));
  // photos removed in the admin panel are replaced by the first photo of other albums, so the strip stays full
  for (const a of galleryEvents) {
    if (items.length >= pick.length) break;
    const first = gallery.find((g) => g.event === a.id && !items.includes(g));
    if (first) items.push(first);
  }
  return (
    <div className="pc-strip">
      {items.map((g, i) => (
        <Link key={g.src} href={`/gallery#${g.event}`} className={`pc-strip-item${i === 0 ? " pc-strip-lead" : ""}`} aria-label={`Photo gallery: ${titleOf(g.event)}`}>
          <Image src={g.src} alt={g.alt} fill sizes={i === 0 ? "(max-width:800px) 100vw, 600px" : "(max-width:800px) 50vw, 300px"} />
          <span className="pc-strip-cap">{titleOf(g.event)}</span>
        </Link>
      ))}
    </div>
  );
}
