/** The Organizational Hierarchy chart, in the order and wording of the chart supplied by PCPA. */
export type HierarchyPost = { role: string; name: string; photo: string; note?: string };

const m = (file: string) => `/images/members/${file}.jpg`;
const convener = "Convener";

export const hierarchy = {
  patron: { role: "Patron", name: "Haji Atta-ur-Rehman", photo: "/images/chairmen/haji-atta-ur-rehman-2009.jpg" },
  /** One below the other. */
  chain: [
    { role: "Chairman", name: "Muhammad Mushtaq Ahmad", photo: m("white-mushtaq-ahmed") },
    { role: "Senior Vice Chairman", name: "Muhammad Altaf Shahid", photo: m("white-altaf-shahid") },
    { role: "Vice Chairman", name: "Mian Iftikhar Ahmed", photo: m("white-iftikhar-ahmad-2026c") },
    { role: "HR & IT Committee", name: "Choudhry Usman Rafique", photo: m("usman-rafique"), note: convener },
  ],
  core: [
    { role: "Finance Committee", name: "Muhammad Farooq", photo: m("white-farooq-hasnain"), note: convener },
    { role: "Legal Committee", name: "Asfand Riaz Goraya", photo: m("white-asfand-goraya"), note: convener },
  ],
  specialized: [
    { role: "Fertilizer", name: "Farhan Aziz", photo: m("farhan-aziz"), note: convener },
    { role: "Technical & Strategic Planning", name: "Shamsher Hussain", photo: m("shamsher-hussain"), note: convener },
    { role: "Fund Raising", name: "Muhammad Azam Cheema", photo: m("azam-cheema"), note: convener },
  ],
  /** Below Technical & Strategic Planning. */
  technical: [
    { role: "E-Biz & AI in Agriculture", name: "Muhammad Umar Waheed", photo: m("umar-waheed"), note: convener },
    { role: "High Value Addition", name: "Shahid Salim Qureshi", photo: m("white-shahid-salim-qureshi"), note: convener },
  ],
  secretariat: [
    { role: "Secretary General", name: "Muhammad Ali Raza", photo: m("white-ali-raza") },
    { role: "Executive Director", name: "Muhammad Sarwar Rahi", photo: m("white-sarwar-rahi") },
    { role: "Legal Advisor", name: "Zulqarnain Pervaiz", photo: m("zulqarnain-pervaiz") },
  ],
  duties: ["Administration", "Member Services", "Coordination", "Implementation"],
};
