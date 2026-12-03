import type { Metadata } from "next";
import { PageFrame } from "@/components/PageFrame";
import { Gallery } from "@/features/Gallery";
import { getGallery } from "@/lib/server/gallery";

export const metadata: Metadata = { title: "Photo Gallery" };

export default async function GalleryPage() {
  const { albums, photos } = await getGallery();
  return (
    <PageFrame title="Photo Gallery" subtitle="Meetings and events of the Association" section="meetings" current="/gallery">
      <p className="pc-lead">Photographs from PCPA meetings, ceremonies and events, organised into albums by event or meeting. Select any photo to view it larger.</p>
      <Gallery galleryEvents={albums} gallery={photos} />
      <p className="pc-muted pc-gal-note">Captions are short descriptions of each photo. Album dates are added as the Secretariat confirms them.</p>
    </PageFrame>
  );
}
