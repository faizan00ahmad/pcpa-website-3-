/* Membership content. Process steps and fee table are taken from the PCPA website redesign proposal. */

/** The membership procedure, as in the PCPA procedure document (DL-050). */
export const procedureSteps = [
  { title: "Contact the PCPA Secretariat", note: "The Secretariat in Multan records the enquiry, issues a Pre-Membership Reference Number and informs the Regional Coordinator." },
  { title: "Regional Coordinator verifies the business", note: "Business and premises are verified and the verification form signed. Without a physical visit, three-member verification is required." },
  { title: "Chief Coordinator reviews and recommends", note: "Checks the Regional Coordinator’s report, records any remarks and signs the same sheet." },
  { title: "Submit the membership application", note: "Application, Member Undertaking and documents go through the Regional Coordinator. A Membership Application Reference Number is issued." },
  { title: "Document checks", note: "The Coordinators check the application against their verification record; the Secretary General checks the attached documents." },
  { title: "Membership fee and Finance verification", note: "The fee is requested at this stage. The Finance Secretary confirms that the payment has cleared." },
  { title: "HR Committee review and decision", note: "The HR Committee approves, defers for further documents or rejects the application." },
  { title: "Membership certificate", note: "After approval the Secretariat assigns the membership number and issues the certificate. Refunds on rejection or closure follow PCPA procedure." },
];

export const fees = {
  rows: [
    { category: "Corporate Member", fresh: "250,000", renewal: "200,000" },
    { category: "Associate Member", fresh: "90,000", renewal: "60,000" },
  ],
  notes: [
    "Fees are subject to change as per the approved PCPA Executive Committee decision.",
    "No fee is payable at the enquiry stage. Pay only when asked, after the application and documents have been checked.",
    "Please attach valid payment evidence for Finance verification.",
  ],
};

export const statuses = [
  "Received",
  "Under Scrutiny",
  "Fee Requested",
  "Finance Verified",
  "Scheduled for HR Review",
  "Approved",
  "Deferred",
  "Closed",
] as const;

export const services = [
  { title: "Apply for Membership", text: "Start or continue an application.", href: "/membership/apply", icon: "form" },
  { title: "Renew / Update Membership", text: "Update records and renew.", href: "/membership/renew", icon: "renew" },
  { title: "Membership Procedure", text: "Understand the steps to membership.", href: "/membership/procedure", icon: "steps" },
  { title: "Membership Fees", text: "View the current approved schedule.", href: "/membership/fees", icon: "rs" },
  { title: "Application Forms", text: "Download printable forms.", href: "/membership/forms", icon: "file" },
  { title: "Member Directory", text: "Search verified members.", href: "/membership/directory", icon: "users" },
];

export const complaintStatuses = ["Received", "Under Review", "Information Required", "Referred", "Resolved", "Closed"] as const;

export const complaintCategories = [
  "Membership",
  "Fees & Payments",
  "Meetings",
  "Elections",
  "Services of the Secretariat",
  "Industry / Regulatory matter",
  "Website / Documents",
  "Other",
];

export const secretariatServices = [
  { title: "Membership Administration", key: "membership" },
  { title: "Meeting Coordination", key: "meeting" },
  { title: "Complaints & Suggestions", key: "complaint" },
  { title: "Document Requests", key: "document" },
  { title: "Member Services", key: "member" },
  { title: "General Correspondence", key: "general" },
];
