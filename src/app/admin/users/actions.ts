"use server";

import { revalidatePath } from "next/cache";
import { hashPassword, passwordProblem, temporaryPassword } from "@/lib/password";
import { roles, type Role } from "@/lib/roles";
import { logAudit } from "@/lib/server/audit";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { config } from "@/lib/server/session";
import type { ActionResult } from "../ActionForm";

const text = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);
const isRole = (v: string): v is Role => (roles as string[]).includes(v);

const find = async (id: number) => (await (await db()).execute({ sql: "SELECT * FROM users WHERE id = ?", args: [id] })).rows[0];

export async function addUser(form: FormData): Promise<ActionResult> {
  await requireAdmin("owner");
  const email = text(form, "email").toLowerCase();
  const name = text(form, "name", 100);
  const role = text(form, "role", 20);
  const password = String(form.get("password") ?? "");
  if (!name) return { error: "Enter the person's name." };
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return { error: "Enter a valid email address." };
  if (!isRole(role)) return { error: "Choose a role." };
  const problem = passwordProblem(password, email);
  if (problem) return { error: problem };
  const client = await db();
  if (email === config()?.email || (await client.execute({ sql: "SELECT 1 FROM users WHERE email = ?", args: [email] })).rows.length) return { error: "There is already an account with this email." };
  await client.execute({ sql: "INSERT INTO users (email, name, role, hash) VALUES (?, ?, ?, ?)", args: [email, name, role, hashPassword(password)] });
  await logAudit("Added account", email, role);
  revalidatePath("/admin/users");
  return { message: `Account added. Give ${name} the password yourself; they can change it under My account.` };
}

export async function updateUser(form: FormData): Promise<ActionResult> {
  await requireAdmin("owner");
  const user = await find(Number(form.get("id")));
  if (!user) return { error: "This account no longer exists." };
  const name = text(form, "name", 100);
  const role = text(form, "role", 20);
  if (!name || !isRole(role)) return { error: "Enter a name and choose a role." };
  const active = form.get("active") === "on" ? 1 : 0;
  await (await db()).execute({ sql: "UPDATE users SET name = ?, role = ?, active = ? WHERE id = ?", args: [name, role, active, Number(user.id)] });
  await logAudit("Edited account", String(user.email), `${role}${active ? "" : " (switched off)"}`);
  revalidatePath("/admin/users");
  return { message: "Saved." };
}

export async function resetUserPassword(form: FormData): Promise<ActionResult> {
  await requireAdmin("owner");
  const user = await find(Number(form.get("id")));
  if (!user) return { error: "This account no longer exists." };
  const password = temporaryPassword();
  await (await db()).execute({ sql: "UPDATE users SET hash = ? WHERE id = ?", args: [hashPassword(password), Number(user.id)] });
  await logAudit("Reset account password", String(user.email));
  return { message: `New password (shown only once): ${password}` };
}

export async function deleteUser(form: FormData) {
  await requireAdmin("owner");
  const user = await find(Number(form.get("id")));
  if (user) {
    await (await db()).execute({ sql: "DELETE FROM users WHERE id = ?", args: [Number(user.id)] });
    await logAudit("Deleted account", String(user.email));
  }
  revalidatePath("/admin/users");
}
