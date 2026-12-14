/*
 * Member directory: company name, class, city, authorized person and email (no street addresses, phone or ID numbers).
 * Sources: "Corporate Members PCPA for the Year 2025-26" (77 companies, below) and
 * "Associate PCPA Members for 2025-26" (379 companies, directory-associate.ts), as published by the Secretariat.
 */
import { associate } from "./directory-associate";
import { associatePersons, corporatePersons } from "./directory-persons";
import { associateEmails, corporateEmails } from "./directory-emails";

export type DirectoryEntry = { company: string; cls: "Corporate" | "Associate"; city: string; no: string; person?: string; email?: string; photo?: string; logo?: string; mobile?: string; ptcl?: string; address?: string };

const corporate: [string, string][] = [
  ["Jullundur (Pvt) Ltd", "Arifwala"],
  ["Agrolix Chemicals Industry (Pvt) Ltd", "Bahawalpur"],
  ["Greengro Pvt Ltd.", "Bahawalpur"],
  ["Abdullah Haseeb Agro Chemicals", "D.G. Khan"],
  ["Agri Force Chemicals", "D.G. Khan"],
  ["S. Essa Farm Chemicals", "Karachi"],
  ["Ali Akbar Enterprises (Pvt.) Ltd.", "Lahore"],
  ["Ali Akbar Seeds (Pvt) Ltd", "Lahore"],
  ["Dada Jee Corporation (Pvt.) Ltd.", "Lahore"],
  ["Pak China Chemicals (Pvt.) Ltd.", "Lahore"],
  ["Pak China Manufacturing (Pvt) Ltd", "Lahore"],
  ["Orange Protection (Pvt.) Ltd.", "Lahore"],
  ["Hextar Chemicals Enterprises", "Lahore"],
  ["Sayban International", "Lahore"],
  ["Tara Crop Sciences (Pvt) Ltd", "Lahore"],
  ["Imperial Crop Sciences (Pvt) Ltd", "Lahore"],
  ["Weal AG Corporation", "Lahore"],
  ["Welcon Chemicals (Pvt) Ltd.", "Lahore"],
  ["Agri Village Intl. (Pvt) Ltd.", "Multan"],
  ["Hexon Chemicals (Pvt.) Ltd.", "Multan"],
  ["Kanzo Ag", "Multan"],
  ["Combagro (Pvt) Ltd", "Multan"],
  ["AG Pharma", "Lahore"],
  ["Patron Chemicals", "Multan"],
  ["Suncrop Pesticides", "Multan"],
  ["Sungro Pvt Ltd", "Multan"],
  ["Suncrop Private Limited", "Multan"],
  ["Warble (Pvt) Ltd.", "Multan"],
  ["Advance Agro Tech", "Multan"],
  ["Plant 4 Life (Pvt) Ltd", "Multan"],
  ["Solex Chemicals (Pvt.) Ltd.", "Multan"],
  ["Sona Agro Chemicals", "Rahim Yar Khan"],
  ["Nafees (Pvt.) Ltd.", "Vehari"],
  ["Pak Pansy (Pvt.) Ltd.", "Multan"],
  ["M I Corporation", "Multan"],
  ["Total Care Pesticides", "Multan"],
  ["Leader AG", "Multan"],
  ["Agrow Mark", "Multan"],
  ["Agrinar Pakistan", "Multan"],
  ["Annex Crop Sciences", "Multan"],
  ["Global Crop Sciences", "Multan"],
  ["Exin Chemicals", "Multan"],
  ["Agrow Limited", "Lahore"],
  ["Glee International", "Bahawalpur"],
  ["Al-Noor Agro Chemicals", "Bahawalpur"],
  ["Auriga Chemical Enterprises", "Lahore"],
  ["Agrium Enterprises", "Multan"],
  ["Agrimore (Pvt.) Ltd.", "Lahore"],
  ["Chand Agro Chemicals", "Bahawalpur"],
  ["Comega Life Sciences (Pvt) Ltd", "Lahore"],
  ["Gharbeen (Pvt) Ltd", "Multan"],
  ["Topsun Chemicals Enterprises", "D.G. Khan"],
  ["Agro Zat International", "Gujranwala"],
  ["Fresh Fields", "Karachi"],
  ["Rise AG Pakistan (Pvt) Ltd", "Multan"],
  ["Guard Agricultural Research & Services (Pvt) Ltd", "Lahore"],
  ["Four Brothers Agri Services Pakistan", "Lahore"],
  ["Commander Agro (Pvt.) Ltd.", "Multan"],
  ["Star Agro Sciences (Pvt.) Ltd.", "Lahore"],
  ["Quimica Chemicals (Pvt) Ltd", "Multan"],
  ["Star Industries (Pvt) Ltd", "Lahore"],
  ["Agricore (Pvt) Ltd", "Bahawalpur"],
  ["Chiniot Chemicals Private Limited", "Islamabad"],
  ["Cropli", "Multan"],
  ["Nufarm Enterprises", "Bahawalpur"],
  ["Agri Farm Services", "Multan"],
  ["Agricom International", "Lahore"],
  ["Bravo Crop Sciences", "Lahore"],
  ["Topsun Pakistan (Pvt) Ltd", "Multan"],
  ["Tezro (Private) Limited", "Khanpur"],
  ["K-Kemikals Private Limited", "Multan"],
  ["Sohni Dharti International", "Rahim Yar Khan"],
  ["Manuchar Pakistan (Pvt) Ltd", "Karachi"],
  ["Hanan Manan & Company (HMC)", "Multan"],
  ["V-Gro Crop Sciences & Seed Corporation", "Sadiqabad"],
  ["Mid Land Enterprises (Private) Limited", "Rahim Yar Khan"],
  ["Green Tec", "Hyderabad"],
];

/** The MS # column of the Corporate list, in the same order as the companies above. */
const corporateMs = "94 141 32 171 83 874 4 1284 124 133 166 182 177 160 862 920 147 22 170 168 134 1139 799 179 44 157 1300 20 145 186 19 48 13 139 906 146 620 770 999 919 1017 605 866 892 836 80 915 185 955 991 A-1135 875 689 A-1144 61 60 746 1222 1223 1240 1244 1283 1294 1255 1232 24 890 893 1292 1285 1137 1316 1324 945 946 1330 1340".split(" ");

/*
 * Membership number = PCPA, class letter, and the member's MS # from the 2025-26 lists (at least three digits).
 * The Associate list gives a few MS numbers to two companies; those get -1 and -2 until the Secretariat confirms them.
 * `photo` is added when logos are supplied.
 */
function numbers(cls: "C" | "A", list: string[]) {
  const digits = list.map((ms) => ms.replace(/\D/g, "").padStart(3, "0"));
  const seen: Record<string, number> = {};
  return digits.map((d) => {
    const repeated = digits.filter((x) => x === d).length > 1;
    seen[d] = (seen[d] ?? 0) + 1;
    return `PCPA-${cls}-${d}${repeated ? `-${seen[d]}` : ""}`;
  });
}

const corporateNos = numbers("C", corporateMs);
const associateNos = numbers("A", associate.map((m) => m.ms));

export const directory: DirectoryEntry[] = [
  ...corporate.map(([company, city], i) => ({ company, cls: "Corporate" as const, city, no: corporateNos[i], person: corporatePersons[i] || undefined, email: corporateEmails.get(i + 1) })),
  ...associate.map(({ company, city }, i) => ({ company, cls: "Associate" as const, city, no: associateNos[i], person: associatePersons[i] || undefined, email: associateEmails.get(i + 1) })),
];
