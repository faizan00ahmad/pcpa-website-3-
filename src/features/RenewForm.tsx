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
  const [mode, setMode] = useState(updateChoice);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [documents, setDocuments] = useState<File[]>([]);
  const [step, setStep] = useState<"form" | "review" | "done">("form");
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

  function show(next: "form" | "review" | "done") {
    setError("");
    setStep(next);
    top.current?.scrollIntoView({ block: "start" });
  }

  /** Checks the form and puts together what will be shown for review and then sent. */
  function review(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (name: string) => String(f.get(name) ?? "").trim();
    const selected = updating ? updateSections.flatMap((s) => s.items.filter((i) => ticked[i.name]).map((item) => ({ heading: s.heading, item }))) : [];
    const other = updating ? text("new_other") : "";
    if (updating && !selected.length && !other && !documents.length) return setError("Select a detail to update, or describe the change in Other Details.");

    const values: Record<string, string> = { request_type: mode, membership_class: cls, membership: prefix + String(Number(digits)).padStart(3, "0"), new_other: other, declaration: "on" };
    const uploads = new FormData();
    const names: string[] = [];
    const lines = ["PCPA – Pakistan Crop Protection Association", updating ? "Membership Update Request" : "Membership Renewal Request", `Membership Class: ${cls}`, `Membership Number: ${values.membership}`, ""];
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
    setRequest({ values, uploads, names, summary: lines.join("\n") });
    show("review");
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

  async function send() {
    if (!request) return;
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
    <div className="um" ref={top} style={{ scrollMarginTop: 170 }}>
      <form key={round} hidden={step !== "form"} onSubmit={review} onInvalidCapture={(e) => (e.target as Element).closest("details")?.setAttribute("open", "")} aria-label={renewForm.heading}>
        <div className="modes">
          {[renewChoice, updateChoice].map((choice) => (
            <label key={choice} className="mode">
              <input type="radio" name="request_type" value={choice} checked={mode === choice} onChange={() => (setMode(choice), setError(""))} />
              {choice}
            </label>
          ))}
        </div>
        <label className="field">
          Membership Class
          <select name="membership_class" required value={cls} onChange={(e) => setCls(e.target.value)}>
            <option value="">Select Corporate or Associate…</option>
            <option>Corporate</option>
            <option>Associate</option>
          </select>
        </label>
        <div className="gap" />
        <label className="field">
          PCPA Membership Number
          <input
            name="membership"
            required
            readOnly={!cls}
            value={prefix + digits}
            onChange={(e) => setDigits(e.target.value.slice(prefix.length).replace(/\D/g, "").slice(0, 4))}
            pattern="PCPA-[CA]-[0-9]{1,4}"
            title="Choose the membership class, then type the digits of your membership number"
            placeholder="Choose the membership class first"
            inputMode="numeric"
            autoComplete="off"
          />
        </label>
        {answered && (
          <div className={member ? "found" : "error"} role="status">
            {member ? `Member found: ${member.company} · ${member.cls} · ${member.city}. Please check the details.` : "No member found with this number. Please check it."}
          </div>
        )}
        <div className="hint">Your membership number remains unchanged.</div>
        <div className="divider" />

        {updating ? (
          <section>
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
            <div className="divider" />
            <label className="field" htmlFor="um-other">
              Other Details <span className="optional">Optional</span>
            </label>
            <p className="hint">If the detail you wish to update is not listed above, please describe the existing information and the change you require below.</p>
            <textarea id="um-other" name="new_other" maxLength={3000} placeholder="Mention any other details you wish to update here…" />
          </section>
        ) : (
          <section>
            <h2>Renew Membership</h2>
            <p>Enter your existing membership number above to prepare your renewal request.</p>
            <p className="hint">If your records need updating, select Update Membership Details.</p>
          </section>
        )}

        <details className="section">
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
        <div className="divider" />
        <label>
          <input type="checkbox" name="declaration" required />
          {declaration}
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          <span className="hint">Review your request before downloading.</span>
          <button className="primary" type="submit">
            {updating ? "Review Update Request" : "Review Renewal Request"}
          </button>
        </div>
      </form>

      {step === "review" && request && (
        <section>
          <h2>Review your request</h2>
          <p>Check the information below before downloading.</p>
          <div className="review">{request.summary}</div>
          {request.names.length > 0 && <p className="hint">Attachments that will be sent: {request.names.join(", ")}</p>}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <button type="button" onClick={() => show("form")} disabled={busy}>
              Edit Details
            </button>
            <button type="button" onClick={() => saveText("PCPA_Membership_Request.txt", request.summary)}>
              Download Request
            </button>
            <button type="button" className="primary" onClick={send} disabled={busy}>
              {busy ? "Sending…" : "Submit Request"}
            </button>
          </div>
        </section>
      )}

      {step === "done" && done && request && (
        <section aria-live="polite">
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
