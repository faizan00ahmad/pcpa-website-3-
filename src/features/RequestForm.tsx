"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { accept, attachmentError } from "@/features/attachments";
import { PhotoField } from "@/features/PhotoField";
import { lookupMember } from "@/features/member";
import { applyConfirmation, renewChoice, updateChoice } from "@/features/forms";
import { submitForm } from "@/features/submit";
import { formRecipients, mailto, makeRef, readStore, writeStore } from "@/lib/util";

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "select" | "textarea" | "file" | "checkbox" | "change" | "choice";
  /** For "change" fields: the question on the tick box, and the kind of value asked for once ticked. */
  ask?: string;
  inputType?: "text" | "email" | "tel" | "textarea";
  /** Height of a textarea, in lines. */
  rows?: number;
  required?: boolean;
  options?: string[];
  placeholder?: string;
  help?: string;
  wide?: boolean;
  /** Writes "(Mandatory)" beside the label. */
  mark?: boolean;
  /** Shown only while the choice field `field` has the answer `value` (for example the membership number after "Yes"). */
  showIf?: { field: string; value: string };
  /** Regular expression the typed value must match. */
  pattern?: string;
  /** A file field whose files are sent with the form (otherwise the sender is asked to email them). */
  upload?: boolean;
  /** Upload fields: only one file, and which kinds the file picker offers. */
  single?: boolean;
  accept?: string;
  /** A picture field with "Take Photo" and "Upload Photo" buttons. */
  camera?: boolean;
  /** An update-form file field shown as a tick box; ticking it opens the picture or file choice. */
  tick?: string;
  /** Upload fields: the file is sent under this name (the extension is kept), so the office can tell what it is. */
  rename?: string;
};

export type FormConfig = {
  heading: string;
  intro?: string;
  prefix: string; // reference prefix, e.g. CMP
  kind: string; // label stored with the record, e.g. "Complaint"
  fields: FieldDef[];
  submitLabel: string;
  mailSubject: string;
  confidentialNote?: string;
  /** No "(Mandatory)" text and no red asterisks; required fields are still checked. */
  noMarks?: boolean;
  /** "directory": typing a company name, or a membership number in the field named `lookupField`, fills the form from the member directory. */
  lookup?: "directory";
  lookupField?: string;
};

export type StoredRecord = { ref: string; kind: string; createdAt: string; status: string; summary: string; sent?: boolean; contact?: string };

export const RECORDS_KEY = "pcpa-records";

/** Request form: sends the details to the website's database. If that fails (or the server cannot keep them), they can be sent by email, copy or download. */
/** Shown once after a complaint is received, so the reference number is not missed. */
function RefPopup({ reference, kind }: { reference: string; kind: string }) {
  const box = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!box.current?.open) box.current?.showModal();
  }, []);
  return (
    <dialog ref={box} className="pc-refpop" aria-labelledby="refpop-title">
      <span className="pc-icon pc-icon-lg">
        <Icon name="check" size={26} />
      </span>
      <h2 id="refpop-title" className="pc-h3">
        {kind} received
      </h2>
      <p>Your reference number is</p>
      <p className="pc-ref">{reference}</p>
      <p className="pc-muted">Save this number. You need it, with your email or mobile, to track the status. {kind === "Suggestion" ? "Suggestions have their own number, separate from complaints." : ""}</p>
      <div className="pc-actions">
        <button
          type="button"
          className="pc-btn pc-btn-primary"
          onClick={() =>
            navigator.clipboard
              ?.writeText(reference)
              .then(() => setCopied(true))
              .catch(() => {})
          }
        >
          {copied ? "Copied" : "Copy number"}
        </button>
        <a className="pc-btn pc-btn-outline" href="/complaints/track">
          Track status
        </a>
        <button type="button" className="pc-btn pc-btn-outline" onClick={() => box.current?.close()}>
          Close
        </button>
      </div>
    </dialog>
  );
}

export function RequestForm({ config, defaults = {}, top }: { config: FormConfig; defaults?: Record<string, string>; top?: ReactNode }) {
  const [result, setResult] = useState<{ ref: string; href: string; text: string; sent: boolean; failed: boolean; pre?: string; pdf?: string; qr?: string } | null>(null);
  // the confirmation (reference number, PDF) must be what the visitor sees, so it is scrolled to the top of the screen and kept there while the page settles
  useEffect(() => {
    if (!result) return;
    const show = () => done.current?.scrollIntoView({ block: "start" });
    show();
    const timers = [80, 400, 1000].map((ms) => setTimeout(show, ms));
    return () => timers.forEach(clearTimeout);
  }, [result]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [match, setMatch] = useState<{ ok: boolean; text: string; at: string } | null>(null);
  /** Renew form: what the visitor chose to do, and which details they ticked to change. */
  const [choice, setChoice] = useState("");
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  /** Answers to "choice" fields, which decide whether a dependent field (showIf) is shown. */
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const updating = choice === updateChoice;
  const latest = useRef("");
  const done = useRef<HTMLDivElement>(null);

  const lookup = config.lookup === "directory";
  const lookupName = config.lookupField ?? "membership";

  /** Builds PCPA-C-094 / PCPA-A-885 (class letter and MS #) while the member types: the prefix and dashes are added for them (C unless they type A). */
  function formatMemberNo(value: string, deleting: boolean) {
    const raw = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!raw || "PCPA".startsWith(raw)) return raw === "PCPA" && !deleting ? "PCPA-" : raw;
    const rest = raw.replace(/^PCPA/, "");
    const cls = /^[CA]/.test(rest) ? rest[0] : "C";
    const digits = rest.replace(/\D/g, "").slice(0, 4);
    if (!digits) return deleting ? `PCPA-${/^[CA]/.test(rest) ? cls : ""}` : `PCPA-${cls}-`;
    return `PCPA-${cls}-${digits}`;
  }

  /** Forms that ask for the class first: the number's prefix follows the class chosen there. */
  const position = (name: string) => config.fields.findIndex((f) => f.name === name);
  const classFirst = position("membership_class") >= 0 && position("membership_class") < position(lookupName);
  const prefixOf = (cls: string) => (cls === "Associate" ? "PCPA-A-" : "PCPA-C-");

  function onMemberInput(e: React.ChangeEvent<HTMLInputElement>) {
    const deleting = (e.nativeEvent as InputEvent).inputType?.startsWith("delete") ?? false;
    const cls = e.target.form?.elements.namedItem("membership_class") as HTMLSelectElement | null;
    if (!classFirst || !cls) {
      e.target.value = formatMemberNo(e.target.value, deleting);
      return;
    }
    if (cls.value) {
      const prefix = prefixOf(cls.value);
      // deleting into the prefix clears the number and asks for the class again
      if (deleting && !e.target.value.toUpperCase().startsWith(prefix)) {
        e.target.value = "";
        cls.value = "";
        return;
      }
      const typed = e.target.value.toUpperCase();
      const digits = (typed.startsWith(prefix) ? typed.slice(prefix.length) : typed).replace(/\D/g, "").slice(0, 4);
      e.target.value = prefix + digits;
    } else {
      e.target.value = formatMemberNo(e.target.value, deleting);
      const letter = /^PCPA-([CA])/.exec(e.target.value)?.[1];
      if (letter) cls.value = letter === "A" ? "Associate" : "Corporate";
    }
  }

  /** The class was chosen: write its prefix into the number field, keeping any digits already there. */
  function onClassChosen(form: HTMLFormElement, cls: string) {
    const input = form.elements.namedItem(lookupName) as HTMLInputElement | null;
    if (!input) return;
    const digits = input.value.replace(/\D/g, "").slice(0, 4);
    input.value = cls ? prefixOf(cls) + digits : "";
    delete input.dataset.auto;
    runLookup(form, lookupName, digits.length >= 3 ? input.value : "");
    input.focus();
  }

  /** Leaving the field completes a short number: PCPA-C-4 becomes PCPA-C-004. */
  function onMemberBlur(e: React.FocusEvent<HTMLInputElement>) {
    const m = e.target.value.match(/^(PCPA-[CA]-)(\d{1,2})$/);
    if (!m || !e.target.form) return;
    e.target.value = m[1] + m[2].padStart(3, "0");
    runLookup(e.target.form, lookupName, e.target.value);
  }

  /** Values put in by the lookup are marked, so they can be replaced or cleared later; anything typed by hand is never touched. */
  function clearFilled(form: HTMLFormElement, keep = "") {
    form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-auto]").forEach((el) => {
      if (el.name !== keep) el.value = "";
      delete el.dataset.auto;
    });
  }

  function onChange(e: React.FormEvent<HTMLFormElement>) {
    const t = e.target as HTMLInputElement;
    delete t.dataset.auto; // edited by hand
    if (t.name === "request_type") {
      setChoice(t.value);
      setTicked({});
      setAnswers((old) => ({ ...old, [t.name]: t.value })); // the photo is asked of renewals only
      return;
    }
    if (t.type === "radio") setAnswers((a) => ({ ...a, [t.name]: t.value }));
    if (!lookup) return;
    if (classFirst && t.name === "membership_class") {
      onClassChosen(e.currentTarget, t.value);
      return;
    }
    if (t.name === lookupName) {
      const value = t.value.trim().toUpperCase();
      // MS numbers have up to four digits: look up once at least three are typed
      runLookup(e.currentTarget, lookupName, /^PCPA-[CA]-\d{3,4}$/.test(value) ? value : "");
    }
  }

  async function runLookup(form: HTMLFormElement, source: string, query: string) {
    latest.current = query;
    if (!query) {
      clearFilled(form, source);
      setMatch(null);
      return;
    }
    const found = await lookupMember(query).catch(() => null);
    if (latest.current !== query) return; // more was typed while waiting
    if (!found) {
      clearFilled(form, source);
      setMatch({ ok: false, at: source, text: "No member found. Check it, or fill in the details by hand." });
      return;
    }
    const values: Record<string, string> = {
      [lookupName]: found.no,
      company: found.company,
      membership_class: found.cls,
      person: found.person ?? "",
      email: found.email ?? "",
      contact: found.email ?? "",
      city: found.city === "Not listed" ? "" : found.city,
    };
    for (const [name, value] of Object.entries(values)) {
      const el = form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null;
      // a field holding only the number prefix counts as empty; a lookup by company name also decides the class
      const empty = !el?.value || /^PCPA-[CA]-$/.test(el.value) || (name === "membership_class" && source === "company");
      if (!el || name === source || (!empty && !el.dataset.auto)) continue;
      el.value = value;
      if (value) el.dataset.auto = "1";
      else delete el.dataset.auto;
    }
    const has = (name: string) => config.fields.some((f) => f.name === name);
    const nameLabel = config.fields.find((f) => f.name === "person")?.label.startsWith("Name") ? "name" : "authorized person";
    const missing = [!found.person && has("person") && nameLabel, !found.email && (has("email") || has("contact")) && "email"].filter(Boolean).join(" and ");
    setMatch({
      ok: true,
      at: source,
      text: `Member found: ${found.company} · ${found.cls} · ${found.city}. ${missing ? `The member list has no ${missing}, so please type it.` : "Details filled in; please check them."}`,
    });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const values: Record<string, string> = {};
    const details: string[] = [];
    for (const fd of config.fields) {
      if (fd.type === "file") continue;
      const v = f.get(fd.name);
      values[fd.name] = String(v ?? "").trim();
      if (fd.type === "change" && !values[fd.name]) continue; // only the changes asked for
      if (fd.showIf && !values[fd.name]) continue; // an optional note left empty
      details.push(`${fd.label}: ${fd.type === "checkbox" ? (v ? "Yes" : "No") : values[fd.name]}`);
    }
    const summary = (values.subject || values.company || values.person || config.kind).slice(0, 80);
    let ref = "";
    let sent = false;
    let failed = false;
    let pre: string | undefined;
    let qr: string | undefined;
    let pdf: string | undefined;
    setError("");
    if (updating && !values.new_other && !config.fields.some((fd) => (fd.type === "change" || fd.tick) && ticked[fd.name])) {
      setError("Choose at least one detail to change.");
      return;
    }
    const uploads = new FormData();
    for (const fd of config.fields) {
      if (fd.type !== "file" || !fd.upload) continue;
      let given = false;
      for (const v of f.getAll(fd.name)) {
        if (!(v instanceof File) || v.size === 0) continue;
        given = true;
        if (fd.rename) uploads.append(fd.name, v, `${fd.rename}${/\.[a-z0-9]+$/i.exec(v.name)?.[0] ?? ""}`);
        else uploads.append(fd.name, v);
      }
      if (fd.tick && ticked[fd.name] && !given) {
        setError(`Please attach: ${fd.label}`);
        return;
      }
    }
    const files = Array.from(uploads.values()) as File[];
    const problem = attachmentError(files);
    if (problem) {
      setError(problem);
      return;
    }
    if (files.length) details.push(`Documents: ${files.map((x) => x.name).join(", ")}`);
    setBusy(true);
    try {
      const res = await submitForm(config.prefix, values, String(f.get("website") ?? ""), files.length ? uploads : undefined);
      if ("error" in res) {
        setError(res.error);
        setBusy(false);
        return; // keep what was typed
      }
      ref = res.ref;
      sent = res.durable;
      pre = res.pre;
      qr = res.qr;
      pdf = res.pdf;
    } catch {
      failed = true;
      ref = makeRef(config.prefix);
    }
    setBusy(false);
    const lines = [...(pre ? [`Application reference number: ${pre}`] : []), `Reference: ${ref}`, `Type: ${config.kind}`, "", ...details];
    const records = readStore<StoredRecord[]>(RECORDS_KEY, []);
    writeStore(RECORDS_KEY, [{ ref, kind: config.kind, createdAt: new Date().toISOString(), status: "Received", summary, sent, contact: values.email || values.contact || values.mobile }, ...records].slice(0, 50));
    // the subject says what it is: application, renewal or update
    const subject = values.request_type === updateChoice ? "Membership update" : config.mailSubject;
    setResult({ ref, href: mailto(`${subject} - ${values.company || values.person || ""} - ${ref}`, lines, formRecipients.to, formRecipients.cc), text: lines.join("\n"), sent, failed, pre, pdf, qr });
    clearFilled(form);
    form.reset();
    setChoice("");
    setTicked({});
    setMatch(null);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  }

  function downloadPdf(base64: string, name: string) {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function download(text: string, ref: string) {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${ref}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (result) {
    const attach = config.fields.some((f) => f.type === "file") ? " Attach any supporting files to your message." : "";
    const mustEmail = config.fields.some((f) => f.type === "file" && !f.upload);
    const complaint = config.prefix === "CMP" || config.prefix === "SUG"; // both get a reference number and a pop-up
    if (config.prefix === "CAR" && result.sent) {
      return (
        <div className="pc-card pc-success" role="status" ref={done} style={{ scrollMarginTop: 170 }}>
          <span className="pc-icon pc-icon-lg">
            <Icon name="check" size={26} />
          </span>
          <h2 className="pc-h3">Thank you, your CV has been received</h2>
          <p className="pc-muted">It has reached the PCPA Secretariat.</p>
          <div className="pc-actions">
            <button type="button" className="pc-btn pc-btn-outline" onClick={() => setResult(null)}>
              Send another
            </button>
          </div>
        </div>
      );
    }
    // a membership application is always taken by the server and emailed from there: the visitor gets the PDF, never a text file
    const handled = result.sent || Boolean(result.pdf);
    // a membership application shows one number only: the application reference
    const single = config.prefix === "MEM" && handled && Boolean(result.pre);
    return (
      <div className="pc-card pc-success" role="status" ref={done} style={{ scrollMarginTop: 170 }}>
        {complaint && result.sent && <RefPopup reference={result.ref} kind={config.kind} />}
        <span className="pc-icon pc-icon-lg">
          <Icon name={handled ? "check" : "mail"} size={26} />
        </span>
        <h2 className="pc-h3">{single ? "Thank you for applying" : handled ? `${config.kind} sent to the Secretariat` : `One more step: send your ${config.kind.toLowerCase()}`}</h2>
        {single ? (
          <>
            <p>Your application reference number is</p>
            <p className="pc-ref">{result.pre}</p>
            <p className="pc-muted">{applyConfirmation}</p>
          </>
        ) : (
          <>
            <p>Your reference number is</p>
            <p className="pc-ref">{result.ref}</p>
          </>
        )}
        {result.pdf && (
          <div className="pc-actions">
            <button type="button" className="pc-btn pc-btn-primary" onClick={() => downloadPdf(result.pdf!, result.pre ?? result.ref)}>
              <Icon name="download" size={18} /> Download your application (PDF)
            </button>
          </div>
        )}
        {result.qr && (
          <figure className="pc-qr">
            {/* a data URL made by the server, nothing for next/image to optimise */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={result.qr} alt="QR code to download your application" width={220} height={220} />
            <figcaption className="pc-muted">Scan with your phone to download your application.</figcaption>
          </figure>
        )}
        <button type="button" className="pc-textlink pc-copy" onClick={() => copy(single ? result.pre! : result.ref)}>
          {copied ? "Copied" : "Copy reference"}
        </button>
        {handled ? (
          <p className="pc-muted">{single ? "Keep this number and quote it whenever you contact the Secretariat." : `Keep this number. Quote it when you contact the Secretariat about this ${config.kind.toLowerCase()}.`}{mustEmail && " Email any supporting files to the Secretariat, quoting this number."}</p>
        ) : (
          <>
            <p className="pc-muted">
              {result.failed ? "We could not send it online just now. " : "Nothing has been sent yet. "}
              Choose any option below to get your details to the Secretariat.{attach}
            </p>
            <div className="pc-actions pc-actions-stack">
              <a className="pc-btn pc-btn-primary" href={result.href}>
                <Icon name="mail" size={18} /> Send by email
              </a>
              <button type="button" className="pc-btn pc-btn-outline" onClick={() => copy(result.text)}>
                {copied ? "Details copied" : "Copy details"}
              </button>
              <button type="button" className="pc-btn pc-btn-outline" onClick={() => download(result.text, result.ref)}>
                <Icon name="download" size={18} /> Save as a text file
              </button>
            </div>
            <p className="pc-muted pc-small">No email app on your phone? Copy the details and paste them into your webmail or WhatsApp message to the Secretariat, quoting the reference.</p>
          </>
        )}
        <div className="pc-actions">
          <button type="button" className="pc-btn pc-btn-outline" onClick={() => setResult(null)}>
            Submit another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="pc-card pc-form" onSubmit={onSubmit} onChange={onChange} aria-label={config.heading}>
      {top}
      <h2 className="pc-h3">{config.heading}</h2>
      {config.intro && <p className="pc-muted">{config.intro}</p>}
      {config.confidentialNote && (
        <p className="pc-note">
          <Icon name="lock" size={16} /> {config.confidentialNote}
        </p>
      )}
      <div className="pc-form-grid">
        {config.fields.map((fd) => {
          if (fd.showIf && answers[fd.showIf.field] !== fd.showIf.value) return null;
          const id = `f-${config.prefix}-${fd.name}`;
          const type = fd.type ?? "text";
          const common = { id, name: fd.name, required: fd.required, defaultValue: defaults[fd.name] };
          // a few options shown side by side, so nothing has to be opened to see them
          if (type === "choice") {
            return (
              <fieldset key={fd.name} className="pc-field pc-wide pc-choice">
                <legend>
                  {fd.label}
                  {fd.required && !config.noMarks && <span className="pc-req" aria-hidden> *</span>}
                </legend>
                <div className="pc-choice-row">
                  {fd.options?.map((o) => (
                    <label key={o} className="pc-choice-item">
                      <input type="radio" name={fd.name} value={o} required={fd.required} />
                      <span>{o}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          }
          if (fd.tick) {
            const on = Boolean(ticked[fd.name]);
            return (
              <div key={fd.name} className="pc-field pc-change">
                <label className="pc-check" htmlFor={`${id}-tick`}>
                  <input type="checkbox" id={`${id}-tick`} checked={on} onChange={(e) => setTicked((t) => ({ ...t, [fd.name]: e.target.checked }))} />
                  <span>{fd.tick}</span>
                </label>
                {on &&
                  (fd.camera ? (
                    <PhotoField id={id} name={fd.name} label={fd.label} help={fd.help} />
                  ) : (
                    <>
                      <label htmlFor={id}>
                        {fd.label}
                        <span className="pc-req" aria-hidden> *</span>
                      </label>
                      <input id={id} name={fd.name} type="file" className="pc-input pc-file" required multiple={!fd.single} accept={fd.accept ?? accept} />
                      {fd.help && <small className="pc-help">{fd.help}</small>}
                    </>
                  ))}
              </div>
            );
          }
          if (type === "change") {
            if (!updating) return null;
            const on = Boolean(ticked[fd.name]);
            return (
              <div key={fd.name} className="pc-field pc-change">
                <label className="pc-check" htmlFor={`${id}-tick`}>
                  <input type="checkbox" id={`${id}-tick`} checked={on} onChange={(e) => setTicked((t) => ({ ...t, [fd.name]: e.target.checked }))} />
                  <span>{fd.ask}</span>
                </label>
                {on && (
                  <>
                    <label htmlFor={id}>
                      {fd.label}
                      <span className="pc-req" aria-hidden> *</span>
                    </label>
                    {fd.inputType === "textarea" ? (
                      <textarea id={id} name={fd.name} className="pc-textarea" rows={3} required maxLength={3000} />
                    ) : (
                      <input id={id} name={fd.name} type={fd.inputType ?? "text"} className="pc-input" required autoComplete="off" />
                    )}
                  </>
                )}
              </div>
            );
          }
          if (fd.camera) {
            return (
              <div key={fd.name} className="pc-field pc-wide">
                <PhotoField id={id} name={fd.name} label={fd.label} help={fd.help} />
              </div>
            );
          }
          return (
            <div key={fd.name} className={`pc-field${fd.wide || type === "textarea" ? " pc-wide" : ""}${type === "checkbox" ? " pc-field-check" : ""}`}>
              {type === "checkbox" ? (
                <label className="pc-check" htmlFor={id}>
                  <input type="checkbox" id={id} name={fd.name} required={fd.required} />
                  <span>{fd.label}</span>
                </label>
              ) : (
                <>
                  <label htmlFor={id}>
                    {fd.label}
                    {fd.mark && !config.noMarks && <span className="pc-mandatory"> (Mandatory)</span>}
                    {fd.required && !config.noMarks && <span className="pc-req" aria-hidden> *</span>}
                  </label>
                  {type === "select" ? (
                    <select {...common} className="pc-select" defaultValue={defaults[fd.name] ?? ""}>
                      <option value="" disabled>
                        Select…
                      </option>
                      {fd.options?.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : type === "textarea" ? (
                    <textarea {...common} className="pc-textarea" rows={fd.rows ?? 5} placeholder={fd.placeholder} maxLength={3000} />
                  ) : type === "file" ? (
                    <input id={id} name={fd.name} type="file" className="pc-input pc-file" required={fd.upload && fd.required} {...(fd.upload ? { multiple: !fd.single, accept: fd.accept ?? accept } : {})} />
                  ) : (
                    <input
                      {...common}
                      type={type}
                      className="pc-input"
                      pattern={fd.pattern}
                      title={fd.pattern ? "Numbers only, for example " + (fd.placeholder ?? "").replace("e.g. ", "") : undefined}
                      placeholder={fd.placeholder}
                      autoComplete="off"
                      {...(lookup && fd.name === lookupName ? { onChange: onMemberInput, onBlur: onMemberBlur, maxLength: 14, autoCapitalize: "characters" } : {})}
                    />
                  )}
                  {fd.help && <small className="pc-help">{fd.help}</small>}
                  {match && fd.name === match.at && (
                    <small className={`pc-lookup ${match.ok ? "ok" : "miss"}`} role="status">
                      {match.text}
                    </small>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
      <input type="text" name="website" className="pc-sr" tabIndex={-1} autoComplete="off" aria-hidden />
      {error && (
        <p className="pc-alert" role="alert">
          {error}
        </p>
      )}
      <div className="pc-actions">
        <button type="submit" className="pc-btn pc-btn-primary" disabled={busy}>
          {busy ? "Sending…" : updating ? "Update Request" : choice === renewChoice ? "Renewal Request" : config.submitLabel}
        </button>
      </div>
    </form>
  );
}
