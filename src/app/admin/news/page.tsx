/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { getAllNews } from "@/lib/server/content";
import { AdminShell } from "../AdminShell";

export const metadata: Metadata = { title: "News admin" };

export default async function NewsAdmin() {
  await requireAdmin("content");
  const news = await getAllNews();
  return (
    <AdminShell current="/admin/news">
      <div className="adm-head">
        <h1>News</h1>
        <Link className="adm-btn" href="/admin/news/new">
          Add news
        </Link>
      </div>
      <ul className="adm-cards">
        {news.map((n) => (
          <li key={n.slug} className="adm-card adm-item">
            <img src={n.image} alt="" />
            <strong>{n.title}</strong>
            <span className="adm-muted">{n.published}</span>
            <span className={`adm-badge${n.draft ? "" : " new"}`}>{n.draft ? "Draft" : "Published"}</span>
            <Link className="adm-link" href={`/admin/news/${n.slug}`}>
              Edit
            </Link>
          </li>
        ))}
      </ul>
      {!news.length && <p className="adm-muted">No news yet.</p>}
    </AdminShell>
  );
}
