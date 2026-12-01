import { Icon } from "@/components/Icon";
import { getDocuments } from "@/lib/server/content";
import { PreviewButton } from "@/features/PreviewButton";
import { withSizes } from "@/lib/docs";

/**
 * "Related documents" block for any page. With `place`, it lists the documents assigned to that page in the admin
 * panel; `ids` then only sets the order. Without `place`, it lists exactly the documents in `ids`.
 * Server component: it reads the real file sizes, so the numbers stay correct when files are replaced.
 * `skip` and `take` split a long list into two blocks.
 */
export async function RelatedDocs({ place, ids = [], skip = 0, take, title = "Related documents", intro, notes = {}, headingClass = "pc-h2" }: { place?: string; ids?: string[]; skip?: number; take?: number; title?: string; intro?: string; notes?: Record<string, string>; headingClass?: string }) {
  const documents = await getDocuments();
  const rank = (id: string) => (ids.includes(id) ? ids.indexOf(id) : ids.length);
  const list = place
    ? documents.filter((d) => d.places?.includes(place)).sort((a, b) => rank(a.id) - rank(b.id))
    : ids.map((id) => documents.find((d) => d.id === id)).filter((d): d is (typeof documents)[number] => Boolean(d));
  const docs = withSizes(list.slice(skip, take === undefined ? undefined : skip + take));
  if (!docs.length) return null;
  return (
    <section className="pc-reldocs">
      <h2 className={headingClass}>{title}</h2>
      {intro && <p className="pc-muted">{intro}</p>}
      <ul className="pc-doclist">
        {docs.map((d) => (
          <li key={d.id} className="pc-doclink pc-reldoc">
            <Icon name={d.type === "DOCX" ? "doc" : "pdf"} size={22} />
            <div className="pc-reldoc-text">
              <a href={d.file} target="_blank" rel="noopener noreferrer">
                {d.title}
              </a>
              <small>{notes[d.id] ?? [d.category, d.date ?? d.year].filter(Boolean).join(" · ")}</small>
            </div>
            <span className="pc-reldoc-meta">
              {d.type}
              {d.size ? ` · ${d.size}` : ""}
            </span>
            <div className="pc-reldoc-actions">
              <PreviewButton title={d.title} file={d.file} category={d.category} date={d.date ?? d.year} size={d.size} />
              <a className="pc-icon-link" href={d.file} download aria-label={`Download ${d.title}`}>
                <Icon name="download" size={18} />
              </a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
