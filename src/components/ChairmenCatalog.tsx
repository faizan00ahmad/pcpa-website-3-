import Image from "next/image";
import type { Chairman } from "@/content/people";
import { getLeadership } from "@/lib/server/leadership";

const ordinal = (n: number) => (n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`);
const span = (c: { from: number; to: number }) => `${c.from} – ${c.to}`;

/** Which term this is for people who chaired more than once (counted from the earliest). */
function termNumbers(list: Chairman[]) {
  const asc = [...list].sort((a, b) => a.from - b.from);
  const seen: Record<string, number> = {};
  const out = new Map<Chairman, { n: number; total: number }>();
  const total: Record<string, number> = {};
  for (const c of asc) total[c.name] = (total[c.name] ?? 0) + 1;
  for (const c of asc) {
    seen[c.name] = (seen[c.name] ?? 0) + 1;
    out.set(c, { n: seen[c.name], total: total[c.name] });
  }
  return out;
}

/** One group per decade, oldest first, labelled with the years it really covers. */
function erasOf(list: Chairman[]) {
  const decade = (c: Chairman) => Math.floor(c.from / 10) * 10;
  return [...new Set(list.map(decade))]
    .sort((a, b) => a - b)
    .map((d) => {
      const group = list.filter((c) => decade(c) === d);
      return { label: `${Math.min(...group.map((c) => c.from))} – ${Math.max(...group.map((c) => c.to))}`, list: group };
    });
}

/** Every chairman as a horizontal catalogue card, grouped by period: the earliest at the top, the current one last. */
export async function ChairmenCatalog() {
  const { cabinet, formerChairmen, term } = await getLeadership();
  const current: Chairman = { name: cabinet[0].name, photo: cabinet[0].image, ...term };
  const chairmen = [...[...formerChairmen].sort((a, b) => a.from - b.from || a.to - b.to), current];
  const nums = termNumbers(chairmen);
  return (
    <div className="pc-chair">
      <p className="pc-chair-intro">
        <strong>{chairmen.length} chairmen terms</strong> since {Math.min(...chairmen.map((c) => c.from))}, from the first elected Chairman to today.
      </p>

      {erasOf(chairmen).map((era) => {
        const list = era.list;
        return (
          <section key={era.label} className="pc-chair-era" aria-label={`Chairmen ${era.label}`}>
            <h2 className="pc-chair-era-h">
              <span>{era.label}</span>
              <small>
                {list.length} term{list.length === 1 ? "" : "s"}
              </small>
            </h2>
            <ul className="pc-chair-list">
              {list.map((c) => {
                const t = nums.get(c)!;
                return (
                  <li key={`${c.name}-${c.from}`} className="pc-chair-card">
                    <span className="pc-chair-photo">
                      <Image src={c.photo} alt={c.name} width={300} height={400} sizes="150px" />
                    </span>
                    <div className="pc-chair-body">
                      <p className="pc-chair-term">{span(c)}</p>
                      <h3 className="pc-chair-name">{c.name}</h3>
                      <p className="pc-chair-meta">
                        <span>{c === current ? "Current Chairman" : "Chairman"}</span>
                        {t.total > 1 && <span className="pc-chair-again">{ordinal(t.n)} term</span>}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
