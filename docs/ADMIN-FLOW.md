# PCPA Admin: complete flow (to finalize)

Based on the newest pushed code: `main` = `origin/main` = commit `5decb13`, plus 8 files with uncommitted edits in the working tree (complaints pages, gallery.css, site.ts, RequestForm, Tracker, forms, submit). This document describes what exists **today** and what must still be decided or built.

Legend: **DONE** = built and working. **PARTLY** = built, with a gap. **TODO** = not built (the content is still fixed in code).

---

## 1. Big picture

```
Visitor ──► Website form ──► submitForm (validate, rate-limit, spam trap)
                                │
                                ├─► table `submissions`  (status "Received")  ──► Admin: Submissions + Dashboard counts
                                ├─► private attachments (data/uploads/private) ──► Admin download only
                                └─► Email (HR + Secretary General, PDF + attachments) ──► mail status shown in Admin

Admin ──► News / Documents / Members ──► tables news / documents / members ──► Public pages read the DB at every request
Admin ──► Submission: status + reply + private notes ──► Visitor sees status/reply on Track page (complaints & suggestions only)
```

- Stack: Next.js 15, SQLite file `data/pcpa.db` (can point to hosted libSQL with `DATABASE_URL`).
- Public pages are `force-dynamic`: a save in Admin shows on the website immediately (`revalidatePath("/", "layout")`).
- Login: one admin (`admin@pcpa.com`), password hash in env, signed 8-hour cookie, lockout per IP.
- Final hosting: cPanel (Node 20.9+). Vercel is for demos only (database and uploads are temporary there).

---

## 2. Admin screens: status today

| # | Screen | Path | Status | What it controls |
|---|--------|------|--------|------------------|
| 1 | Login | `/admin/login` | DONE | Single admin sign-in |
| 2 | Dashboard | `/admin` | PARTLY | Member counts, class counts, received counts by kind, latest 5, members by city, complaints by status. **Gap:** no "Career applications" tile |
| 3 | Submissions | `/admin/submissions` | DONE | Inbox for all 7 forms, filter by kind/status/search, CSV export, detail page |
| 4 | News | `/admin/news` | DONE | Add/edit/delete, draft/publish, image upload |
| 5 | Documents | `/admin/documents` | DONE | Upload PDF/DOCX, category, year, featured, "places" |
| 6 | Members | `/admin/members` | DONE | Cards with photo, add/edit/delete, CSV import/export |
| 7 | Leadership | (soon) | TODO | Cabinet, former chairmen, EC 2026-28, committees |
| 8 | Meetings & Elections | (soon) | TODO | Meeting rows, key dates, election stages/docs |
| 9 | Gallery | (soon) | TODO | Albums and photos |
| 10 | Settings | `/admin/settings` | DONE | Phones, emails, offices, contacts, social links, footer lines (section 18) |

**Important finding:** the `blocks` table is filled on first run (about, committees, executive committee, events, gallery, membership, leadership, site) but **no public page reads it yet**. Items 7 to 10 are still driven by files in `src/content/`. Building them means: make the public pages read from `blocks`, then build the admin editors.

---

## 3. Full list of forms (7)

All forms are defined in `src/features/forms.ts`. The server accepts only the fields defined there. Every form has a hidden spam trap field and the same rate limit (10 per hour per IP, 300 in total per hour). Reference format: `PCPA-<PREFIX>-<year>-<6 digits>`.

| # | Form | Public page | Prefix | Kind (in admin) | Required fields | Files | Tracking |
|---|------|-------------|--------|------------------|-----------------|-------|----------|
| 1 | Membership application | `/membership/apply` | MEM | Membership application | Company, class (Corporate/Associate), activity, authorized person, designation, email, CEO WhatsApp, city, registered address, declaration | Up to 5 files (PDF, DOCX, JPG, PNG, WebP), 20 MB total, private | No |
| 2 | Renew / Update membership | `/membership/renew` | REN | Membership renewal | Renew or Update, class, membership no., company, person, email, CEO WhatsApp, address, declaration. For Update: at least one "new ..." value | None | No |
| 3 | Complaint | `/complaints` | CMP | Complaint | Company, person, membership no., email, mobile, address, category, subject, description | None (visitor is told to email attachments) | Yes (`/complaints/track`) |
| 4 | Suggestion | `/complaints` | SUG | Suggestion | Same as complaint, membership no. optional, own category list | None | Yes |
| 5 | Secretariat request | `/leadership/secretariat` | REQ | Secretariat request | Service, company, person, email, mobile, address, subject, details | None | No |
| 6 | Contact message | `/contact` | MSG | Message | Person, email, mobile, address, message (company and subject optional) | None | No |
| 7 | Career application (CV) | `/careers` | CAR | Career application | Name, position, email, mobile, CV (one PDF/DOCX), declaration | CV, private | No |

Optional field on most forms: PTCL number. "Directory lookup" (types a membership number or company name and fills person/email from the member list) is used by forms 2, 3, 4, 5 and 6.

### What happens when a visitor submits (same for all 7)
1. Browser checks fields and files. Server checks them again (type judged by magic bytes, not file name).
2. Spam trap and rate limit.
3. Attachments are written to `data/uploads/private/<random>.<ext>`. They are never served by `/media`.
4. Row inserted into `submissions` with status `Received`. The form values are stored as JSON in `data`.
5. The visitor receives the reference number.
6. After the response, an email is sent: To HR, CC Secretary General, reply-to = the visitor's email, subject like `Membership Application - Company - PCPA-MEM-2026-123456`, a PDF summary plus the attachments (up to 15 MB; larger ones are named in the mail and kept for download in Admin).
7. The mail result is saved on the submission (`sent`, `failed`, `off`).

---

## 4. Where each form's impact goes

| Form | Admin inbox | Dashboard tile | Email | Status stages | Visitor sees later |
|------|-------------|----------------|-------|---------------|--------------------|
| Membership application | Yes | "Membership applications" | HR + SG, with documents | Received, Under Scrutiny, Fee Requested, Finance Verified, Scheduled for HR Review, Approved, Deferred, Closed | Nothing |
| Renewal / Update | Yes | "Renewal requests" | HR + SG; subject says Renewal or Update | Same list as above | Nothing |
| Complaint | Yes | "Complaints" + "Complaints by status" | HR + SG | Received, Under Review, Information Required, Referred, Resolved, Closed | Status + admin reply on Track page |
| Suggestion | Yes | "Suggestions" | HR + SG | Same as complaint | Status + reply on Track page |
| Secretariat request | Yes | "Secretariat requests" | HR + SG | Same as complaint | Nothing |
| Message | Yes | "Messages" | HR + SG | Received, Resolved, Closed | Nothing |
| Career application | Yes | **missing tile** | HR + SG, with CV | Received, Under Review, Shortlisted, Closed | Nothing |

Notes:
- Tracking needs the reference **and** an email or mobile that was given in the form (last 10 digits compared). One generic error message, so references cannot be guessed. Rate limited.
- A "Update company details" request does **not** change the member record automatically. The admin reads the new values and edits the member by hand in Members.
- A membership application does **not** create a member automatically. The admin adds the member in Members once approved.

### What the admin does on a submission
Open `/admin/submissions/<ref>`:
- read all fields (labels as the visitor saw them) and download attachments (admin-only route);
- change **status**, write a **reply** to the sender (shown on Track for complaints/suggestions), add **private notes**;
- **Send now / Send again** the email, and see why it failed;
- **Delete** (also deletes its private files).
List page: filter by kind, status, search text; **CSV export** of the filtered list.

---

## 5. How the admin is synchronized

| Source | Table | Admin screen | Public effect |
|--------|-------|--------------|---------------|
| Any of 7 forms | `submissions` | Submissions, Dashboard | Counts update on reload |
| Admin status/reply | `submissions` | Submission detail | Track page shows status + reply (complaints, suggestions) |
| News | `news` | News | `/news`, home page, news pages (drafts hidden) |
| Documents | `documents` | Documents | Download Centre + chosen pages (see section 8) |
| Members | `members` | Members | Directory, class counts, complaint/renew lookup, dashboard |
| Leadership, meetings, gallery, offices, text | `blocks` (seeded) | **Not built** | **Pages still read code files** |

There is no real-time push. The sync is "one database, read on every request", so there is nothing to refresh manually.

---

## 6. Images: how they are uploaded

| Where | Field | Limit | Stored as | Shown on |
|-------|-------|-------|-----------|----------|
| News | image | JPG/PNG/WebP, 5 MB | `/media/images/<24 hex>.jpg` | News list, news page, home |
| Members | photo (can also be removed) | JPG/PNG/WebP, 5 MB | `/media/images/...` | Directory cards |
| Gallery (TODO) | many photos per album | same | `/media/images/...` | `/gallery`, home strip |
| Leadership / office photos (TODO) | per person | same | `/media/images/...` | Cabinet, former chairmen, contact page |

Rules in code (`src/lib/server/files.ts`): the real file type is read from the first bytes, the name is random, the old file is deleted when replaced or when the record is deleted, and the folder `data/uploads/images` is served at `/media/images/...`. Photos that came with the website stay in `public/images` and are never deleted.

Gaps to decide: no cropping or resizing (a 5 MB photo is served as it is, a resize step is advisable); no alt text field for gallery photos yet.

---

## 7. Documents: how they are uploaded

`/admin/documents` then **Add**:
- Title, **category** (Membership Forms, Member Lists, Policies & Rules, Circulars, Meeting Documents, Notifications, Committee Documents, Election Documents), year, date, authority (default "PCPA Secretariat"), status (Latest/Superseded), **Featured** (listed first).
- File: PDF or DOCX, up to 20 MB, stored `data/uploads/docs/<random>.pdf`, served at `/media/docs/...`.
- ID is automatic: `DL-NNN`, never reused. New documents go to the top.
- Replace file on edit (old file deleted). Delete removes the file.

**Places** (tick boxes) decide which pages show the document, besides the Download Centre which lists all:
membership overview, apply, procedure, directory, renew; cabinet; governance; meetings; elections. (Committee documents use a separate list.)

Gaps to decide: file size is not shown; no "visible/hidden" switch (only delete); bulk upload not supported.

---

## 8. Meetings: how meeting links and files get uploaded

**Today:** meeting rows, key dates, election stages and election documents are written in `src/content/events.ts`. Each meeting has: ref, date, title, status, group, and optional **agenda** and **minutes** links. The public Meetings page shows "Agenda" and "Minutes" as links. Only one record exists (AGM 2026). The admin cannot edit these yet (TODO).

**Proposed admin flow (Meetings & Elections screen):**
1. **Add meeting**: date, title, group (Executive Committee, Cabinet Meetings, HR & IT Committee, AGM / EGM, Other), status (Scheduled, Held, Postponed).
2. **Agenda and Minutes**, each either:
   - upload a PDF/DOCX (same upload as Documents, 20 MB), or
   - pick an existing document from the Documents list (no second copy), or
   - paste an external link (starts with `https://`).
3. **Online meeting link** (Zoom / Google Meet / Teams), a new field: shown on the public page only while the meeting is upcoming, hidden automatically after the date.
4. **Key dates** list (home page and Meetings): add/edit/delete a date, title, note, optional link.
5. **Elections**: stages (Schedule, Provisional List, Final Voter List, Election/AGM) with date and done flag; election documents (upload or pick from Documents); previous elections by cycle with documents.
6. Tabs on the public page stay "EC Meetings" and "Other Meetings", chosen by the group.

Decision needed: do you want online meeting links at all (they do not exist today), and who may see them (public or members only; there is no member login)?

---

## 9. Leadership, Gallery, Settings (to build)

- **Leadership**: cabinet (name, title, company, address, web, photo), former chairmen (name, years, photo), Executive Committee 2026-28 tables (Corporate/Associate rows with MS number), committees and their members, regional coordinators, chief coordinator.
- **Gallery**: albums (title, category Meetings/Events, place, date) and photos (upload several at once, caption, alt text, order).
- **Settings**: phone, mobile, general email, role emails (Chairman, Vice Chairman, Secretary General, Finance, Legal, HR&IT), two offices (address, phone, contacts, photo, map position), social links (hidden when empty), footer text, About texts, membership fee texts.
- Email recipients (HR/CC), currently in environment variables: either stay there (safer, recommended) or become a Settings field.

---

## 10. Security, backup, hosting

- Admin: scrypt hash, signed HttpOnly cookie, lockout, every admin page and action checks `requireAdmin()`.
- Visitor files are private (admin download only). Spreadsheet export is protected against formula injection.
- Backup: the whole state is the file `data/pcpa.db` plus the folder `data/uploads`. Members and submissions can be exported to CSV; a one-click "Download backup" screen is **TODO**.
- cPanel: Setup Node.js App (Node 20.9+), set env variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`, `SMTP_*`, `MAIL_*`), keep `data/` outside the deploy folder so redeploys do not wipe it.
- Vercel: demo only (data and uploads disappear).

---

## 11. Decisions needed before finalizing

1. Online meeting link: yes or no, and public or hidden after the date.
2. Should approving a membership application (or an update request) create/update the member automatically, or stay manual?
3. Should the dashboard get a Career applications tile? (Recommended: yes.)
4. Should visitors be able to track renewal, membership and career submissions too? (Today only complaints and suggestions.)
5. Complaints currently have no attachment upload (visitors are told to email). Allow uploads like the membership form?
6. Image resizing on upload (recommended), and alt text for gallery photos.
7. Email recipients: environment variables or an admin Settings page.
8. Membership number format on forms: placeholder shows `PCPA-C-001`, the renewal form asks for the "MS number" from the member list. Confirm the real format.
9. Real data still needed: social media links, exact map positions of both offices, membership numbers.
10. Order of the remaining work: (a) switch public pages to read `blocks`, (b) Leadership, (c) Meetings & Elections, (d) Gallery, (e) Settings, (f) backup download, (g) cPanel deployment guide.

---

## 12. Architecture and code review (senior review)

Checked: `tsc --noEmit` passes with no errors. Not checked: a production build, a real SMTP send, a real cPanel host. There are **no automated tests, no ESLint config and no CI** in the project.

Severity: **High** = fix before go-live. **Medium** = fix before the next admin phase. **Low** = clean-up.

### 12.1 Things my first version of this document missed or got wrong
| # | Finding | Why it matters |
|---|---------|----------------|
| 1 | Section 2 said the blocks are "seeded". There is **no read layer, no write layer, no validation and no history** for them | Leadership, Meetings, Gallery and Settings need one shared `getBlock/saveBlock` module with a typed schema per block. Otherwise each editor will invent its own format |
| 2 | Submissions are shown in admin (and in the email) using the **current** form definition (`formFor(prefix).fields`) | If a label or field is later changed or removed in `forms.ts`, old submissions silently lose fields in the admin view and in emails. The stored data is intact but hidden. Store a snapshot of the labels with each submission, or never delete a field, only deprecate it |
| 3 | The email PDF uses the built-in Helvetica font and replaces any character it cannot draw with "?" | An Urdu name or complaint text becomes "????" in the PDF. The plain-text body is fine. Embed a Unicode font with Urdu support, or send text only |
| 4 | Members CSV export/import does **not carry photos** | A restore on a new server from CSV loses all photos. The backup must include `data/uploads` |
| 5 | An approved application or an update request never touches the member list | Already in section 4. It is a workflow decision, not a bug |

### 12.2 High (fix before go-live)
1. **Client IP is read from `x-forwarded-for` (first value) with no trusted-proxy rule** (`auth.ts`, `rate.ts`). Two opposite failures:
   - If the visitor can send that header, they can invent a new IP on every request, so the login lockout (5 per IP) and the form limit (10 per hour) are bypassed.
   - If the host sends no header (possible on some cPanel setups), every visitor becomes `"unknown"`. **All visitors then share one bucket of 10 submissions per hour and the forms stop working for everyone**, and 5 wrong passwords lock the real admin out.
   Fix: a `TRUST_PROXY` setting per host, use the address added by your own proxy, and test on the real cPanel before launch.
2. **The login lockout can be used against the admin.** The global cap is 30 failed logins per 15 minutes. Anyone can make 30 bad attempts and block the real admin for 15 minutes, again and again. Fix: lock per IP only, add a growing delay, keep the global limit as an alert only.
3. **Public forms can fill the disk.** One request may carry up to 25 MB (`serverActions.bodySizeLimit` is global), and files are written before the submission is stored. With a spoofable IP, 10 per hour per IP and 300 per hour overall still allows several GB per hour. An orphan file also stays on disk if `createSubmission` fails. Fix: a lower body limit for public forms, a quota on the private folder, a CAPTCHA on the forms with file upload (membership, careers), delete the files when the insert fails, and a periodic clean-up of files not referenced by any submission.
4. **Dependencies have known vulnerabilities** (`npm audit --omit=dev`): `nodemailer` 6.x (high, about 20 advisories, fixed in 10.x) and `postcss` bundled in `next` (high, build-time CSS only, low practical risk). Update nodemailer, then re-test email. Update Next inside the 15 line first.
5. **No security headers.** `next.config.mjs` sets none: no Content-Security-Policy, no clickjacking protection, no `Referrer-Policy`, no `Permissions-Policy`, no HSTS. The admin panel can be framed by another site. Add them through `headers()` in `next.config.mjs`, stricter for `/admin/*`.
6. **SQLite is opened without WAL mode or a busy timeout.** On cPanel, Passenger can run more than one Node process. Two writes at once (two form submissions, or a form and an admin save) can fail with "database is locked". Fix: `PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;` when opening, and one app instance if possible.
7. **A redeploy can erase all data.** The database and uploads live under `process.cwd()/data`. On cPanel, replacing the app folder deletes the website's whole data. Add a `DATA_DIR` environment variable pointing outside the app folder, and write the backup procedure before the first real submission.
8. **Visitor files are not scanned.** HR opens CVs and documents from strangers. The type is checked by magic bytes only, and a `.docx` is accepted if it is any ZIP file. Keep download-only, tell staff to open files in a protected viewer, and ask the host about ClamAV.

### 12.3 Medium (before the next admin phase)
9. **`force-dynamic` on the root layout** makes every page, including static About pages, query the database on every request, and makes `revalidatePath("/", "layout")` pointless. On shared hosting this costs CPU and memory. Better: cache reads with tags (`unstable_cache` and `revalidateTag`) and let each admin save invalidate its tag.
10. **Migrations are ad hoc** (a `columns` array, a one-off `addPlaces`, a seed flag). The blocks editors will need schema changes. Add a `schema_version` in `meta` and numbered migration steps now.
11. **No audit log and no versions.** There is one admin, but nothing records who changed or deleted a news item, member, document or status. Once leadership and settings are editable, a wrong edit cannot be undone. Add an `audit` table (time, action, target, summary) and keep the last 10 versions of each block.
12. **Authentication is checked page by page** (`requireAdmin()` at the top of each page and action). One new page without that line is public. There is no middleware as a second layer. Add middleware that redirects `/admin/*` (except login) when the cookie is missing, and keep the per-page signature check.
13. **A session cannot be revoked** except by changing the password (the cookie is stateless). Add "sign out everywhere", using a counter stored in `meta` and included in the signature.
14. **Lists and exports load everything.** The submissions export reads all rows. `LIKE %q%` over the JSON blob is a full scan, and the `%` and `_` characters typed by the admin are not escaped. Fine for hundreds of rows, slow for tens of thousands.
15. **Submission data is one JSON text column.** Reports and filters (by city, class, company) need `json_extract` or promoted columns. Promote `company`, `email`, `mobile` and `membership_no` before the admin gets reports.
16. **Email has no queue or retry.** It is sent once through `after()`. If the mail server is down, the admin has to click "Send now". Add an automatic retry and a dashboard warning "N submissions not emailed".
17. **Recipients fall back to hard-coded real addresses** (`hr@pcpa.pk`, `secretarygeneral@pcpa.pk`) when the environment values are empty. A test site without `MAIL_TEST_TO` would email the real people. Remove the defaults and require explicit settings.
18. **Images are stored as uploaded**: no resize, no re-encode, EXIF (including GPS) is kept. Add resize and metadata stripping (for example with `sharp`, if the host can install it), or lower the limit to 2 MB.
19. **`/media/docs/...` has no `Content-Disposition`**, so a PDF opens inside the site's own origin. The files are admin-uploaded, so the risk is low, but a `Content-Security-Policy: sandbox` header on that route is cheap.
20. **Document IDs use `max + 1`** and are not atomic. With one admin it is fine. Two tabs saving at the same moment would hit the primary key and show an error.
21. **Members have no lifecycle data**: no active/lapsed status, joining date or fee-paid flag. If the Dashboard is to show "new members this year" or lapsed members, these columns are needed before the data grows.

### 12.4 Low (clean-up)
22. A **112 MB duplicate project folder `pcpa-website-3-/`** sits untracked in the repository root. It is excluded from `tsconfig` but not from `.gitignore`. It must not be committed or uploaded to cPanel. The same goes for `.claude/`, `reports/` and `data/pcpa-before-*.db`.
23. `requestForm(preset?)` ignores its parameter. Confirm `docx-preview` is worth its weight.
24. `vercel.json` and the `/tmp` code paths are demo-only. Keep them behind the existing flags and remove them after launch.
25. No README section for backup and restore, and no health route (`/api/health`) that checks the database, mail and disk on the new host.
26. The `hits` table has no index on `(bucket, at)`.

### 12.5 Tests to write first (all small)
- `contactMatches`, `parseCsv` and `csvResponse` (formula injection), file-type detection, `attachmentError`, the status list per kind.
- Login: lockout, wrong email follows the same path as wrong password, cookie signature, expired cookie.
- Form submit: required fields, spam trap, rate limit, a file whose real type does not match is rejected, files removed when the insert fails.
- Every `/admin/*` route redirects to login without a cookie (a loop over the route list; this guards finding 12).

### 12.6 Recommended order (replaces item 10 of section 11)
1. **Safety first:** items 1, 2, 3, 5, 6, 7, 17, update nodemailer and Next, security headers, `DATA_DIR`, middleware guard, WAL, and the tests in 12.5.
2. **Foundation for the remaining admin:** migrations (10), audit log and block versions (11), the shared blocks read/write layer (12.1 item 1), tag-based caching (9).
3. **Screens:** Leadership, Meetings & Elections (with the meeting design in section 8), Gallery, Settings.
4. **Operations:** backup download and restore, health route, cPanel deployment guide, and a dry run on the real host with the real mail account.

---

## 13. Fix log: safety round (done 2026-12-02)

Verified: `tsc` clean, `npm test` 8 of 8 pass, `npm run build` succeeds, production server checked for headers and the admin redirect.

| Finding (section 12) | Status | What was done |
|---|---|---|
| 12.2-1 Client IP | Fixed in code, **must be tested on the real cPanel** | New `src/lib/server/ip.ts`; `TRUST_PROXY` setting (empty = last `x-forwarded-for` address, `none`, or `header:NAME`). Used by login and all rate limits |
| 12.2-2 Login lockout abuse | Fixed | Per-IP only (5 per 15 min) plus a growing wait of 1, 2, 4, 8 seconds. The global cap of 30 is removed |
| 12.2-3 Disk fill | Mostly fixed | Stricter `upload` limit (4 per hour per IP), a quota on the private folder (`PRIVATE_QUOTA_MB`, default 2048), files deleted if the insert fails, a daily clean-up of orphan files from the dashboard. **Not done:** a CAPTCHA, and a lower request size for public forms (Next has one global 25 MB limit) |
| 12.2-4 Dependencies | Partly fixed | `nodemailer` 6 to 10.6.2. Remaining: `postcss` inside `next` (build-time only, the fix needs Next 16, a major upgrade, left for later) |
| 12.2-5 Security headers | Fixed | Framing blocked, nosniff, referrer and permissions policies, HSTS in production, `no-store` on `/admin`, sandbox policy on `/media/docs`. A full script-blocking Content-Security-Policy was **not** added, because it needs testing against the inline scripts and the map |
| 12.2-6 SQLite locking | Fixed | WAL mode and a 5 second busy timeout for the file database |
| 12.2-7 Data erased by redeploy | Fixed in code | `DATA_DIR` setting for database and uploads. **You must set it on cPanel** to a folder outside the app folder |
| 12.2-8 Visitor file scanning | Not done | A `.docx` must now contain a `word/` folder. Virus scanning depends on the host |
| 12.3-12 Second lock on admin | Fixed | `src/middleware.ts` redirects every `/admin` URL without the cookie. A test fails if any admin page, action or route lacks the administrator check |
| 12.3-14 Search wildcards | Fixed | `%` and `_` typed in search are now literal |
| 12.3-16 Email problems unnoticed | Partly fixed | Dashboard tiles "Emails not sent" and "Career applications", and a filter for failed emails. Automatic retry is not built |
| 12.3-17 Hard-coded recipients | Fixed | No built-in addresses: without `MAIL_TO` (or `MAIL_TEST_TO`) email stays off. **Set `MAIL_TO` and `MAIL_CC` on the server** (`hr@pcpa.pk`, `secretarygeneral@pcpa.pk`) or no emails will go out |
| 12.4 hits index | Fixed | Indexes on `hits` and `login_attempts` |
| 12.5 Tests | Started | `npm test`: contact matching, file-type check, attachment limits, CSV, admin guard |

### Still open (next rounds)
- **Foundation:** numbered migrations, audit log and block versions, the shared blocks read/write layer, tag-based caching instead of `force-dynamic`.
- **Not started:** form-snapshot labels (12.1-2), Urdu-capable PDF font (12.1-3), image resize and EXIF removal, session revocation, email retry, promoted submission columns, member status columns.
- **Screens:** Leadership, Meetings & Elections, Gallery, Settings, backup download.
- **Your actions on the host:** set `DATA_DIR`, `MAIL_TO`, `MAIL_CC`, `TRUST_PROXY`, then test login throttling and a form submission from a second device.
- Uncommitted: all of the above sits in the working tree together with your earlier edits. Nothing was committed or pushed.

---

## 14. Fix log: foundation round (done 2026-12-02)

Verified: `tsc` clean, `npm test` 9 of 9, production build succeeds. On a running production server: migrations 1 to 5 recorded on the real database (backup kept as `data/pcpa-before-foundation.db`), a test news post was added, published and deleted, the public `/news` page changed at once each time, and the Activity page showed every step. The test post is gone.

| Item | Status | What was done |
|---|---|---|
| Numbered migrations (12.3-10) | Done | `db.ts` has a numbered list, recorded in `schema_migrations`. Rule: never edit a shipped step, add a new one. |
| Audit log (12.3-11) | Done | `audit` table, `logAudit()`, an **Activity** page in the admin menu. Logged: sign-in, news, documents, members (including CSV import), submission updates, deletes, resent emails, content blocks. Keeps the last 5000 lines. |
| Shared content layer (12.1-1) | Built, not yet used | `src/lib/server/blocks.ts`: `getBlock`, `saveBlock` (with a check function, 2 MB limit, no-op when unchanged), `blockVersions`, `restoreBlock`. Each save keeps the previous content, last 10 versions. The Leadership, Meetings, Gallery and Settings screens will use it. |
| Cached reads (12.3-9) | Done | News, documents and members are read through tagged caches (`cache.ts`); a save in admin invalidates its tag, so the site changes at once. A one-minute expiry is the safety net. Every page is still rendered per request (`force-dynamic` is kept on purpose, so a build on one machine can never freeze old content). |
| Hidden old fields (12.1-2) | Done | Details saved with a submission that the form no longer asks for are shown in admin and in the email, labelled "no longer on the form". |
| Career tile (12.1-4) | Done in round 1 | |

### Still open
- The public pages for leadership, meetings, gallery, offices and page text **still read the files in `src/content`**. Each must be switched to `getBlock(key, fallback)` together with its admin editor, one screen at a time (the fallback is the current file content, so nothing changes visibly until someone edits).
- Not started: Urdu-capable PDF font, image resize and EXIF removal, session revocation ("sign out everywhere"), automatic email retry, promoted submission columns, member status columns, CAPTCHA.
- Multi-process note: the cache lives in each server process's files. If cPanel runs two processes, a change can take up to one minute to show on the other one.

---

## 15. Leadership editor (done 2026-12-02)

**Admin > Leadership** edits the Cabinet (name, position, company, address, website, photo; first person is shown as the current Chairman), the former chairmen (name, years, photo; sorted newest first on save) and the current term years. Add a person in the empty rows at the bottom, remove with the tick box, leave the photo field empty to keep the picture. Every save keeps the earlier version (last 10) with a Restore button, and is logged in Activity.

- The public Cabinet page, the home page and the Former Chairmen page read this content through `getLeadership()`; until the first save they use `src/content/people.ts`, so nothing changed visibly.
- **Migration 6** deleted the old seeded copies in `blocks` (they were never read and were out of date; the seeded Cabinet still had the Secretary General). Rule from now on: a block exists only after someone saves it in admin; any block with saved versions is kept. Backup before this step: `data/pcpa-before-leadership.db`.
- After the first admin save, edits to `src/content/people.ts` no longer show; the admin is then the source.
- Old photos are not deleted when replaced, so that restoring an earlier version never points to a missing picture.
- Not editable yet: Executive Committee table and committees (still in `src/content`).
- Tested live: invalid row rejected, edit visible on `/leadership/former-chairmen` at once, test data removed.

---

## 16. Meetings & Elections editor (done 2026-12-02)

**Admin > Meetings & Elections** edits: the meetings register (title, date, kind, status, reference, agenda, minutes, optional online meeting link), the key dates, the election stages, the election documents and the previous elections.

- Agenda, minutes and election documents: type a link (an existing document or any web address) or choose a PDF/Word file (up to 20 MB); a chosen file wins and is stored in the uploads folder.
- Meetings and key dates are sorted newest first on save; a missing reference is made automatically.
- **Online meeting link** is built as an optional field. The website shows a "Join online" link only when it is filled in, so leaving it empty changes nothing (decision 1 in section 11 can stay open).
- Previous elections: one line per document, `Title | link`.
- Versions (last 10) with Restore, and every save in Activity. Until the first save the pages use `src/content/events.ts`.
- Tested live: a meeting with an online link and agenda link appeared on `/meetings` at once; the elections page and key dates were unchanged; test data removed.
- Not done: automatic hiding of an online link after the meeting date, and email notices of meetings.

---

## 17. Gallery editor (done 2026-12-02)

**Admin > Gallery** edits the albums (title, meeting or event, place, optional date) and their photos. Add photos with the file box of an album (JPG, PNG or WebP, up to 5 MB each, up to 20 new per save, 25 MB per request). The picture size is read from the file, the file name becomes the caption and description, and both can be edited. A photo or a whole album can be removed with a tick box. Dated albums are listed first, newest first; undated ones follow in the order of the form.

- The Photo Gallery page and the home-page strip read this content. If a photo used in the strip is removed, the strip is filled with the first photos of other albums. Until the first save the pages use `src/content/gallery.ts`.
- Versions (last 10) with Restore; every save in Activity.
- Removed photos stay on disk so a restored version never points to a missing picture.
- Tested live: an album with an uploaded PNG appeared on `/gallery` at once with the right size (800 x 500); the 17 existing photos were kept; test data and file removed. New tests: dates and image size (11 tests pass).
- Not done: image resize, EXIF removal, drag-and-drop ordering of photos (photos keep the order they were added).

---

## 18. Settings screen (done 2026-12-03)

**Admin > Settings** edits the general email, main phone and mobile, the footer line and copyright line, both offices (name, short location, address, phones, email, map position, contact people with optional photo), the "Who to write to" addresses on the Contact page, and the Facebook and Instagram links (an empty box hides the icon).

- Read by the home page, Contact page, Secretariat page and footer. Until the first save they use `src/content/site.ts`. Saved as block `site`, with the last 10 versions and Restore.
- Home page "Office Administration" now shows the office contacts that have a photo, plus a Legal Advisor placeholder until a contact with that role has a photo.
- Not editable here: form recipients (environment variables), About page texts, membership fee texts, the website menu.
- Admin editors: grouped fields are now stacked one under the other (this also affects Leadership, Meetings and Gallery).
- Verified: type check, 12 tests, a production build, and a live run of that build on a temporary copy with an empty database (invalid phone refused; save visible on the public pages; Restore put the earlier value back).

---

## 19. Sync audit and completion (done 2026-12-04)

- New screens: Executive Committee, Committees (with coordinators and portraits), Page text, System (health checks, backup download, resend emails, sign out everywhere).
- `/api/health`, `robots.txt`, error pages, `server.js` for cPanel.
- Fixed: uploaded member pictures now show in the directory; past online-meeting links are hidden; chairmen periods follow the data; the first save of every editor can be undone; deleting an entry no longer removes a file still used elsewhere; uploaded pictures are limited to 2000 px and stripped of camera data; complaint attachments are really uploaded.
- Dependencies: `postcss` override and `sharp` added (run `npm install`).
- Full report: `docs/System_Sync_QA_Report.pdf`. Deployment: `docs/DEPLOY-CPANEL.md`.

