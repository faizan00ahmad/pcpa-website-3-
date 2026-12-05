"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/server/auth";
import { BlockError, restoreBlock, saveBlock } from "@/lib/server/blocks";
import { chosen, saveUpload, UploadError } from "@/lib/server/files";
import { getSettings, SETTINGS_KEY } from "@/lib/server/settings";
import { checkSettings, officeKeys, socialNames, type Mailbox, type Office, type OfficeContact, type Settings } from "@/lib/settings";
import type { ActionResult } from "../ActionForm";

const text = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);
const count = (form: FormData, name: string) => Math.min(Number(form.get(name)) || 0, 40);
/** An empty box is not zero: it is a missing position, which the check refuses. */
const position = (form: FormData, name: string) => Number(text(form, name, 20) || NaN);

async function office(form: FormData, key: string): Promise<Office> {
  const contacts: OfficeContact[] = [];
  for (let i = 0; i < count(form, `${key}_n`); i++) {
    if (form.get(`${key}_c_del_${i}`)) continue;
    const name = text(form, `${key}_c_name_${i}`);
    if (!name) continue; // an empty extra row
    const contact: OfficeContact = { name, role: text(form, `${key}_c_role_${i}`), phone: text(form, `${key}_c_phone_${i}`, 30) };
    const file = chosen(form.get(`${key}_c_file_${i}`));
    const photo = file ? await saveUpload(file, "images") : form.get(`${key}_c_nophoto_${i}`) ? "" : text(form, `${key}_c_keep_${i}`, 300);
    if (photo) contact.photo = photo;
    contacts.push(contact);
  }
  const result: Office = {
    name: text(form, `${key}_name`),
    area: text(form, `${key}_area`, 100),
    address: text(form, `${key}_address`, 300),
    phone: text(form, `${key}_phone`, 30),
    email: text(form, `${key}_email`),
    geo: { lat: position(form, `${key}_lat`), lon: position(form, `${key}_lon`) },
    contacts,
  };
  const mobile = text(form, `${key}_mobile`, 30);
  if (mobile) result.mobile = mobile;
  return result;
}

export async function saveSettings(form: FormData): Promise<ActionResult> {
  await requireAdmin("owner");
  try {
    const mailboxes: Mailbox[] = [];
    for (let i = 0; i < count(form, "m_n"); i++) {
      if (form.get(`m_del_${i}`)) continue;
      const mailbox = { role: text(form, `m_role_${i}`), name: text(form, `m_name_${i}`), email: text(form, `m_email_${i}`) };
      if (mailbox.role || mailbox.email) mailboxes.push(mailbox);
    }
    const data: Settings = {
      email: text(form, "email"),
      phone: text(form, "phone", 30),
      mobile: text(form, "mobile", 30),
      tagline: text(form, "tagline"),
      copyright: text(form, "copyright"),
      offices: { multan: await office(form, officeKeys[0]), lahore: await office(form, officeKeys[1]) },
      mailboxes,
      socials: { Facebook: text(form, `s_${socialNames[0]}`, 300), Instagram: text(form, `s_${socialNames[1]}`, 300) },
    };
    await saveBlock(SETTINGS_KEY, data, "Contact details and offices", checkSettings, await getSettings());
  } catch (error) {
    if (error instanceof UploadError || error instanceof BlockError) return { error: error.message };
    throw error;
  }
  revalidatePath("/admin/settings");
  return { message: "Saved. The website shows the change now." };
}

export async function restoreSettings(form: FormData) {
  await requireAdmin("owner");
  await restoreBlock(SETTINGS_KEY, Number(form.get("id")));
  revalidatePath("/admin/settings");
}
