export const site = {
  name: "PCPA",
  fullName: "Pakistan Crop Protection Association",
  tagline: "Uniting the Industry. Empowering Agriculture. Shaping the Future.",
  description: "Pakistan Crop Protection Association",
  copyright: "© 2026 PCPA – Pakistan Crop Protection Association. All rights reserved.",
  email: "secretarygeneral@pcpa.pk",
  phone: "061-6514174",
  mobile: "0347-1415161",
  socials: ["Facebook", "Twitter", "Instagram", "Youtube", "Email"],
};

/** Social profiles shown as icons in the footer. DUMMY links for now (they open the network's home page): replace each href with PCPA's real page address. A profile with an empty href is hidden. */
const socialProfiles: { name: string; icon: "facebook" | "instagram"; href: string }[] = [
  { name: "Facebook", icon: "facebook", href: "https://www.facebook.com/" },
  { name: "Instagram", icon: "instagram", href: "https://www.instagram.com/" },
];
export const socialLinks = socialProfiles.filter((s) => s.href);

/** Official PCPA mailboxes (as created by the Secretariat), in order of seniority. Passwords are never stored in the site. */
export const officialEmails = [
  { role: "Chairman", name: "Muhammad Mushtaq Ahmad", email: "chairman@pcpa.pk" },
  { role: "Vice Chairman", name: "Mian Iftikhar Ahmed", email: "vicechairman@pcpa.pk" },
  { role: "HR & IT Committee", name: "HR & IT Committee", email: "hr@pcpa.pk" },
  { role: "Secretary General", name: "Muhammad Ali Raza", email: "secretarygeneral@pcpa.pk" },
  { role: "Finance Secretary", name: "Muhammad Farooq", email: "finance@pcpa.pk" },
  { role: "Legal Secretary", name: "Asfand Riaz Goraya", email: "legal@pcpa.pk" },
];

export const offices = {
  multan: {
    name: "Multan Head Office",
    area: "Industrial Estate, Multan",
    address: "PCPA Secretariat, Plot 7 & 8 Commercial Area Phase-I, Industrial Estate, Multan",
    phone: "061-6514174",
    mobile: "0347-1415161",
    email: "secretarygeneral@pcpa.pk",
    /** GPS position of the pin on the Contact page map. APPROXIMATE: replace with the exact pin (Google Maps: long-press the office entrance, copy the coordinates). */
    geo: { lat: 30.128036, lon: 71.386444 },
    contacts: [
      { name: "Muhammad Ali Raza", role: "Secretary General", phone: "0347-1415161", photo: "/images/members/white-ali-raza.jpg" },
      { name: "Zulqarnain Pervaiz", role: "Legal Advisor", phone: "0344-7062952", photo: "/images/members/zulqarnain-pervaiz.jpg" },
      { name: "Mubashir Ali", role: "Office Secretary, Multan", phone: "0310-8571208" },
    ],
  },
  lahore: {
    name: "Lahore Office",
    area: "Etihad Town, Lahore",
    address: "Plot No. 34, 4th Floor, Block E, Commercial Building, Etihad Town, Main Rawind Road, Lahore",
    phone: "0306-0525229",
    email: "secretarygeneral@pcpa.pk",
    /** APPROXIMATE (Raiwind Road, Lahore area): confirm the exact position of the Etihad Town office and correct if needed. */
    geo: { lat: 31.393806, lon: 74.230122 },
    contacts: [
      { name: "Muhammad Sarwar Rahi", role: "Executive Director", phone: "0333-5889911", photo: "/images/members/white-sarwar-rahi.jpg" },
      { name: "Rana Mughees Iqbal", role: "Office Secretary, Lahore", phone: "0306-0525229" },
    ],
  },
};

export const slides = [
  "07.jpg", "06.jpg", "08.jpg", "09.jpg", "11.jpg", "14.jpg", "15.jpg", "16.jpg", "10.jpg", "12.jpg", "13.jpg", "17.jpg",
].map((f) => `/images/slider/slide-${f}`);

/** Main navigation (same sitemap for every PCPA site). */
export type NavItem = { label: string; href: string; children?: { label: string; href: string; desc?: string }[] };

export const nav: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "About PCPA",
    href: "/about",
    children: [
      { label: "Overview", href: "/about" },
      { label: "History", href: "/about/history" },
      { label: "Vision", href: "/about/vision" },
      { label: "Mission", href: "/about/mission" },
      { label: "Objectives", href: "/about/objectives" },
      { label: "Governance", href: "/about/governance" },
      { label: "Affiliations", href: "/about/affiliations" },
    ],
  },
  {
    label: "Leadership",
    href: "/leadership/cabinet",
    children: [
      { label: "Cabinet", href: "/leadership/cabinet" },
      { label: "Executive Committee", href: "/leadership/executive-committee" },
      { label: "Core Committees", href: "/leadership/core-committees" },
      { label: "Specialized Committees", href: "/leadership/specialized-committees" },
      { label: "PCPA Coordinators", href: "/leadership/coordinators" },
      { label: "Former Chairmen", href: "/leadership/former-chairmen" },
      { label: "Founding Members", href: "/leadership/founding-members" },
      { label: "Organizational Structure", href: "/leadership/organizational-hierarchy" },
      { label: "Secretariat", href: "/leadership/secretariat" },
    ],
  },
  {
    label: "Membership",
    href: "/membership",
    children: [
      { label: "Overview", href: "/membership" },
      { label: "Membership Procedure", href: "/membership/procedure" },
      { label: "Apply for Membership", href: "/membership/apply" },
      { label: "Renew / Update Membership", href: "/membership/renew" },
      { label: "Membership Fees", href: "/membership/fees" },
      { label: "Forms & Documents", href: "/membership/forms" },
      { label: "Member Directory", href: "/membership/directory" },
    ],
  },
  {
    label: "Meetings",
    href: "/meetings",
    children: [
      { label: "Meetings", href: "/meetings" },
      { label: "Elections", href: "/elections" },
      { label: "Photo Gallery", href: "/gallery" },
    ],
  },
  { label: "Downloads", href: "/downloads" },
  { label: "News", href: "/news" },
  { label: "Careers", href: "/careers" },
  { label: "Contact", href: "/contact" },
];

/** Section sidebars used on inner pages. */
export const sections: Record<string, { title: string; items: { label: string; href: string }[] }> = {
  about: { title: "About PCPA", items: nav[1].children! },
  leadership: { title: "Leadership", items: nav[2].children! },
  membership: { title: "Membership", items: nav[3].children! },
  meetings: {
    title: "Meetings & Elections",
    items: [
      { label: "Meetings", href: "/meetings" },
      { label: "Elections", href: "/elections" },
      { label: "Photo Gallery", href: "/gallery" },
    ],
  },
  complaints: {
    title: "Complaints & Suggestions",
    items: [
      { label: "Complaint / Suggestion", href: "/complaints" },
      { label: "Track", href: "/complaints/track" },
      { label: "Guidelines", href: "/complaints/guidelines" },
    ],
  },
};
