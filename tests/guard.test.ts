import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

/* Every admin page, action file and route must check the signed-in administrator. A new file that forgets would be public. */
const root = path.join(__dirname, "..", "src", "app", "admin");
const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(path.join(dir, n)).isDirectory() ? files(path.join(dir, n)) : [path.join(dir, n)]));

test("every admin page, action and route checks the administrator", () => {
  const guarded = files(root).filter((f) => /(page\.tsx|actions\.ts|route\.ts)$/.test(f) && !f.includes(`${path.sep}login${path.sep}`) && f !== path.join(root, "actions.ts")); // the sign-in and sign-out actions are open by nature
  assert.ok(guarded.length >= 10, "expected to find the admin files");
  for (const f of guarded) assert.match(readFileSync(f, "utf8"), /requireAdmin\(|isAdmin\(/, `${path.relative(root, f)} does not check the administrator`);
});

test("public forms never write outside the private folder", () => {
  const submit = readFileSync(path.join(__dirname, "..", "src", "features", "submit.ts"), "utf8");
  assert.ok(!/saveUpload\(/.test(submit), "visitors must not be able to write to the public /media folders");
});

test("each part of the panel asks for its own role", () => {
  const area: Record<string, string> = { news: "content", documents: "content", leadership: "content", "executive-committee": "content", committees: "content", meetings: "content", gallery: "content", pages: "content", submissions: "office", members: "office", settings: "owner", system: "owner", activity: "owner", users: "owner", account: "any", trash: "any" };
  for (const f of files(root)) {
    const top = path.relative(root, f).split(path.sep)[0];
    if (!/(page\.tsx|actions\.ts|route\.ts)$/.test(f) || ["login", "page.tsx", "actions.ts"].includes(top)) continue;
    assert.ok(area[top], `${top} has no role decided`);
    const asked = [...readFileSync(f, "utf8").matchAll(/(?:requireAdmin|isAdmin)\("(\w+)"\)/g)].map((m) => m[1]);
    assert.ok(asked.length && asked.every((a) => a === area[top]), `${path.relative(root, f)} should ask for ${area[top]}`);
  }
});

test("restoring a backup is for the owner only", () => {
  assert.match(readFileSync(path.join(__dirname, "..", "src", "app", "api", "admin", "restore", "route.ts"), "utf8"), /isAdmin\("owner"\)/);
});
