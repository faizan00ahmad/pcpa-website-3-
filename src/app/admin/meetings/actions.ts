"use server";

import { revalidatePath } from "next/cache";
import type { ElectionCycle, ElectionDoc, ElectionStage, KeyDate, MeetingRow } from "@/content/events";
import { requireAdmin } from "@/lib/server/auth";
import { BlockError, restoreBlock, saveBlock } from "@/lib/server/blocks";
import { checkEvents, EVENTS_KEY, getEvents, type Events } from "@/lib/server/events";
import { chosen, saveUpload, UploadError } from "@/lib/server/files";
import { isoOf, showDate } from "@/lib/dates";
import type { ActionResult } from "../ActionForm";

const groups: MeetingRow["group"][] = ["Executive Committee", "Cabinet Meetings", "HR & IT Committee", "AGM / EGM", "Other Meetings"];
const text = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);
const count = (form: FormData, name: string, max: number) => Math.min(Number(form.get(name)) || 0, max);

/** A document is either uploaded in the row or given as a link; an upload wins. */
async function linkOrUpload(form: FormData, field: string): Promise<string> {
  const file = chosen(form.get(`${field}_file`));
  return file ? await saveUpload(file, "docs") : text(form, field, 500);
}

export async function saveEvents(form: FormData): Promise<ActionResult> {
  await requireAdmin("content");
  try {
    const meetings: MeetingRow[] = [];
    for (let i = 0; i < count(form, "m_n", 200); i++) {
      if (form.get(`m_del_${i}`)) continue;
      const title = text(form, `m_title_${i}`);
      if (!title) continue;
      const iso = text(form, `m_date_${i}`, 10);
      const group = groups.find((g) => g === text(form, `m_group_${i}`)) ?? "Other Meetings";
      const row: MeetingRow = { ref: text(form, `m_ref_${i}`, 40) || `MTG-${iso.replace(/-/g, "")}-${i + 1}`, date: showDate(iso), title, status: text(form, `m_status_${i}`, 60) || "Held", group };
      for (const key of ["agenda", "minutes"] as const) {
        const v = await linkOrUpload(form, `m_${key}_${i}`);
        if (v) row[key] = v;
      }
      const online = text(form, `m_online_${i}`, 500);
      if (online) row.online = online;
      meetings.push(row);
    }
    meetings.sort((a, b) => isoOf(b.date).localeCompare(isoOf(a.date)));

    const keyDates: KeyDate[] = [];
    for (let i = 0; i < count(form, "k_n", 100); i++) {
      if (form.get(`k_del_${i}`)) continue;
      const title = text(form, `k_title_${i}`);
      if (!title) continue;
      const sort = text(form, `k_date_${i}`, 10);
      const k: KeyDate = { date: showDate(sort), sort, title };
      const note = text(form, `k_note_${i}`, 500);
      const href = text(form, `k_href_${i}`, 300);
      if (note) k.note = note;
      if (href) k.href = href;
      keyDates.push(k);
    }
    keyDates.sort((a, b) => b.sort.localeCompare(a.sort));

    const electionStages: ElectionStage[] = [];
    for (let i = 0; i < count(form, "s_n", 30); i++) {
      if (form.get(`s_del_${i}`)) continue;
      const label = text(form, `s_label_${i}`);
      if (label) electionStages.push({ label, status: text(form, `s_status_${i}`, 60), date: showDate(text(form, `s_date_${i}`, 10)), done: !!form.get(`s_done_${i}`) });
    }

    const electionDocs: ElectionDoc[] = [];
    for (let i = 0; i < count(form, "d_n", 60); i++) {
      if (form.get(`d_del_${i}`)) continue;
      const title = text(form, `d_title_${i}`);
      if (title) electionDocs.push({ title, status: text(form, `d_status_${i}`, 60), file: await linkOrUpload(form, `d_file_${i}`) });
    }

    const previousElections: ElectionCycle[] = [];
    for (let i = 0; i < count(form, "p_n", 30); i++) {
      const cycle = text(form, `p_cycle_${i}`, 40);
      if (!cycle) continue;
      const docs = text(form, `p_docs_${i}`, 5000)
        .split(/\r?\n/)
        .map((line) => line.split("|").map((x) => x.trim()))
        .filter((p) => p[0] || p[1])
        .map(([title, file]) => ({ title: title ?? "", file: file ?? "" }));
      previousElections.push({ cycle, docs });
    }

    const data: Events = { keyDates, meetings, electionStages, electionDocs, previousElections };
    await saveBlock(EVENTS_KEY, data, `Meetings ${meetings.length}, key dates ${keyDates.length}, election documents ${electionDocs.length}`, checkEvents, await getEvents());
  } catch (error) {
    if (error instanceof UploadError || error instanceof BlockError) return { error: error.message };
    throw error;
  }
  revalidatePath("/admin/meetings");
  return { message: "Saved. The website shows the change now." };
}

export async function restoreEvents(form: FormData) {
  await requireAdmin("content");
  await restoreBlock(EVENTS_KEY, Number(form.get("id")));
  revalidatePath("/admin/meetings");
}
