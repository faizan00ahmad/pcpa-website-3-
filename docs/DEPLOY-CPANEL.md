# Putting the PCPA website on cPanel

## 0. Before you start
- The hosting must offer **Setup Node.js App** with **Node 20.9 or newer**. Ask the host if you do not see it.
- A mailbox on the domain for sending (for example `website@pcpa.pk`).
- On your computer, download a backup first (Admin > System > Download backup) if you have entered content locally.

## 1. Build on your computer
```powershell
npm install
```
```powershell
npm test
```
```powershell
npm run build
```

## 2. Upload
Upload to a folder such as `/home/USER/pcpa-app`:
`.next/` (without `.next/cache`), `public/`, `src/`, `scripts/`, `package.json`, `package-lock.json`, `next.config.mjs`, `tsconfig.json`, `server.js`.

Do **not** upload `node_modules`, `data`, `.env.local`, `.next-dev`, `.claude` or `pcpa-website-3-`.

## 3. Create the data folder
Create `/home/USER/pcpa-data` **outside** the application folder. To move existing content, unzip your backup into it, so that you have `pcpa-data/pcpa.db` and `pcpa-data/uploads/`.

## 4. Create the Node.js app
cPanel > Setup Node.js App > Create Application:
| Field | Value |
|---|---|
| Node.js version | 20.9 or newer |
| Application mode | Production |
| Application root | `pcpa-app` |
| Application URL | your domain |
| Application startup file | `server.js` |

Press **Run NPM Install**. Do this on the server: some packages (pictures) are different on Linux.

## 5. Admin login
On your computer run the command below and answer the two questions. Use a new password of 12 or more characters.
```powershell
npm run set-admin
```
Copy `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` from `.env.local` into the app's environment variables.

## 6. Environment variables
| Name | Value |
|---|---|
| `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` | from step 5 |
| `DATA_DIR` | `/home/USER/pcpa-data` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | cPanel > Email Accounts > Connect Devices (port 465) |
| `MAIL_FROM` | the sending mailbox |
| `MAIL_TEST_TO` | your own address while testing; **remove it afterwards** |
| `MAIL_TO` | `hr@pcpa.pk` |
| `MAIL_CC` | `secretarygeneral@pcpa.pk` |
| `TRUST_PROXY` | start with it empty; see step 8 |
| `PRIVATE_QUOTA_MB` | optional, default 2048 |

Press **Restart**.

## 7. HTTPS
cPanel > SSL/TLS Status > run AutoSSL, then turn on **Force HTTPS Redirect** for the domain. The admin sign-in needs HTTPS.

## 8. Check
1. Open `https://your-domain/api/health`. It must show `"ok": true`.
2. Sign in at `/admin`, open **System**. Every line should say OK.
3. Send a test form. With `MAIL_TEST_TO` set, the email must reach you. Then remove `MAIL_TEST_TO` and restart.
4. Visitor address: sign in with a wrong password five times from your phone on mobile data, then confirm that your computer can still sign in. If both are blocked, the host hides the address: ask which header carries it and set `TRUST_PROXY=header:x-real-ip` (or the name they give).

## 9. Backups and updates
- Weekly: Admin > System > Download backup. Store it privately.
- Restore: stop the app, unzip the backup into `DATA_DIR` (replace `pcpa.db`, delete `pcpa.db-wal` and `pcpa.db-shm`), start the app.
- Update: download a backup, build on your computer, upload the same files as in step 2, run NPM Install if `package.json` changed, restart. `DATA_DIR` is not touched. Database changes apply by themselves on the first start.

## If something fails
| Problem | Look at |
|---|---|
| "503" or blank page | The app log in cPanel; Node version; was `.next` uploaded completely |
| Cannot sign in | The three admin variables; HTTPS |
| Forms saved, no email | System page; SMTP password; open the submission to read the error |
| Uploads fail | Permissions of `DATA_DIR` |
| Large upload refused | The host's request size limit (the site allows 25 MB) |
