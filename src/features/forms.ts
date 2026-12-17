import { complaintCategories, secretariatServices } from "@/content/membership";
import type { FieldDef, FormConfig } from "./RequestForm";

/* Every form asks for the same contact details, and all of them are required. */
const person: FieldDef = { name: "person", label: "Authorized Person", required: true };
const email: FieldDef = { name: "email", label: "Email", type: "email", required: true };
const mobile: FieldDef = { name: "mobile", label: "Mobile", type: "tel", required: true, placeholder: "e.g. 0300-1234567", pattern: "[0-9+\\(\\) \\-]{10,20}" };
const ptcl: FieldDef = { name: "ptcl", label: "PTCL Number (optional)", type: "tel", placeholder: "e.g. 061-6514174", pattern: "[0-9+\\(\\) \\-]{7,20}" };
const address: FieldDef = { name: "address", label: "Address", placeholder: "Plot / building, street, area, city", required: true, wide: true };
/* Asked on the membership application and the renewal. */
const ceoWhatsapp: FieldDef = { ...mobile, name: "ceo_whatsapp", label: "CEO WhatsApp Number", mark: true };

/* The PTCL number is optional on every form. */
const contact: FieldDef[] = [email, mobile, ptcl, address];

/** Complaints and suggestions: only the name and the WhatsApp number are required. */
const whatsapp: FieldDef = { ...mobile, label: "WhatsApp Number" };
const optionalEmail: FieldDef = { ...email, label: "Email (Optional)", required: false };
const membership: FieldDef = { name: "membership", label: "PCPA Membership Number", placeholder: "e.g. PCPA-C-001", help: "Members: type your number to fill in your details." };
const attachments: FieldDef = { name: "attachment", label: "Attachments (optional)", type: "file", upload: true, wide: true, help: "Up to 5 files: PDF, Word or pictures (JPG, PNG), 20 MB in total. Only the PCPA Secretariat can open them." };

export const complaintForm: FormConfig = {
  heading: "Submit a Complaint",
  intro: "Describe the issue clearly. You get a reference number to track it.",
  confidentialNote: "Only the PCPA Secretariat can open the documents you attach. Do not post private documents publicly.",
  prefix: "CMP",
  kind: "Complaint",
  submitLabel: "Submit Complaint",
  mailSubject: "Complaint",
  // a member may type their number to have the directory fill in their details; anyone else leaves it empty
  lookup: "directory",
  lookupField: "membership",
  // only the name and the WhatsApp number are required (checked in the browser and again on the server)
  fields: [
    // the membership number is asked only of members: it appears when the answer is "Yes"
    { name: "is_member", label: "Are you a PCPA member?", type: "choice", options: ["Yes", "No"] },
    { ...membership, showIf: { field: "is_member", value: "Yes" } },
    { name: "company", label: "Company Name (Optional)" },
    { ...person, label: "Name of Person" },
    whatsapp,
    optionalEmail,
    { name: "category", label: "Category (Optional)", type: "select", options: complaintCategories },
    { ...address, label: "Address (Optional)", required: false }, // no PTCL number here
    { name: "subject", label: "Subject (Optional)", wide: true },
    { name: "description", label: "Description (Optional)", type: "textarea" },
    attachments,
  ],
};

export const suggestionForm: FormConfig = {
  ...complaintForm,
  heading: "Submit a Suggestion",
  intro: "Share an idea to improve PCPA services, procedures or this website. You get a reference number to track it, separate from complaints.",
  prefix: "SUG",
  kind: "Suggestion",
  submitLabel: "Submit Suggestion",
  mailSubject: "Suggestion",
  confidentialNote: undefined,
  // no "Are you a member?" question here: the membership number is simply optional
  fields: complaintForm.fields
    .filter((f) => f.name !== "is_member")
    .map((f) => (f.name === "category" ? { ...f, options: ["Membership", "Services", "Meetings & Elections", "Website", "Other"] } : f.name === "membership" ? { ...f, label: "PCPA Membership Number (Optional)", showIf: undefined } : f)),
};

export const applyForm: FormConfig = {
  heading: "Membership Application",
  intro: "Complete the details below to start your application. Final documents and fee evidence are submitted as listed in the Membership Procedure.",
  prefix: "MEM",
  kind: "Membership application",
  submitLabel: "Submit Pre Membership Form",
  mailSubject: "Membership application",
  // no directory lookup: an applicant is a new company
  fields: [
    { name: "company", label: "Company Name", required: true, wide: true },
    { name: "membership_class", label: "Membership Class", type: "select", options: ["Corporate", "Associate"], required: true },
    { name: "activity", label: "Business Activity", type: "select", options: ["Manufacturer / Formulator", "Importer", "Distributor", "Service provider", "Other"], required: true },
    person,
    { name: "designation", label: "Designation", required: true },
    email,
    ceoWhatsapp,
    ptcl,
    { name: "city", label: "City", required: true },
    { ...address, label: "Registered Address", mark: true, type: "textarea", rows: 3 },
    { name: "photo", label: "CEO Photo (optional)", type: "file", upload: true, single: true, camera: true, wide: true, accept: ".jpg,.jpeg,.png" },
    { ...attachments, label: "Any Other Document (optional)", help: "Up to 4 files: PDF, Word or pictures (JPG, PNG). Only the PCPA Secretariat can open them." },
    { name: "declaration", label: "I confirm the information is correct and I will submit the required documents.", type: "checkbox", required: true, wide: true },
  ],
};

/** Shown after a membership application is sent: on the screen, in the PDF and in the applicant's email. */
export const applyConfirmation =
  "Your application has been received by the PCPA Secretariat. Your relevant coordinator will contact you about your membership, and the Secretariat will also be in touch shortly.";

export const renewChoice = "Renew Membership";
/** Shown after a renewal or update is sent, and in the member's email. */
export const renewConfirmation = "Your request has been forwarded to the Secretariat. They will contact you shortly if any additional information or documents are required.";
export const updateChoice = "Update Membership Details";

/* Renew / Update, as in the form supplied to the Secretariat: an update is a checklist under four headings. */
export type UpdateItem = { name: string; label: string; kind?: "text" | "tel" | "email" | "textarea" | "select" | "logo" | "photo"; options?: string[]; who?: string; fileName?: string };

export const updateSections: { heading: string; items: UpdateItem[] }[] = [
  { heading: "Membership Status", items: [{ name: "up_status", label: "Membership Status", kind: "select", options: ["Corporate", "Associate"] }] },
  {
    heading: "Company Details",
    items: [
      { name: "up_company", label: "Company Name" },
      { name: "up_ptcl", label: "Company PTCL Number", kind: "tel" },
      { name: "up_address", label: "Company Address", kind: "textarea" },
      { name: "up_company_status", label: "Company Status", kind: "select", options: ["Private Limited Company — registered with SECP", "Partnership — Partnership Deed", "Sole Proprietorship"] },
      { name: "up_company_email", label: "Company Email Address", kind: "email" },
      { name: "up_logo", label: "Company Logo", kind: "logo", fileName: "Company-logo" },
    ],
  },
  {
    heading: "CEO Details",
    items: [
      { name: "up_ceo_name", label: "CEO Name" },
      { name: "up_ceo_whatsapp", label: "CEO WhatsApp Number", kind: "tel" },
      { name: "up_ceo_email", label: "CEO Email Address", kind: "email" },
      { name: "up_ceo_picture", label: "CEO Picture", kind: "photo", who: "CEO", fileName: "CEO-photo" },
    ],
  },
  {
    heading: "Authorized Representative Details",
    items: [
      { name: "up_rep_name", label: "Authorized Representative Name" },
      { name: "up_rep_whatsapp", label: "Authorized Representative WhatsApp Number", kind: "tel" },
      { name: "up_rep_picture", label: "Authorized Representative Picture", kind: "photo", who: "authorized representative", fileName: "Authorized-person-photo" },
    ],
  },
];

const updatingOnly = { field: "request_type", value: updateChoice };
const renewing = { field: "request_type", value: renewChoice };

export const renewForm: FormConfig = {
  heading: "Renew / Update Membership",
  prefix: "REN",
  kind: "Membership renewal",
  submitLabel: "Submit Request",
  mailSubject: "Membership renewal",
  // the server checks a request against this list, and the emails and records take their labels from it
  fields: [
    { name: "request_type", label: "Request", type: "choice", options: [renewChoice, updateChoice], required: true },
    { name: "membership_class", label: "Membership Class", type: "select", options: ["Corporate", "Associate"], required: true },
    { name: "membership", label: "PCPA Membership Number", required: true },
    // renewing: the member's details are confirmed on the form (the member list fills them in); updating asks for the email only
    { name: "company", label: "Company Name", required: true, showIf: renewing },
    { ...person, showIf: renewing },
    { ...email, label: "Email Address" },
    { ...ceoWhatsapp, showIf: renewing },
    { ...ptcl, showIf: renewing },
    { ...address, mark: true, type: "textarea", rows: 3, showIf: renewing },
    { name: "photo", label: "CEO / Authorized Person Photo (optional)", type: "file", upload: true, single: true, showIf: renewing },
    ...updateSections.flatMap((s) =>
      s.items.map((i): FieldDef => (i.kind === "logo" || i.kind === "photo" ? { name: i.name, label: i.label, type: "file", upload: true, single: true, showIf: updatingOnly } : { name: i.name, label: i.label, type: "update", showIf: updatingOnly })),
    ),
    { name: "new_other", label: "Other Details", type: "textarea", showIf: updatingOnly },
    { ...attachments, label: "Supporting Documents" },
    { name: "declaration", label: "I confirm the information is correct and any fee due will be paid as per the approved schedule.", type: "checkbox", required: true },
  ],
};

export const requestForm = (preset?: string): FormConfig => ({
  heading: "Submit a request to the Secretariat",
  intro: "Every submission generates a reference number and acknowledgement.",
  prefix: "REQ",
  kind: "Secretariat request",
  submitLabel: "Submit Request",
  mailSubject: "Secretariat request",
  lookup: "directory",
  fields: [
    { name: "service", label: "Service", type: "select", options: [...secretariatServices.map((s) => s.title), "Others"], required: true },
    { name: "company", label: "Company Name", required: true },
    { ...person, label: "Name" },
    email,
    mobile,
    { name: "membership", label: "PCPA Membership Number (Optional)", placeholder: "e.g. PCPA-C-001" },
    address, // no PTCL number on the Secretariat request
    { name: "subject", label: "Subject", required: true, wide: true },
    { name: "description", label: "Details", type: "textarea", required: true },
  ],
});

export const contactForm: FormConfig = {
  heading: "Send us a message",
  prefix: "MSG",
  kind: "Message",
  submitLabel: "Send message",
  mailSubject: "Message from the PCPA website",
  lookup: "directory",
  fields: [
    { name: "company", label: "Company Name (if you are a member)" },
    { ...person, label: "Authorized Person / Name" },
    ...contact,
    { name: "subject", label: "Subject", wide: true },
    { name: "description", label: "Your message", type: "textarea", required: true },
  ],
};

export const careerForm: FormConfig = {
  heading: "Send us your CV",
  intro: "Tell us the position you are interested in and attach your CV. It goes to PCPA's HR and the Secretary General.",
  prefix: "CAR",
  kind: "Career application",
  submitLabel: "Submit CV",
  mailSubject: "Career application",
  fields: [
    { name: "person", label: "Full Name", required: true },
    { name: "subject", label: "Position / Job Title", required: true, placeholder: "e.g. Accounts Officer" },
    email,
    mobile,
    { name: "cv", label: "Your CV", type: "file", upload: true, single: true, required: true, wide: true, accept: ".pdf,.docx", help: "One file, PDF or Word, up to 20 MB. Drag it here or choose it. Only the PCPA Secretariat can open it." },
    { name: "description", label: "Short introduction (optional)", type: "textarea", rows: 4 },
    { name: "declaration", label: "I confirm that the information in my CV is correct.", type: "checkbox", required: true, wide: true },
  ],
};
