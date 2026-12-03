/*
 * Portraits of committee and Executive Committee members (photos supplied by PCPA).
 * A photo is used only when BOTH the name and the company match, so two people with similar names are never mixed up.
 * Each row: the person's name as written in different lists (letters only), part of the company name, the picture.
 */
const rows: [string, string, string][] = [
  ["muhammadshahidazeem shahidazeem", "agrowmark", "/images/members/shahid-azeem.jpg"],
  ["shahidsalimqureshi", "orange", "/images/members/white-shahid-salim-qureshi.jpg"],
  ["khalidmahmood khalidmehmood", "burhan", "/images/members/khalid-mahmood.jpg"],
  ["pirfakharahmadbodla pirfakharahmad", "newfarm", "/images/members/pir-fakhar-ahmad.jpg"],
  ["malikriazhussain", "pakchem", "/images/members/malik-riaz-hussain.jpg"],
  ["muhammadalizafar hajimuhammadalizafar alizafar", "kareem", "/images/members/ali-zafar.jpg"],
  ["muhammadumarwaheed umarwaheed", "agrofena", "/images/members/umar-waheed.jpg"],
  ["maqsoodahmad", "tara", "/images/members/maqsood-ahmad.jpg"],
  ["altafshahid muhammadaltafshahid", "solex", "/images/members/white-altaf-shahid.jpg"],
  ["hammadahmadmiyan", "kkemikals", "/images/members/hammad-ahmad-miyan.jpg"],
  ["mfarooqhasnain muhammadfarooq", "topsun", "/images/members/white-farooq-hasnain.jpg"],
  ["muhammadafnankhalil", "agrium", "/images/members/afnan-khalil.jpg"],
  ["abdulhananbinali", "hanan", "/images/members/abdul-hanan.jpg"],
  ["ghulamfarid", "rise", "/images/members/ghulam-farid.jpg"],
  ["muhammadahmadtanvir", "greengro", "/images/members/ahmad-tanvir.jpg"],
  ["faisalarshad", "alnoor", "/images/members/faisal-arshad.jpg"],
  ["asfandriazgoraya", "agrozat", "/images/members/white-asfand-goraya.jpg"],
  ["qaiserabbas", "agrowlimited", "/images/members/qaiser-abbas.jpg"],
  ["ahmedshafi", "agrimore", "/images/members/ahmed-shafi.jpg"],
  ["asifalizaheer", "agricom", "/images/members/asif-ali-zaheer.jpg"],
  ["mmushtaqahmad muhammadmushtaqahmad", "target", "/images/members/white-mushtaq-ahmed.jpg"],
  ["shmuhammadarif marifsheikh muhammadarifsheikh", "croplands", "/images/members/sh-muhammad-arif.jpg"],
  ["fidahussaingadi", "biotrack", "/images/members/fida-hussain-gadi.jpg"],
  ["ehsankarim mehsankarim", "unique", "/images/members/ehsan-karim.jpg"],
  ["naeemimran", "agrica", "/images/members/naeem-imran.jpg"],
  ["muhammadyousafwahla", "excel", "/images/members/yousaf-wahla.jpg"],
  ["mianiftikharahmed mianiftikhar iftikharahmad", "alghani", "/images/members/white-iftikhar-ahmad.jpg"],
  ["zulfiqarali", "aims", "/images/members/zulfiqar-ali.jpg"],
  ["hafizmuhammadather", "fairfield", "/images/members/hafiz-ather.jpg"],
  ["muhammadmansoorshahid", "agroone", "/images/members/mansoor-shahid.jpg"],
  ["anwaarhussain", "rosechem", "/images/members/anwaar-hussain.jpg"],
  ["muhammadjaved", "agrarian", "/images/members/muhammad-javed.jpg"],
  ["muzaffariqbal", "crophealth", "/images/members/muzaffar-iqbal.jpg"],
  ["hafiznasiruddinasif hafiznasiruddin", "waseela", "/images/members/hafiz-nasir-ud-din.jpg"],
  ["nasirmehmood", "nectar", "/images/members/nasir-mehmood.jpg"],
  ["muhammadazamcheema", "sayban", "/images/members/azam-cheema.jpg"],
  ["choudhryusmanrafique", "gharbeen", "/images/members/usman-rafique.jpg"],
  ["farrukhsaeeddurrani", "hextar", "/images/members/farrukh-durrani.jpg"],
  ["abdulsattarazhar", "wellwisher", "/images/members/white-abdul-sattar-azhar.jpg"],
  ["sultannasirkhan", "nixalite", "/images/members/sultan-nasir-khan.jpg"],
  ["ranaiqrarali", "dharti", "/images/members/rana-iqrar.jpg"],
  ["muhammadmumtaz", "flower", "/images/members/muhammad-mumtaz.jpg"],
  ["sibghatullahniazi", "globalcrop", "/images/members/sibghat-ullah-niazi.jpg"],
  ["farhanaziz", "agrowshell", "/images/members/farhan-aziz.jpg"],
  ["shamsherhussain", "innova", "/images/members/shamsher-hussain.jpg"],
  ["drmiankhalidhameed miankhalidhameed", "taracrop", "/images/members/khalid-hameed.jpg"],
  ["saadakbarkhan", "aliakbar", "/images/members/saad-akbar.jpg"],
  ["raufakif abdulraufakif", "eon", "/images/members/rauf-akif.jpg"],
];

const plain = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

export function photoOf(name: string, company: string): string | undefined {
  const n = plain(name);
  const c = plain(company);
  return rows.find(([names, key]) => names.split(" ").includes(n) && c.includes(key))?.[2];
}
