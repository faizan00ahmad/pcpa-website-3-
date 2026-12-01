// Checks the email settings in .env.local and sends one test message.
// Usage: npm run test-email -- you@example.com
import { existsSync, readFileSync } from "node:fs";
import nodemailer from "nodemailer";

if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
}

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
const to = process.argv[2];
const missing = Object.entries({ SMTP_HOST, SMTP_USER, SMTP_PASS }).filter(([, v]) => !v).map(([k]) => k);
if (missing.length) {
  console.error(`Fill these in .env.local first: ${missing.join(", ")}`);
  process.exit(1);
}
if (!to || !to.includes("@")) {
  console.error("Say where to send the test, for example: npm run test-email -- you@example.com");
  process.exit(1);
}

const port = Number(SMTP_PORT) || 465;
const transport = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS }, connectionTimeout: 20_000 });
try {
  await transport.verify();
  console.log(`Signed in to ${SMTP_HOST}:${port} as ${SMTP_USER}.`);
  await transport.sendMail({ from: { name: "PCPA Website", address: MAIL_FROM || SMTP_USER }, to, subject: "PCPA website test email", text: "If you can read this, the website can send email." });
  console.log(`Test email sent to ${to}. Check the inbox and the spam folder.`);
} catch (error) {
  console.error("Not sent:", error.message);
  process.exit(1);
}
