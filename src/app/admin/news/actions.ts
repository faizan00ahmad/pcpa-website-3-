"use server";

import { logAudit } from "@/lib/server/audit";
import { invalidate, tags } from "@/lib/server/cache";
import { redirect } from "next/navigation";
import type { NewsPost } from "@/content/news";
import { requireAdmin } from "@/lib/server/auth";
import { getAllNews } from "@/lib/server/content";
import { db } from "@/lib/server/db";
import { chosen, removeUpload, saveUpload, UploadError } from "@/lib/server/files";
import { bin, binnedRefs } from "@/lib/server/trash";

const DEFAULT_IMAGE = "/images/farm/farmers-inspecting-crops.jpg";
const text = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);
const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "news";

export async function saveNews(form: FormData) {
  await requireAdmin("content");
  const current = (await getAllNews()).find((n) => n.slug === text(form, "slug"));
  const title = text(form, "title");
  const date = text(form, "date", 10);
  const paragraphs = text(form, "body", 20000).split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean);
  if (!title || !paragraphs.length) return { error: "A title and the text of the news are required." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return { error: "Choose the date of the news." };

  const url = text(form, "sourceUrl", 500);
  if (url && !/^https?:\/\//i.test(url)) return { error: "The source link must start with http:// or https://" };
  const outlet = text(form, "sourceOutlet");

  let image = current?.image ?? DEFAULT_IMAGE;
  const upload = chosen(form.get("image"));
  try {
    if (upload) image = await saveUpload(upload, "images");
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message };
    throw error;
  }

  const client = await db();
  let slug = current?.slug;
  if (!slug) {
    const taken = new Set([...(await getAllNews()).map((n) => n.slug), ...(await binnedRefs("news"))]);
    const base = slugify(title);
    slug = base;
    for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  }
  const post: NewsPost = {
    slug,
    path: `/news/${slug}`,
    title,
    shortTitle: text(form, "shortTitle") || title,
    author: text(form, "author") || "PCPA Secretariat",
    published: longDate(date),
    updated: current ? longDate(new Date().toISOString().slice(0, 10)) : longDate(date),
    image,
    tag: text(form, "tag", 40) || undefined,
    stat: text(form, "stat", 12) || undefined,
    paragraphs,
    source: url && outlet ? { outlet, title: text(form, "sourceTitle") || title, url } : undefined,
  };
  const published = form.get("status") === "published" ? 1 : 0;

  if (current) {
    await client.execute({ sql: "UPDATE news SET published = ?, data = ? WHERE slug = ?", args: [published, JSON.stringify(post), slug] });
    if (upload && current.image !== image) await removeUpload(current.image);
  } else {
    // new posts go to the top of the list
    await client.execute({ sql: "INSERT INTO news (slug, position, published, data) VALUES (?, (SELECT COALESCE(MIN(position), 0) - 1 FROM news), ?, ?)", args: [slug, published, JSON.stringify(post)] });
  }
  await logAudit(current ? "Edited news" : "Added news", slug, `${title}${published ? "" : " (draft)"}`);
  invalidate(tags.news);
  redirect("/admin/news");
}

export async function deleteNews(form: FormData) {
  await requireAdmin("content");
  const post = (await getAllNews()).find((n) => n.slug === String(form.get("id")));
  if (post) {
    await bin("news", post.slug, post.title);
    await logAudit("Deleted news", post.slug, post.title);
  }
  invalidate(tags.news);
  redirect("/admin/news");
}
