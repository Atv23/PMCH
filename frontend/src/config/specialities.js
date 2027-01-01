export const specialities = [
  {
    id: "mother-care",
    name: "Mother Care",
    summary: "Obstetrics and Gynaecology",
    title: "motherTitle",
    intro: "motherIntro",
    groups: [
      ["obstetrics", "antenatal", "risk", "caesarean", "postnatal", "lactation"],
      ["gynaecology", "menstrual", "menopause", "endometriosis", "surgery", "laparoscopy", "family"],
    ],
  },
  {
    id: "child-care",
    name: "Child Care",
    summary: "Paediatrics and Newborn Care",
    title: "childTitle",
    intro: "childIntro",
    groups: [
      ["neonatal", "newborn", "premature", "well"],
      ["growthGroup", "vaccine", "growth", "assess", "nutrition", "teen"],
      ["acute", "infection", "emergency", "inpatient"],
    ],
  },
  {
    id: "orthopaedics",
    name: "Orthopaedics",
    summary: "Bone, Joint and Spine Care",
    title: "orthoTitle",
    intro: "orthoIntro",
    groups: [
      ["replacement", "knee", "hip", "joint"],
      ["robotic", "roboticNote"],
    ],
  },
  {
    id: "psychiatry",
    name: "specialities.psychiatry",
    summary: "specialities.mentalHealth",
    title: "mentalHealth",
    intro: "psychiatryIntro",
    groups: [
      ["childPsych", "adhd", "autism", "learning", "behaviour", "school"],
      ["support", "anxiety", "adolescent", "parents", "sleep", "screens"],
      ["prepare", "callFirst", "bring", "changes", "routines", "questions"],
    ],
  },
];

export const infertility = {
  title: "fertility",
  intro: "fertilityIntro",
  groups: [
    ["options", "consult", "ivf", "iui", "icsi"],
    ["preservation", "embryo", "egg", "semen"],
  ],
};

export function isSpecialityLocation({ pathname, hash }) {
  return pathname === "/specialities" || pathname.startsWith("/specialities/") ||
    (pathname === "/" && specialities.some(({ id }) => hash === "#" + id));
}
