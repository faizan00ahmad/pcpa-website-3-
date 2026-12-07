/**
 * PCPA committees for the 2026-28 term, as announced in the Secretary General's letters of 12 October 2026.
 * Phone numbers and personal emails from the letters are deliberately not published; a Regional Coordinator's
 * mobile number is shown only when it is entered for that purpose.
 */
export type CommitteeMember = { name: string; company: string; area?: string; photo?: string; /** The next three are published for Regional Coordinators only */ mobile?: string; /** Replaces the city line, e.g. "Pakpattan Region Coordinator"; the region stays in `area` */ title?: string; /** Designation shown before the company, e.g. "CEO" */ post?: string };

export type Committee = {
  slug: string;
  name: string;
  icon: string;
  group: "main" | "other";
  purpose?: string;
  note?: string;
  convener?: CommitteeMember;
  coConvener?: CommitteeMember;
  members: CommitteeMember[];
  /** Download Centre reference of the announcement letter */
  doc?: string;
};

/** "Name|Company|Area" rows keep the long member lists readable. */
const people = (rows: string[]): CommitteeMember[] =>
  rows.map((r) => {
    const [name, company, area] = r.split("|");
    return { name, company, area };
  });
const one = (row: string) => people([row])[0];

export const committees: Committee[] = [
  {
    slug: "hr-it",
    name: "HR & IT Committee",
    icon: "users",
    group: "main",
    purpose: "The Human Resources & IT Committee is dedicated to strengthening PCPA’s institutional framework through effective human resource management, transparent membership procedures, administrative reforms and digital transformation. The Committee strives to promote professionalism, accountability, operational efficiency and good governance, contributing towards a progressive and professionally managed Association.",
    convener: one("Choudhry Usman Rafique|Gharbeen (Pvt) Ltd"),
    coConvener: one("Ghulam Farid|Rise AG Pakistan (Pvt) Ltd"),
    members: people([
      "Muhammad Shahid Azeem|Agrow Mark",
      "Shahid Salim Qureshi|Orange Protection (Pvt.) Ltd",
      "Muhammad Azam Cheema|Sayban International",
      "Farrukh Saeed Durrani|Hextar Chemicals Enterprises",
      "Abdul Sattar Azhar|Wellwisher Agro Chemicals",
      "Sh. Muhammad Arif|Croplands Chemicals & Seed Services",
      "Sultan Nasir Khan|Nixalite Agro Services",
      "Muhammad Ali Zafar|Kareem Chemicals",
      "Khalid Mahmood|Burhan Agro Chemicals",
      "Muhammad Mumtaz|Flower Agro Chemicals",
      "Rana Iqrar Ali|Dharti Crop Science",
      "Sibghat Ullah Niazi|Global Crop Sciences",
      "M. Ehsan Karim|Unique Agro Sciences",
    ]),
    doc: "DL-042",
  },
  {
    slug: "finance",
    name: "Finance Committee",
    icon: "rs",
    group: "main",
    purpose: "The Finance Committee is committed to ensuring financial discipline, transparency and accountability through effective financial planning, budgeting and resource management. The Committee strives to strengthen the financial integrity, sustainability and institutional credibility of PCPA through prudent financial management.",
    convener: one("Muhammad Farooq|Topsun Chemicals Enterprises"),
    note: "The other members of this committee will be published here.",
    members: [],
  },
  {
    slug: "legal",
    name: "Legal Committee",
    icon: "scale",
    group: "main",
    purpose: "The Legal Committee is dedicated to addressing legal, regulatory and legislative matters concerning PCPA and the crop protection industry. The Committee strives to safeguard the legitimate interests of the Association and its members, promote regulatory compliance and contribute towards a fair and conducive regulatory environment.",
    convener: one("Asfand Riaz Goraya|Agro Zat International"),
    coConvener: one("Muhammad Mansoor Shahid|Agro One Enterprises"),
    members: people([
      "Pir Fakhar Ahmad Bodla|New Farm Agri Services (Pvt) Ltd",
      "Fida Hussain Gadi|Bio Track Enterprises",
      "M. Arif Sheikh|Croplands Chemicals",
      "Abdul Sattar Azhar|Wellwisher Agro Chemicals",
      "Rauf Akif|Eon Fertilizer",
      "Khalid Mehmood|Burhan Agro Chemicals",
      "Rao Shahid Akhtar|Saanjh Pesticides",
      "Dr. Bilal Ahmad|Paragon Chemicals",
      "Muhammad Umar Waheed|Agrofena (Pvt) Ltd",
      "Malik Riaz Hussain|Pakchem International",
      "Rana Imtiaz Ali|4F Chemicals",
      "Asif Ali Zaheer|Agricom International",
    ]),
    doc: "DL-043",
  },
  {
    slug: "fertilizer",
    name: "Fertilizer Committee",
    icon: "stack",
    group: "other",
    purpose: "The Fertilizer Committee is dedicated to addressing regulatory, legislative and technical matters concerning the fertilizer and plant nutrition sector. The Committee actively engages with relevant regulatory authorities, keeps PCPA members informed of developments in fertilizer laws, regulations and policies, and serves as a bridge between the industry and government institutions. It strives to safeguard members’ legitimate interests, facilitate regulatory compliance and promote the sustainable development of the fertilizer sector in Pakistan.",
    convener: one("Farhan Aziz|Agrow Shell|Lahore"),
    coConvener: one("Kamran Saeed|Crown Star Agro Chemicals|Sahiwal"),
    members: people([
      "Ahmed Yar Bhatti|EON Bio Sciences|Multan",
      "Sheraz Ahmed|Innovative Chemicals|Multan",
      "Dr. Abdul Saboor|Parbat Crop Sciences|Multan",
      "Dr. Ahmad Yar|Solex Chemicals (Pvt.) Ltd|Multan",
      "Dr. Shahid Iqbal|Commander Agro|Multan",
      "Syed Tasawar Hussain|Suncrop Pesticides|Multan",
      "Malik Zai Ullah|Kanzo Ag|Multan",
      "Musaddiq Ahmad|Leader Ag|Multan",
      "Haji Saeed|Ali Akbar Enterprises (Pvt.) Ltd|Lahore",
      "Zeeshan Zulfiqar|N.F Biotech|Multan",
      "Rana Zafar Iqbal|Ajwa Agro|Lahore",
      "Saleem Nasir|Plus International|Multan",
      "Qamar Khan|Sky Agro Chemical|Lahore",
      "Muhammad Ashraf|Royal Agro Chemicals|Gujranwala",
      "Kashif Arif|Agro Guard Chemicals|Lahore",
      "Muhammad Mansoor Shahid|Agro One Enterprises|Lahore",
      "Asif Iqbal Dahar|Greenly Pesticide Co|Lahore",
    ]),
    doc: "DL-044",
  },
  {
    slug: "technical",
    name: "Technical & Strategic Planning Committee",
    icon: "shield",
    group: "other",
    purpose: "The Strategic Planning Committee is dedicated to shaping PCPA’s long-term vision, institutional priorities and developmental roadmap. The Committee focuses on identifying emerging opportunities, addressing industry challenges and formulating forward-looking strategies to strengthen the Association’s institutional capacity, industry representation and sustainable growth.",
    convener: one("Shamsher Hussain|Innova Agri Solution|Lahore"),
    coConvener: one("Qaiser Abbas|Agrow Limited|Lahore"),
    members: people([
      "Saad Akbar Khan|Ali Akbar Enterprises (Pvt.) Ltd|Lahore",
      "Muhammad Azam Cheema|Sayban International|Lahore",
      "Dr. Mian Khalid Hameed|Tara Crop Sciences (Pvt) Ltd|Lahore",
      "Muhammad Umar Waheed|Agrofena (Pvt) Ltd|Lahore",
      "Dr. Muhammad Bilal|Paragon Chemicals|Vehari",
      "Aftab Ahmed Sheikh|UAQ Chemicals Industries|Multan",
      "Dr. Abdul Sattar Shahid|Welcare Chemicals Corporation|Sahiwal",
      "Dr. M. Shakil Ahmad|Solar AgroSciences (Pvt) Ltd|Lahore",
      "Zeeshan Zulfiqar|NF Biotech|Multan",
      "Tahir Mahmood|Agras International|Rahim Yar Khan",
      "Zafar Hussain|BS Enterprises|Vehari",
      "Ahmed Shafi|Agrimore (Pvt.) Ltd|Lahore",
      "Javed Iqbal|Gro More Enterprises|Multan",
      "Kashif Shahzad Chishti|Peart Agro Chemicals|Faisalabad",
      "Dr. Wasim Akhtar|Ayan Crop Sciences|Lahore",
    ]),
    doc: "DL-045",
  },
  {
    slug: "fund-raising",
    name: "Fund Raising Committee",
    purpose: "The Fundraising Committee is dedicated to mobilizing financial resources through sponsorships, strategic partnerships and fundraising initiatives. The Committee strives to strengthen PCPA’s financial sustainability and support its institutional development, industry initiatives and welfare activities.",
    icon: "rs",
    group: "other",
    note: "The Chief Coordinator, Regional Coordinators and Cabinet members are also part of this committee.",
    convener: one("Muhammad Azam Cheema|Sayban International|Lahore"),
    members: people([
      "Saad Akbar Khan|Ali Akbar Enterprises (Pvt.) Ltd|Lahore",
      "Shahid Salim Qureshi|Orange Protection (Pvt.) Ltd|Lahore",
      "Qaiser Abbas|Agrow Limited|Lahore",
      "Kamran Saeed|Crown Star Agro Chemicals|Sahiwal",
      "Sh. Muhammad Arif|Croplands Chemicals & Seed Services|Bahawalpur",
      "Muhammad Umar Waheed|Agrofena (Pvt) Ltd|Lahore",
      "Zahoor Ahmad|Cynor Enterprises|Vehari",
      "Jabbar Ahmad|Saver Enterprises|Faisalabad",
      "M. Mushtaq Arshad|Super Pesticide|Bahawalpur",
      "Hafiz Nasir Ud Din|Waseela Pesticide|Rahim Yar Khan",
      "Abdul Sattar Azhar|Wellwishers Agro|Multan",
      "Farrukh Saeed Durrani|Hextar Chemicals Enterprises|Lahore",
    ]),
    doc: "DL-046",
  },
  {
    slug: "ebiz-ai",
    name: "E-Biz & Artificial Intelligence in Agriculture Committee",
    purpose: "The e-biz & Artificial Intelligence for Agriculture Committee is committed to promoting digital innovation, artificial intelligence and emerging technologies within the agricultural sector. The Committee strives to encourage precision agriculture, data-driven decision-making and technology adoption to enhance agricultural efficiency, productivity and sustainability.",
    icon: "stack",
    group: "other",
    convener: one("Muhammad Umar Waheed|Agrofena (Pvt) Ltd|Lahore"),
    coConvener: one("Zulfiqar Ali|Aims Agro Chemicals|Vehari"),
    members: people([
      "Muhammad Shafiq Sahir|Gulf Agro Chemicals & Fertilizer (Pvt) Ltd|Lahore",
      "Malik Imran|Talent Agro Sciences|Sheikhupura",
      "Rao Amjad Ali|Meezan Agro Chemicals|Multan",
      "Wajid Ali Khan|Agri Gate Chemical|Narowal",
      "Nadeem Ahmad Bajwa|Agro Shine Pesticides|Lahore",
      "M. Mushtaq Arshad|Super Pesticide|Bahawalpur",
      "Ghulam Farid|Rise AG Pakistan (Pvt) Ltd|Multan",
      "Nayyar Idrees|Agras International|Sadiqabad",
      "Farruk Shahzad Ahmad|Perfect Crop Sciences (SMC-Private) Limited|Mandi Bahauddin",
    ]),
    doc: "DL-047",
  },
  {
    slug: "value-addition",
    name: "High Value Addition Committee",
    purpose: "The High Value Addition Committee is dedicated to promoting innovation, technological advancement, local manufacturing and value addition within the agrochemical sector. The Committee strives to encourage product diversification, quality enhancement, research and development, and investment opportunities to strengthen the competitiveness of Pakistan’s crop protection industry.",
    icon: "building",
    group: "other",
    convener: one("Shahid Salim Qureshi|Orange Protection (Pvt.) Ltd|Lahore"),
    members: [],
    doc: "DL-048",
  },
];

export const chiefCoordinator = {
  person: { ...one("Muhammad Arif Sheikh|Croplands Chemicals & Seed Services|Bahawalpur"), mobile: "0300-8687237" },
  text: "Coordinates PCPA matters with officials and government departments on behalf of the Association.",
  doc: "DL-049",
};

/** Pictures are matched in member-photos.ts (3:4 portraits), so they stay when the list is saved in the admin panel; without one the card shows initials. */
export const regionalCoordinators: CommitteeMember[] = [
  { name: "Muhammad Umar Waheed", company: "Agrofena (Pvt) Ltd", area: "Lahore", mobile: "0300-8489387", title: "Regional Coordinator - Lahore" },
  { name: "Zahoor Ahmed", company: "Cynor Enterprises", area: "Vehari", mobile: "0300-7728864", title: "Regional Coordinator - Vehari" },
  { name: "Muhammad Mushtaq Arshad", company: "Super Group", area: "Bahawalpur", mobile: "0304-9777902", title: "Regional Coordinator - Bahawalpur" },
  { name: "Ghulam Mustafa", post: "CEO", company: "Four Seasons Chemicals", area: "Rahim Yar Khan", mobile: "0300-8674479", photo: "/images/members/ghulam-mustafa.jpg", title: "Regional Coordinator - Rahim Yar Khan" },
  { name: "Ahmad Yar Bhatti", company: "EON Bio Sciences", area: "Multan", mobile: "0300-8733889", title: "Regional Coordinator - Multan" },
  { name: "Muzammil Abbas Pitafi", company: "Sun Agro Chemicals", area: "D.G. Khan", mobile: "0332-7761528", title: "Regional Coordinator - D.G. Khan" },
  { name: "Muhammad Afzal", company: "Care Chemicals Corp.", area: "Faisalabad", mobile: "0345-9990356", title: "Regional Coordinator - Faisalabad" },
  { name: "Qaiser Hassan", company: "Arab Fertilizers & Agro Chemicals", area: "Sahiwal", mobile: "0300-9696747", title: "Regional Coordinator - Sahiwal" },
  { name: "Naik Muhammad Tabassum", company: "Agro Well Chemicals", area: "Pakpattan", mobile: "0300-6947349", title: "Regional Coordinator - Pakpattan" },
  { name: "Akhlaq Ahmed Mirza", company: "Panstar Crop Sciences", area: "Sindh", mobile: "0345-8287080", title: "Regional Coordinator - Sindh" },
  { name: "Hameed Ullah", company: "Farmisto Chemicals (Pvt.) Ltd.", area: "Peshawar", mobile: "0305-9507777", title: "Regional Coordinator - Peshawar (KPK)" },
  { name: "Haji Najeeb Ullah", company: "Rizwan Agro Product Company", area: "Balochistan", mobile: "0333-7814130", title: "Regional Coordinator - Quetta (Balochistan)" },
  { name: "Muhammad Ashraf", company: "Royal Agro Chemicals", area: "Gujranwala", mobile: "0300-8645080", title: "Regional Coordinator - Gujranwala" },
];

export const committeeDocs = ["DL-042", "DL-043", "DL-044", "DL-045", "DL-046", "DL-047", "DL-048", "DL-049"];

export const publicVsConfidential =
  "Public pages show committee composition, approved Terms of Reference, and meeting schedule. Internal case papers, HR evidence and confidential review files remain inside the secure staff workspace.";
