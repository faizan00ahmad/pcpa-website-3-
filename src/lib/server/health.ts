import "server-only";
import { access, mkdir, unlink, writeFile } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { adminConfigured } from "./auth";
import { dataDir, db, durableStorage } from "./db";
import { privateFiles, uploadsDir } from "./files";
import { mailConfigured } from "./mail";

export async function databaseWorks(): Promise<boolean> {
  try {
    await (await db()).execute("SELECT 1 FROM members LIMIT 1");
    return true;
  } catch (error) {
    console.error("health: database", error);
    return false;
  }
}

export async function uploadsWritable(): Promise<boolean> {
  try {
    const dir = uploadsDir();
    await mkdir(dir, { recursive: true });
    await access(dir, constants.W_OK);
    const probe = path.join(dir, `.probe-${process.pid}`);
    await writeFile(probe, "ok");
    await unlink(probe);
    return true;
  } catch (error) {
    console.error("health: uploads", error);
    return false;
  }
}

export type Check = { name: string; ok: boolean; detail: string };

/** Everything the administrator should see on the System page. */
export async function systemChecks(): Promise<Check[]> {
  const database = await databaseWorks();
  const uploads = await uploadsWritable();
  const outside = Boolean(process.env.DATA_DIR) && !path.resolve(dataDir()).startsWith(process.cwd() + path.sep);
  const used = (await privateFiles()).reduce((n, f) => n + f.size, 0);
  let imaging = true;
  try {
    await import("sharp");
  } catch {
    imaging = false;
  }
  return [
    { name: "Database", ok: database, detail: database ? "Working" : "Cannot be read. See the server log." },
    { name: "Upload folder", ok: uploads, detail: uploads ? "Writable" : "Not writable: check the folder permissions." },
    { name: "Data folder", ok: outside && durableStorage(), detail: outside ? "Outside the application folder" : "Inside the application folder: set DATA_DIR so a redeploy cannot erase it." },
    { name: "Email", ok: mailConfigured(), detail: mailConfigured() ? (process.env.MAIL_TEST_TO ? "Set up in TEST mode: everything goes to MAIL_TEST_TO" : "Set up") : "Not set up: forms are saved but not emailed (SMTP_HOST, SMTP_USER, SMTP_PASS, MAIL_TO)." },
    { name: "Visitor address", ok: Boolean(process.env.TRUST_PROXY), detail: process.env.TRUST_PROXY ? `TRUST_PROXY = ${process.env.TRUST_PROXY}` : "TRUST_PROXY is not set: confirm how your host passes the visitor address." },
    { name: "Picture resizing", ok: imaging, detail: imaging ? "Available" : "Not available on this host: pictures are saved unchanged." },
    { name: "Admin sign-in", ok: adminConfigured(), detail: adminConfigured() ? "Set up" : "ADMIN_EMAIL, ADMIN_PASSWORD_HASH and SESSION_SECRET are needed." },
    { name: "Visitor attachments", ok: true, detail: `${(used / 1048576).toFixed(1)} MB of ${Number(process.env.PRIVATE_QUOTA_MB) || 2048} MB used` },
  ];
}
