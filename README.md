# PCPA – Website 3 – Liquid Glass design

Pakistan Crop Protection Association website (Next.js 15, React 19, TypeScript, plain CSS). The same pages as the proposal in an Apple-style Liquid Glass look: a floating glass navigation pill, translucent blurred surfaces with specular edges over a soft green aurora, a structured hero / services / figures / leadership / dates / news / contact layout, and light/dark mode.

Subtle motion throughout (scroll reveals, count-up figures, hover lifts, hero entrance; all switched off for visitors who prefer reduced motion).

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

Requires Node 20.9 or newer. Fonts are bundled, so no network access is needed to build.

## What is real and what is a placeholder

* Real PCPA data: offices and contacts, Cabinet, Executive Committee 2026-2028 (30 members, Corporate and Associate class), election and AGM dates, the 40 documents and their PDFs, committee composition for 2026-28, and the member directory (77 Corporate and 379 Associate members: company, class, city, and authorized person and email where listed) from the 2025-26 lists.
* **Placeholders to replace before going public:** the membership numbers in the directory (`PCPA-C-001`, `PCPA-A-001`, … are generated from list order, and the renewal form fills in details from them), the Facebook and Instagram links, and the approximate map positions of both offices (all in `src/content/`).
* From the redesign proposal: the membership procedure and the fee schedule. **Confirm the fees with PCPA before relying on them.**
* Drafted from public information and **pending PCPA review**: About, Vision, Mission, Objectives, Governance and Affiliations wording.
* Photos: the Photo Gallery (Meetings > Photo Gallery) holds only photographs of PCPA meetings and events. Farm photos supplied for the redesign are used as hero and page-banner images and in a few pages. **Confirm usage rights for the farm photos before going public** (one carried a third-party watermark, which was cropped out; several were small web images and were enlarged, so original high-resolution files would look sharper). Gallery captions are brief descriptions; dates and occasions are to be updated.
* Shown as "to be updated": meeting minutes and decisions.

## Documents

* The Download Centre previews documents in the page (PDFs in the browser's own viewer, Word files rendered with `docx-preview`), with Open and Download buttons and previous/next.
* Documents marked `featured: true` in `src/content/documents.ts` are always listed first (the membership procedure forms and the Trade Organizations Act and Rules, 2013).
* The same documents also appear where they are needed, through the `RelatedDocs` block: Membership (overview, apply, procedure, fees, directory, renew), About > Governance, Leadership (committees, executive committee, former chairmen) and Elections.

## Forms and tracking

* All forms (membership application, renewal, complaints, suggestions, Secretariat requests, contact, careers) are saved in the database and appear in the admin panel under Submissions.
* Documents can be attached to membership applications, complaints, suggestions and career applications; only the signed-in administrator can download them.
* Every submission is emailed to HR with a copy to the Secretary General once SMTP is set up. Unsent emails can be sent again from Admin > System.
* Track works from any device for complaints and suggestions: reference number plus the email or mobile given on the form.
* Member Portal (`/portal`): the office gives a member access on the member's admin screen; the member signs in with the membership number and sees the record, fee status and own requests.

## Admin panel

* Address: `/admin`. The owner login is set with `npm run set-admin` (stored as a hash in `.env.local`, never in Git). The owner adds editor and office accounts under Accounts; everyone changes their own password under My account.
* Screens: Dashboard, Submissions, News, Documents, Members, Leadership, Executive Committee, Committees, Meetings & Elections, Gallery, Page text, Deleted items, Settings, Accounts, Activity, System, My account.
* Database: SQLite (`pcpa.db`) in `data/` or in `DATA_DIR`. Page editors use the files in `src/content` until their first save; after that the database wins.
* Backup and restore: Admin > System. Health check for monitors: `/api/health`.
* Hosting: see [docs/DEPLOY-CPANEL.md](docs/DEPLOY-CPANEL.md). On Vercel the local database is temporary, for demonstration only.

## Structure

* `src/content/*` – the starting content (the admin panel overrides it once saved).
* `src/features/*` – interactive features (download centre, directory, forms, tracker, meetings, portal).
* `src/components/*` – layout and shared blocks. `src/app/globals.css` – this design's styles.
