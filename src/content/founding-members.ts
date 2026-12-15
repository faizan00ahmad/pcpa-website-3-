/** PCPA's Founding Members, as supplied by the Secretariat, with the late members first. `w` and `h` are the picture's own size. */
export type Founder = { name: string; photo?: { src: string; w: number; h: number } };

const ph = (file: string, w: number, h: number) => ({ src: `/images/founders/${file}.jpg`, w, h });

export const foundingMembers: Founder[] = [
  { name: "Chaudhary Muhammad Fazal (Late)" },
  { name: "Masood Alam (Late)" },
  { name: "Col. Muhammad Rafique (Late)", photo: ph("muhammad-rafique", 153, 201) },
  { name: "Engr. Javed Saleem Qureshi", photo: ph("javed-saleem-qureshi", 151, 201) },
  { name: "Saeed Ahmad Khan" },
  { name: "Chaudhary Iftikhar Nazir", photo: ph("iftikhar-nazir", 176, 166) },
  { name: "Chaudhary Ashraf" },
  { name: "Bashir Ahmad Khan", photo: ph("bashir-ahmad-khan", 480, 640) },
  { name: "Chaudhary Ijaz", photo: ph("chaudhary-ijaz", 125, 200) },
  { name: "Mansha Sipra" },
];
