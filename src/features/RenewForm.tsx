"use client";

/* Renew / Update Membership, laid out and worded as the form supplied to the Secretariat: fill in, review, send. */
import { useEffect, useRef, useState } from "react";
import { attachmentError } from "@/features/attachments";
import { lookupMember } from "@/features/member";
import { PhotoField } from "@/features/PhotoField";
import { RECORDS_KEY, type StoredRecord } from "@/features/RequestForm";
import { renewChoice, renewConfirmation, renewForm, updateChoice, updateSections, type UpdateItem } from "@/features/forms";
import { submitForm } from "@/features/submit";
import { formRecipients, mailto, makeRef, readStore, writeStore } from "@/lib/util";

const documentTypes = ".pdf,.docx,.jpg,.jpeg,.png,.webp";
const declaration = renewForm.fields.find((f) => f.name === "declaration")!.label;
const unknownAnswers: Record<string, string> = { na: "Not available / N/A" };
const isFile = (item: UpdateItem) => item.kind === "logo" || item.kind === "photo";

type Request = { values: Record<string, string>; uploads: FormData; summary: string; names: string[] };

function saveText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The logo is sent as it is (a transparent PNG must stay transparent), so it has its own picker. */
function LogoPick({ name }: { name: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  useEffect(() => () => URL.revokeObjectURL(preview), [preview]);
  return (
    <>
      <p>Upload a fresh company logo here.</p>
      <button type="button" onClick={() => input.current!.click()}>
        Upload Company Logo
      </button>
      <input
        ref={input}
        type="file"
        name={name}
        accept=".jpg,.jpeg,.png"
        hidden
        onChange={(e) => {
          const chosen = e.target.files?.[0] ?? null;
          setFile(chosen);
          setPreview(chosen ? URL.createObjectURL(chosen) : "");
        }}
      />
      {file && (
        <>
          {/* a blob: URL of the visitor's own picture */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="preview" src={preview} alt="Company Logo preview" />
          <div className="fileinfo">{file.name}</div>
          <button
            type="button"
            onClick={() => {
              input.current!.value = "";
              setFile(null);
              setPreview("");
            }}
          >
            Remove Picture
          </button>
        </>
      )}
    </>
  );
}

type Member = NonNullable<Awaited<ReturnType<typeof lookupMember>>>;

/** What the member list holds for a line of the checklist. */
const listed = (member: Member | null, name: string) => ({ up_status: member?.cls, up_company: member?.company, up_rep_name: member?.person, up_company_email: member?.email })[name] ?? "";

function Row({ item, on, onTick, known }: { item: UpdateItem; on: boolean; onTick: (on: boolean) => void; known: string }) {
  const [knowledge, setKnowledge] = useState("known");
  const id = `um-${item.name}`;
  // the member list fills "Existing"; anything typed by hand is never replaced
  useEffect(() => {
    const field = document.getElementById(`${id}-existing`) as HTMLInputElement | null;
    if (!field || (field.value && !field.dataset.auto)) return;
    field.value = known;
    if (known) field.dataset.auto = "1";
    else delete field.dataset.auto;
  }, [id, known, on]);
  const control = (suffix: "existing" | "next", off: boolean) => {
    const common = { id: `${id}-${suffix}`, name: `${item.name}_${suffix}`, required: !off, disabled: off, onInput: (e: React.FormEvent<HTMLElement>) => delete e.currentTarget.dataset.auto };
    if (item.kind === "select")
      return (
        <select {...common} defaultValue="">
          <option value="">Select…</option>
          {item.options?.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      );
    if (item.kind === "textarea") return <textarea {...common} maxLength={1000} />;
    return <input {...common} type={item.kind ?? "text"} maxLength={200} autoComplete="off" />;
  };
  return (
    <div className="row">
      <label className="check">
        <input type="checkbox" className="toggle" checked={on} onChange={(e) => onTick(e.target.checked)} />
        Update {item.label}
      </label>
      {on && (
        <div className="details">
          {item.kind === "logo" ? (
            <LogoPick name={item.name} />
          ) : item.kind === "photo" ? (
            <PhotoField id={id} name={item.name} label="" help={`Upload a fresh ${item.who} picture here.`} takeLabel="Take Picture" uploadLabel="Choose from Gallery" />
          ) : (
            <>
              <div className="grid">
                <div className="field">
                  <label htmlFor={`${id}-existing`}>Existing {item.label}</label>
                  {control("existing", knowledge !== "known")}
                  <div className="choice">
                    {[["known", "Enter Existing"], ["na", "Not available / N/A"]].map(([value, text]) => (
                      <label key={value}>
                        <input type="radio" name={`${item.name}_knowledge`} value={value} checked={knowledge === value} onChange={() => setKnowledge(value)} />
                        {text}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <label htmlFor={`${id}-next`}>Change To</label>
                  {control("next", false)}
                </div>
              </div>
              <div className="required-note">Both fields are required for this selected change.</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function RenewForm() {
  const [mode, setMode] = useState(renewChoice);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [documents, setDocuments] = useState<File[]>([]);
  const [step, setStep] = useState<"form" | "done">("form");
  const [request, setRequest] = useState<Request | null>(null);
  const [done, setDone] = useState<{ ref: string; sent: boolean; pdf?: string; link?: string; qr?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0); // a new form after a request has gone
  const top = useRef<HTMLDivElement>(null);
  const updating = mode === updateChoice;
  // the class comes first: it writes PCPA-C- or PCPA-A-, and only the digits are typed after it
  const [cls, setCls] = useState("");
  const [digits, setDigits] = useState("");
  const prefix = cls ? `PCPA-${cls === "Associate" ? "A" : "C"}-` : "";
  // looked up in the member list once three digits are typed
  const number = prefix && digits.length >= 3 ? prefix + String(Number(digits)).padStart(3, "0") : "";
  const [found, setFound] = useState<{ number: string; member: Member | null } | null>(null);
  useEffect(() => {
    if (!number) return;
    let current = true; // a slow answer for an earlier number is dropped
    lookupMember(number)
      .catch(() => null)
      .then((member) => current && setFound({ number, member }));
    return () => {
      current = false;
    };
  }, [number]);
  const answered = number && found?.number === number ? found : null;
  const member = answered?.member ?? null;

  // renewing: the member list fills in the details that are still empty; anything typed by hand is kept
  useEffect(() => {
    if (!member) return;
    for (const [name, value] of [["company", member.company], ["person", member.person], ["email", member.email]] as const) {
      const field = document.getElementById(`f-REN-${name}`) as HTMLInputElement | null;
      if (field && value && !field.value) field.value = value;
    }
  }, [member, mode]);

  function show(next: "form" | "done") {
    setError("");
    setStep(next);
    top.current?.scrollIntoView({ block: "start" });
  }

  /** Checks the form, puts the request together and sends it. */
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const text = (name: string) => String(f.get(name) ?? "").trim();
    const selected = updating ? updateSections.flatMap((s) => s.items.filter((i) => ticked[i.name]).map((item) => ({ heading: s.heading, item }))) : [];
    const other = updating ? text("new_other") : "";
    if (updating && !selected.length && !other && !documents.length) return setError("Select a detail to update, or describe the change in Other Details.");

    const values: Record<string, string> = { request_type: mode, membership_class: cls, membership: prefix + String(Number(digits)).padStart(3, "0"), email: text("email"), new_other: other, declaration: "on" };
    const uploads = new FormData();
    const names: string[] = [];
    const lines = ["PCPA – Pakistan Crop Protection Association", updating ? "Membership Update Request" : "Membership Renewal Request", `Membership Class: ${cls}`, `Membership Number: ${values.membership}`, `Email: ${values.email}`, ""];
    if (!updating) {
      for (const [name, label] of [["company", "Company Name"], ["person", "Authorized Person"], ["ceo_whatsapp", "CEO WhatsApp Number"], ["ptcl", "PTCL Number"], ["address", "Address"]] as const) {
        values[name] = text(name);
        if (values[name]) lines.push(`${label}: ${values[name]}`);
      }
      const photo = f.get("photo");
      if (photo instanceof File && photo.size) {
        uploads.append("photo", photo, photo.name);
        names.push(photo.name);
        lines.push(`CEO / Authorized Person Photo: ${photo.name}`);
      }
      lines.push("");
    }
    for (const { heading, item } of selected) {
      lines.push(`${heading} — ${item.label}`);
      if (isFile(item)) {
        const file = f.get(item.name);
        if (!(file instanceof File) || !file.size) return setError(`Please upload a fresh ${item.label.toLowerCase()}.`);
        const name = `${item.fileName}${/\.[a-z0-9]+$/i.exec(file.name)?.[0] ?? ""}`;
        uploads.append(item.name, file, name);
        names.push(name);
        lines.push(`Fresh picture: ${name}`, "");
      } else {
        const answer = unknownAnswers[text(`${item.name}_knowledge`)];
        const before = answer ?? text(`${item.name}_existing`);
        const after = text(`${item.name}_next`);
        if (item.kind === "select" && before === after) return setError(`Please select a different value for ${item.label}.`);
        values[item.name] = `Existing: ${before} | Change To: ${after}`;
        lines.push(`Existing: ${before}`, `Change To: ${after}`, "");
      }
    }
    if (other) lines.push(`Other Details: ${other}`, "");
    if (documents.length) {
      lines.push("Supporting Documents:");
      for (const file of documents) {
        uploads.append("attachment", file);
        names.push(file.name);
        lines.push(file.name);
      }
      lines.push("");
    }
    const problem = attachmentError(Array.from(uploads.values()) as File[]);
    if (problem) return setError(problem);
    lines.push("Declaration confirmed.");
    const next = { values, uploads, names, summary: lines.join("\n") };
    setRequest(next);
    void send(next);
  }

  function savePdf(base64: string, name: string) {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function send(request: Request) {
    setBusy(true);
    setError("");
    let ref: string;
    let sent = false;
    let copy: { pdf?: string; link?: string; qr?: string } = {};
    try {
      const res = await submitForm(renewForm.prefix, request.values, "", request.names.length ? request.uploads : undefined);
      if ("error" in res) {
        setBusy(false);
        return setError(res.error);
      }
      ref = res.ref;
      copy = { pdf: res.pdf, link: res.link, qr: res.qr };
      // as on Apply: a PDF to hand means the server has the request, with or without a permanent database
      sent = res.durable || Boolean(res.pdf || res.link);
    } catch {
      ref = makeRef(renewForm.prefix);
    }
    const records = readStore<StoredRecord[]>(RECORDS_KEY, []);
    writeStore(RECORDS_KEY, [{ ref, kind: renewForm.kind, createdAt: new Date().toISOString(), status: "Received", summary: request.values.membership, sent }, ...records].slice(0, 50));
    setBusy(false);
    setDone({ ref, sent, ...copy });
    show("done");
  }

  function startAgain() {
    setRound((n) => n + 1);
    setTicked({});
    setCls("");
    setDigits("");
    setDocuments([]);
    setRequest(null);
    setDone(null);
    show("form");
  }

  return (
    <div ref={top} style={{ scrollMarginTop: 170 }}>
      <form key={round} hidden={step !== "form"} className="pc-card pc-form" onSubmit={submit} onInvalidCapture={(e) => (e.target as Element).closest("details")?.setAttribute("open", "")} aria-label={renewForm.heading}>
        <h2 className="pc-h3">{renewForm.heading}</h2>
        <p className="pc-muted">Say whether you are renewing or updating, choose your membership class, then type your PCPA Membership Number (the one in the member list). Authorized person and email are filled in from the member directory.</p>
        <div className="pc-form-grid">
          <fieldset className="pc-field pc-wide pc-choice">
            <legend>
              What would you like to do? (Renew / Update)
              <span className="pc-req" aria-hidden> *</span>
            </legend>
            <div className="pc-choice-row">
              {[renewChoice, updateChoice].map((choice) => (
                <label key={choice} className="pc-choice-item">
                  <input type="radio" name="request_type" value={choice} required checked={mode === choice} onChange={() => (setMode(choice), setError(""))} />
                  <span>{choice === renewChoice ? "Renew membership" : "Update company details"}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="pc-field">
            <label htmlFor="f-REN-class">
              Membership Class<span className="pc-req" aria-hidden> *</span>
            </label>
            <select id="f-REN-class" name="membership_class" className="pc-select" required value={cls} onChange={(e) => setCls(e.target.value)}>
              <option value="" disabled>
                Select…
              </option>
              <option>Corporate</option>
              <option>Associate</option>
            </select>
          </div>
          <div className="pc-field">
            <label htmlFor="f-REN-membership">
              PCPA Membership Number<span className="pc-req" aria-hidden> *</span>
            </label>
            <input
              id="f-REN-membership"
              name="membership"
              className="pc-input"
              required
              readOnly={!cls}
              value={prefix + digits}
              onChange={(e) => setDigits(e.target.value.slice(prefix.length).replace(/\D/g, "").slice(0, 4))}
              pattern="PCPA-[CA]-[0-9]{1,4}"
              title="Choose the membership class, then type the digits of your membership number"
              placeholder="Choose class, then number"
              inputMode="numeric"
              autoComplete="off"
            />
            {answered && (
              <small className={`pc-lookup ${member ? "ok" : "miss"}`} role="status">
                {member ? `Member found: ${member.company} · ${member.cls} · ${member.city}. Please check the details.` : "No member found with this number. Please check it."}
              </small>
            )}
          </div>

          {!updating && (
            <>
              <div className="pc-field">
                <label htmlFor="f-REN-company">
                  Company Name<span className="pc-req" aria-hidden> *</span>
                </label>
                <input id="f-REN-company" name="company" className="pc-input" required maxLength={200} autoComplete="off" />
              </div>
              <div className="pc-field">
                <label htmlFor="f-REN-person">
                  Authorized Person<span className="pc-req" aria-hidden> *</span>
                </label>
                <input id="f-REN-person" name="person" className="pc-input" required maxLength={200} autoComplete="off" />
              </div>
            </>
          )}
          <div className="pc-field">
            <label htmlFor="f-REN-email">
              Email<span className="pc-req" aria-hidden> *</span>
            </label>
            <input id="f-REN-email" type="email" name="email" className="pc-input" required maxLength={200} autoComplete="email" />
          </div>
          {!updating && (
            <>
              <div className="pc-field">
                <label htmlFor="f-REN-ceo_whatsapp">
                  CEO WhatsApp Number <span className="pc-mandatory">(Mandatory)</span>
                  <span className="pc-req" aria-hidden> *</span>
                </label>
                <input id="f-REN-ceo_whatsapp" type="tel" name="ceo_whatsapp" className="pc-input" required pattern="[0-9+\(\) \-]{10,20}" title="Numbers only, for example 0300-1234567" placeholder="e.g. 0300-1234567" autoComplete="off" />
              </div>
              <div className="pc-field">
                <label htmlFor="f-REN-ptcl">PTCL Number (optional)</label>
                <input id="f-REN-ptcl" type="tel" name="ptcl" className="pc-input" pattern="[0-9+\(\) \-]{7,20}" title="Numbers only, for example 061-6514174" placeholder="e.g. 061-6514174" autoComplete="off" />
              </div>
              <div className="pc-field pc-wide">
                <label htmlFor="f-REN-address">
                  Address <span className="pc-mandatory">(Mandatory)</span>
                  <span className="pc-req" aria-hidden> *</span>
                </label>
                <textarea id="f-REN-address" name="address" className="pc-textarea" rows={3} required maxLength={3000} placeholder="Plot / building, street, area, city" />
              </div>
              <div className="pc-field pc-wide">
                <PhotoField id="f-REN-photo" name="photo" label="CEO / Authorized Person Photo (optional)" help="If you want to update the picture of the CEO or authorized person, take a new one or upload it." />
              </div>
            </>
          )}

          {updating && (
            <div className="pc-wide um um-inline">
              <div className="divider" />
              <h2>Select the details you wish to update</h2>
              <p className="hint">Open a heading, then tick only the details you want to change. All update options are optional. A selected change requires both Existing and Change To, unless you select Not available.</p>
              {updateSections.map((s) => (
                <details key={s.heading} className="section">
                  <summary>{s.heading}</summary>
                  <div className="sectionbody">
                    {s.items.map((item) => (
                      <Row key={item.name} item={item} known={listed(member, item.name)} on={Boolean(ticked[item.name])} onTick={(on) => setTicked((t) => ({ ...t, [item.name]: on }))} />
                    ))}
                  </div>
                </details>
              ))}
              <div className="pc-field">
                <label htmlFor="um-other">If the above options are not available for your updation, please describe it below (optional)</label>
                <textarea id="um-other" name="new_other" className="pc-textarea" rows={4} maxLength={3000} />
              </div>
            </div>
          )}

          <div className="pc-wide um um-inline">
            <details className="section" open>
              <summary>
                Any Other Documents for Attachment <span className="optional">Optional</span>
              </summary>
              <div className="sectionbody">
                <p className="hint">If you wish to attach any supporting documents, please attach them here. The Secretariat will contact you if further documents are required.</p>
                <label className="field">
                  Attach Documents
                  <input
                    type="file"
                    multiple
                    accept={documentTypes}
                    onChange={(e) => {
                      const chosen = Array.from(e.target.files ?? []);
                      setDocuments((old) => [...old, ...chosen.filter((x) => !old.some((y) => y.name === x.name && y.size === x.size && y.lastModified === x.lastModified))]);
                      e.target.value = "";
                    }}
                  />
                </label>
                <p className="hint">You may select multiple PDF, Word or image files (up to 5 files with any pictures, 20 MB in total). Adding documents is optional.</p>
                <ul aria-live="polite">
                  {documents.map((file, index) => (
                    <li key={`${file.name}-${file.size}-${file.lastModified}`}>
                      {file.name}{" "}
                      <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setDocuments((old) => old.filter((_, i) => i !== index))}>
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          </div>

          <div className="pc-field pc-wide pc-field-check">
            <label className="pc-check" htmlFor="f-REN-declaration">
              <input type="checkbox" id="f-REN-declaration" name="declaration" required />
              <span>{declaration}</span>
            </label>
          </div>
        </div>
        {error && (
          <p className="pc-alert" role="alert">
            {error}
          </p>
        )}
        <div className="pc-actions">
          <button type="submit" className="pc-btn pc-btn-primary" disabled={busy}>
            {busy ? "Sending…" : updating ? "Update Request" : "Renewal Request"}
          </button>
        </div>
      </form>

      {step === "done" && done && request && (
        <section className="um" aria-live="polite">
          <div className="eyebrow">REQUEST CONFIRMATION</div>
          <h2>Your Request Number</h2>
          <p className="number">{done.ref}</p>
          <div className="notice">
            {done.sent ? (
              <p>{renewConfirmation}</p>
            ) : (
              <p>
                We could not send your request online just now.{" "}
                <a href={mailto(`${renewForm.mailSubject} - ${done.ref}`, request.summary.split("\n"), formRecipients.to, formRecipients.cc)}>Send it to the Secretariat by email</a> and attach your files.
              </p>
            )}
          </div>
          {done.qr && (
            <figure className="qr">
              {/* a data URL made by the server, nothing for next/image to optimise */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={done.qr} alt="QR code to download your request" width={200} height={200} />
              <figcaption className="hint">Scan with your phone to download your request.</figcaption>
            </figure>
          )}
          <div className="actions">
            {done.pdf || done.link ? (
              <button type="button" className="primary" onClick={() => (done.pdf ? savePdf(done.pdf, done.ref) : window.location.assign(done.link!))}>
                Download your request (PDF)
              </button>
            ) : (
              <button type="button" className="primary" onClick={() => saveText("PCPA_Request_Receipt.txt", `Request Number: ${done.ref}\n\n${request.summary}`)}>
                Download Request Receipt
              </button>
            )}
            <button type="button" onClick={startAgain}>
              Back to Request
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
