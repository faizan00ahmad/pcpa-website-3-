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

export const renewChoice = "Renew membership";
export const updateChoice = "Update company details";

/** One thing that can be changed: shown only for an update; ticking it opens the box for the new value. */
const change = (name: string, what: string, inputType: "text" | "email" | "tel" | "textarea" = "text"): FieldDef => ({ name, label: `New ${what}`, type: "change", inputType, ask: `Change the ${what}?` });

export const renewForm: FormConfig = {
  heading: "Renew / Update Membership",
  intro: "Say whether you are renewing or updating, choose your membership class, then type your PCPA Membership Number (the one in the member list). Authorized person and email are filled in from the member directory.",
  prefix: "REN",
  kind: "Membership renewal",
  submitLabel: "Submit Request",
  mailSubject: "Membership renewal",
  lookup: "directory",
  lookupField: "membership",
  fields: [
    { name: "request_type", label: "What would you like to do? (Renew / Update)", type: "choice", options: [renewChoice, updateChoice], required: true, wide: true },
    { name: "membership_class", label: "Membership Class", type: "select", options: ["Corporate", "Associate"], required: true },
    { name: "membership", label: "PCPA Membership Number", placeholder: "Choose class, then number", required: true },
    { name: "company", label: "Company Name", required: true },
    person,
    email,
    ceoWhatsapp,
    ptcl,
    { ...address, mark: true, type: "textarea", rows: 3 },
    change("new_company", "company name"),
    change("new_person", "authorized person"),
    change("new_email", "email", "email"),
    change("new_ceo_whatsapp", "CEO WhatsApp number", "tel"),
    change("new_ptcl", "PTCL number", "tel"),
    change("new_address", "address", "textarea"),
    // renewing: three optional attachments
    { name: "photo", label: "CEO / Authorized Person Photo (optional)", type: "file", upload: true, single: true, camera: true, wide: true, accept: ".jpg,.jpeg,.png", help: "If you want to update the picture of the CEO or authorized person, take a new one or upload it.", showIf: { field: "request_type", value: renewChoice } },
    { name: "logo", label: "Company Logo (optional)", type: "file", upload: true, single: true, wide: true, accept: ".jpg,.jpeg,.png,.pdf", rename: "Company-logo", help: "If you want to update the logo, please upload it here.", showIf: { field: "request_type", value: renewChoice } },
    { ...attachments, label: "Attach Documents (optional)", help: "If you want to attach any document, please upload it here.", showIf: { field: "request_type", value: renewChoice } },
    // updating: a checklist; ticking a line opens what it needs
    { name: "photo_update", label: "CEO / Authorized Person Photo", type: "file", upload: true, single: true, camera: true, wide: true, accept: ".jpg,.jpeg,.png", tick: "Change the picture of the CEO / authorized person?", help: "Take a new picture or upload it.", showIf: { field: "request_type", value: updateChoice } },
    { name: "logo_update", label: "New Company Logo", type: "file", upload: true, single: true, wide: true, accept: ".jpg,.jpeg,.png,.pdf", rename: "Company-logo", tick: "Change the company logo?", help: "Attach your company logo: JPG, PNG or PDF.", showIf: { field: "request_type", value: updateChoice } },
    { name: "new_other", label: "If the above options are not available for your updation, please describe it below (optional)", type: "textarea", rows: 4, wide: true, showIf: { field: "request_type", value: updateChoice } },
    { name: "declaration", label: "I confirm the information is correct and any fee due will be paid as per the approved schedule.", type: "checkbox", required: true, wide: true },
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
