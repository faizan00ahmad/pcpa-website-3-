/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { getAllNews } from "@/lib/server/content";
import { ActionForm } from "../../ActionForm";
import { AdminShell } from "../../AdminShell";
import { DeleteBox } from "../../DeleteBox";
import { deleteNews, saveNews } from "../actions";

export const metadata: Metadata = { title: "Edit news" };

/** "November 18, 2026" back to the value a date field understands. */
function isoDate(text: string) {
  const d = new Date(`${text} UTC`);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export default async function EditNews({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin("content");
  const { slug } = await params;
  // "new" is the empty form
  const post = (await getAllNews()).find((n) => n.slug === slug);
  if (!post && slug !== "new") notFound();

  return (
    <AdminShell current="/admin/news">
      <p>
        <Link className="adm-link" href="/admin/news">
          ← All news
        </Link>
      </p>
      <h1>{post ? "Edit news" : "Add news"}</h1>
      <div className="adm-card adm-narrow">
        <ActionForm action={saveNews} submit="Save">
          <input type="hidden" name="slug" value={post?.slug ?? ""} />
          <label htmlFor="title">Title *</label>
          <input id="title" name="title" defaultValue={post?.title} required maxLength={200} />
          <label htmlFor="shortTitle">Short title (optional)</label>
          <input id="shortTitle" name="shortTitle" defaultValue={post?.shortTitle} maxLength={200} />
          <label htmlFor="date">Date *</label>
          <input id="date" name="date" type="date" defaultValue={post ? isoDate(post.published) : new Date().toISOString().slice(0, 10)} required />
          <label htmlFor="body">Text * (leave an empty line between paragraphs)</label>
          <textarea id="body" name="body" rows={12} defaultValue={post?.paragraphs.join("\n\n")} required />
          <label htmlFor="image">Picture (JPG, PNG or WebP, up to 5 MB)</label>
          {post && <img className="adm-preview" src={post.image} alt="Current picture" />}
          <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" />
          <label htmlFor="author">Author</label>
          <input id="author" name="author" defaultValue={post?.author ?? "PCPA Secretariat"} maxLength={200} />
          <label htmlFor="tag">Topic label on the photo (optional)</label>
          <input id="tag" name="tag" defaultValue={post?.tag} maxLength={40} />
          <label htmlFor="stat">Headline figure on the photo (optional, for example +53%)</label>
          <input id="stat" name="stat" defaultValue={post?.stat} maxLength={12} />
          <label htmlFor="sourceOutlet">Source name (optional)</label>
          <input id="sourceOutlet" name="sourceOutlet" defaultValue={post?.source?.outlet} maxLength={200} />
          <label htmlFor="sourceTitle">Source headline (optional)</label>
          <input id="sourceTitle" name="sourceTitle" defaultValue={post?.source?.title} maxLength={200} />
          <label htmlFor="sourceUrl">Source link (optional)</label>
          <input id="sourceUrl" name="sourceUrl" type="url" defaultValue={post?.source?.url} maxLength={500} />
          <label htmlFor="status">Show on the website</label>
          <select id="status" name="status" defaultValue={post && !post.draft ? "published" : "draft"}>
            <option value="draft">Draft – not visible</option>
            <option value="published">Published</option>
          </select>
        </ActionForm>
        {post && <DeleteBox action={deleteNews} id={post.slug} what="news item" />}
      </div>
    </AdminShell>
  );
}
