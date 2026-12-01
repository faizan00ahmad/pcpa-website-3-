import Image from "next/image";
import { RelatedDocs } from "@/components/RelatedDocs";
import { getDocuments } from "@/lib/server/content";

/**
 * A committee's announcement letter: preview/download row, then the letter itself on the page.
 * The picture is made from the published PDF (public/images/committees/<ref>.jpg), so phone numbers stay covered.
 */
export async function CommitteeLetter({ id, title = "Announcement letter" }: { id: string; title?: string }) {
  const d = (await getDocuments()).find((x) => x.id === id);
  if (!d) return null;
  return (
    <div className="pc-letter">
      <RelatedDocs title={title} ids={[id]} notes={{ [id]: `Issued by the PCPA Secretariat · ${d.date}` }} />
      {/* the picture belongs to the original file, so it is hidden once the file has been replaced */}
      {d.file.startsWith("/docs/") && (
        <a className="pc-letter-page" href={d.file} target="_blank" rel="noopener noreferrer" aria-label={`Open the PDF: ${d.title}`}>
          <Image src={`/images/committees/${id}.jpg`} alt={`Scanned letter: ${d.title}`} width={1000} height={1400} sizes="(max-width:760px) 92vw, 700px" />
        </a>
      )}
    </div>
  );
}
