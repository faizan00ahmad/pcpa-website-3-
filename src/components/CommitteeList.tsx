import Image from "next/image";
import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { initialsOf } from "@/components/ProfileCards";
import { photoOf } from "@/content/member-photos";
import { chiefCoordinator, committees, type Committee } from "@/content/committees";
import { getDocuments } from "@/lib/server/content";
import { PreviewButton } from "@/features/PreviewButton";
import { withSizes } from "@/lib/docs";

type FeatureProps = {
  id: string;
  /** Pill at the top: the office or the committee name */
  tag: string;
  tagIcon: IconName;
  name: string;
  meta: { icon: IconName; text?: string }[];
  text?: string;
  /** Initials in the circle; without it the committee icon is shown */
  mark?: string;
  /** Portrait shown in the circle instead of initials */
  photo?: string;
  doc?: string;
  href?: string;
  /** Text of the button that opens `href` */
  view?: string;
};

/** The large green card used for every committee and for the Chief Coordinator. */
async function Feature({ id, tag, tagIcon, name, meta, text, mark, photo, doc, href, view = "View committee" }: FeatureProps) {
  const [d] = withSizes((await getDocuments()).filter((x) => x.id === doc));
  return (
    <section className="pc-chief" aria-labelledby={id}>
      <span className="pc-chief-mark" aria-hidden={photo ? undefined : true}>
        {photo ? <Image src={photo} alt={name} width={296} height={296} sizes="148px" /> : (mark ?? <Icon name={tagIcon} size={44} />)}
      </span>
      <div className="pc-chief-body">
        <h3 id={id} className="pc-chief-tag">
          <Icon name={tagIcon} size={14} /> {tag}
        </h3>
        <p className="pc-chief-name">{name}</p>
        <ul className="pc-chief-meta">
          {meta
            .filter((m) => m.text)
            .map((m) => (
              <li key={m.text}>
                <Icon name={m.icon} size={16} /> {m.text}
              </li>
            ))}
        </ul>
        {text && <p className="pc-chief-text">{text}</p>}
        <div className="pc-chief-actions">
          {href && (
            <Link href={href} className="pc-chief-go" aria-label={`${view}: ${tag}`}>
              {view} <Icon name="arrow" size={16} />
            </Link>
          )}
          {d && <PreviewButton title={d.title} file={d.file} category={d.category} date={d.date ?? d.year} size={d.size} />}
          {d && (
            <a className="pc-chief-dl" href={d.file} download aria-label={`Download ${d.title}`}>
              <Icon name="download" size={16} /> Letter
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

function CommitteeCard({ c }: { c: Committee }) {
  return (
    <Feature
      id={`com-${c.slug}`}
      tag={c.name}
      tagIcon={c.icon as IconName}
      name={c.convener?.name ?? "Convener to be announced"}
      mark={c.convener && initialsOf(c.convener.name)}
      photo={c.convener && (c.convener.photo ?? photoOf(c.convener.name, c.convener.company))}
      meta={[
        { icon: "users", text: c.convener ? "Convener" : undefined },
        { icon: "building", text: c.convener?.company },
      ]}
      doc={c.doc}
      // no button when the committee's page would show nothing beyond this card (convener only, no letter)
      href={c.members.length || c.coConvener || c.doc ? `/leadership/committees/${c.slug}` : undefined}
    />
  );
}

/** Main committees first, then the other committees, and the Chief Coordinator (with the Regional Coordinators) last. */
export function CommitteeList() {
  const { person, text, doc } = chiefCoordinator;
  return (
    <>
      <h2 className="pc-h2">Main committees</h2>
      {committees
        .filter((c) => c.group === "main")
        .map((c) => (
          <CommitteeCard key={c.slug} c={c} />
        ))}

      <h2 className="pc-h2">Other approved committees</h2>
      {committees
        .filter((c) => c.group === "other")
        .map((c) => (
          <CommitteeCard key={c.slug} c={c} />
        ))}

      <h2 className="pc-h2">Coordinators</h2>
      <Feature
        id="chief-coordinator"
        tag="Chief Coordinator · 2026-28"
        tagIcon="shield"
        name={person.name}
        mark={initialsOf(person.name)}
        photo={photoOf(person.name, person.company)}
        meta={[
          { icon: "building", text: person.company },
          { icon: "pin", text: person.area },
        ]}
        text={text}
        doc={doc}
        href="/leadership/committees/regional-coordinators"
        view="View Regional Coordinators"
      />
    </>
  );
}
