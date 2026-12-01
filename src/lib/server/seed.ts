import "server-only";
import type { Client, InStatement } from "@libsql/client";
import * as about from "@/content/about";
import * as committees from "@/content/committees";
import { directory } from "@/content/directory";
import { documents } from "@/content/documents";
import * as ec from "@/content/ec-2026-28";
import * as events from "@/content/events";
import * as gallery from "@/content/gallery";
import * as membership from "@/content/membership";
import { news } from "@/content/news";
import * as people from "@/content/people";
import * as site from "@/content/site";

/**
 * One-time import of the content written in src/content into the database. It runs only while the database is
 * empty, so later edits made in the admin panel are never overwritten.
 */
export async function seed(client: Client) {
  const done = await client.execute("SELECT 1 FROM meta WHERE key = 'seeded'");
  if (done.rows.length) return;

  const blocks = {
    about: { ...about },
    committees: { committees: committees.committees, chiefCoordinator: committees.chiefCoordinator, committeeDocs: committees.committeeDocs, publicVsConfidential: committees.publicVsConfidential },
    executiveCommittee: { title: ec.ecTitle, declared: ec.ecDeclared, corporate: ec.ecCorporate, associate: ec.ecAssociate },
    events: { ...events },
    gallery: { albums: gallery.galleryEvents, photos: gallery.gallery },
    membership: { ...membership },
    leadership: { cabinet: people.cabinet, formerChairmen: people.formerChairmen },
    site: { site: site.site, offices: site.offices, officialEmails: site.officialEmails, socialLinks: site.socialLinks },
  };

  const statements: InStatement[] = [
    ...directory.map((m) => ({
      sql: "INSERT OR IGNORE INTO members (no, cls, company, city, person, email, photo) VALUES (?, ?, ?, ?, ?, ?, ?)",
      args: [m.no, m.cls, m.company, m.city, m.person ?? null, m.email ?? null, m.photo ?? null],
    })),
    ...news.map((n, i) => ({ sql: "INSERT OR IGNORE INTO news (slug, position, data) VALUES (?, ?, ?)", args: [n.slug, i, JSON.stringify(n)] })),
    ...documents.map((d, i) => ({ sql: "INSERT OR IGNORE INTO documents (id, position, data) VALUES (?, ?, ?)", args: [d.id, i, JSON.stringify(d)] })),
    ...Object.entries(blocks).map(([key, value]) => ({ sql: "INSERT OR IGNORE INTO blocks (key, data) VALUES (?, ?)", args: [key, JSON.stringify(value)] })),
    { sql: "INSERT OR IGNORE INTO meta (key, value) VALUES ('seeded', ?)", args: [new Date().toISOString()] },
  ];
  await client.batch(statements, "write");
}
