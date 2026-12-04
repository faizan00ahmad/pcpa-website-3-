import { blockVersions } from "@/lib/server/blocks";
import { when } from "./AdminShell";

/** "Earlier versions" box shown under every page editor. */
export async function Versions({ block, action }: { block: string; action: (form: FormData) => Promise<void> }) {
  const versions = await blockVersions(block);
  if (!versions.length) return null;
  return (
    <section className="adm-card">
      <h2>Earlier versions</h2>
      <p className="adm-muted">Put back an earlier saved version. The current one is kept as a version too.</p>
      {versions.map((v) => (
        <form key={v.id} action={action}>
          <input type="hidden" name="id" value={v.id} />
          <button type="submit" className="adm-btn adm-btn-quiet">
            Restore {when(v.at)}
          </button>
        </form>
      ))}
    </section>
  );
}
