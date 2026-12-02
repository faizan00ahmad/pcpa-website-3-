import "server-only";
import { headers } from "next/headers";

/*
 * The visitor's address, used for rate limits. Set TRUST_PROXY to say how the host forwards it:
 *   (empty)     use x-forwarded-for if present, taking the LAST address (the one added by the host's own proxy)
 *   "none"      ignore forwarding headers: every visitor is "unknown" (only for a server without a proxy)
 *   "header:X"  read one named header, for example "header:x-real-ip" or "header:cf-connecting-ip"
 */
export async function clientIp(): Promise<string> {
  const head = await headers();
  const mode = (process.env.TRUST_PROXY ?? "").trim().toLowerCase();
  if (mode === "none") return "unknown";
  if (mode.startsWith("header:")) return head.get(mode.slice(7))?.trim().slice(0, 64) || "unknown";
  const forwarded = head.get("x-forwarded-for");
  const last = forwarded?.split(",").map((s) => s.trim()).filter(Boolean).pop();
  return (last || head.get("x-real-ip")?.trim() || "unknown").slice(0, 64);
}
