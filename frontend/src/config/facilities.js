export const facilityGroups = [
  { id: "stay", items: [
    { id: "ward", tags: ["shared"], detail: "admission", path: "M5 16v34m54-34v34M5 40h54M5 33h54M10 33v-9h13v9m18 0v-9h13v9M32 16v24" },
    { id: "private", tags: ["single"], detail: "amenities", path: "M6 17v34m52-18v18M6 42h52v-9H6m5 0v-9h15v9M47 25V12m-8 13h16l-4-12h-8Z" },
    { id: "suite", detail: "amenities", path: "M9 49V20Q9 15 14 15H50Q55 15 55 20V49M6 51V32H58V51M6 42H58M16 32V23H29V32M35 32V23H48V32" },
  ] },
  { id: "critical", items: [
    { id: "nicu", tags: ["level", "newborn"], detail: "visits", path: "M8 38H56V44H8ZM13 38V21Q13 12 22 12H42Q51 12 51 21V38M18 44V53M46 44V53M27 25H37M32 20V30" },
    { id: "picu", tags: ["children"], path: "M32 52L11 31C-2 13 21 4 32 20C43 4 66 13 53 31ZM24 31H40M32 23V39" },
    { id: "icu", detail: "visits", path: "M7 12H57V45H7ZM14 29H23L28 20L35 38L40 29H50M32 45V52M22 52H42" },
    { id: "emergency", path: "M23 9H41V23H55V41H41V55H23V41H9V23H23Z" },
    { id: "ambulance", tags: ["transport"], path: "M10 44H5V16H39V44H21M39 24H49L59 36V44H54M39 44H44M16 29H28M22 23V35M10 45a5 5 0 1 0 10 0a5 5 0 1 0-10 0M44 45a5 5 0 1 0 10 0a5 5 0 1 0-10 0" },
  ] },
  { id: "care", items: [
    { id: "ot", path: "M32 6V15M17 25Q32 5 47 25ZM9 38H55V44H9ZM32 44V55M22 55H42M25 29L23 32M39 29L41 32" },
    { id: "robot", tags: ["velys", "ortho"], path: "M10 54H44M17 54V43H36V54M21 43L12 23L21 14L32 38M22 17L43 10L49 19L26 27M45 21L51 31M46 38L51 31L59 33M16 20H17" },
    { id: "preservation", tags: ["egg", "semen", "embryo"], path: "M32 7V57M10 19L54 45M10 45L54 19M25 13L32 20L39 13M25 51L32 44L39 51M12 28L22 26L19 16M45 48L42 38L52 36M12 36L22 38L19 48M45 16L42 26L52 28" },
    { id: "labour", detail: "admission", path: "M8 30Q32 55 56 30Q51 57 32 57Q13 57 8 30ZM32 33L21 22C14 10 28 8 32 16C36 8 50 10 43 22Z" },
    { id: "lab", detail: "reports", path: "M21 9H43M26 9V25L11 49Q9 54 15 54H49Q55 54 53 49L38 25V9M19 36H45M28 44H30" },
    { id: "ultrasound", detail: "prep", path: "M6 10H49V42H6ZM17 31Q27 21 38 31L28 16ZM27 42V51M17 51H37M49 21Q59 21 57 35V47" },
    { id: "xray", detail: "reports", path: "M12 7H52V57H12ZM32 15V48M21 24Q32 12 43 24M20 32Q32 20 44 32M21 40Q32 28 43 40" },
    { id: "vaccine", detail: "records", path: "M13 41L37 17L47 27L23 51ZM18 46L7 57M33 13L51 31M42 22L52 12M47 7L57 17M31 24L36 29M24 31L29 36" },
  ] },
  { id: "visit", items: [
    { id: "booking", detail: "steps", path: "M9 14H55V54H9ZM9 25H55M20 8V19M44 8V19M23 39L30 46L42 33" },
    { id: "pharmacy", tags: ["always", "onsite"], path: "M10 52V17H54V52ZM21 17V8H43V17M24 34H40M32 26V42" },
    { id: "waiting", path: "M8 17H28V37H8ZM36 17H56V37H36ZM5 43H59M13 43V52M51 43V52" },
    { id: "food", detail: "meals", path: "M6 46H58M11 40A21 21 0 0 1 53 40ZM32 19V13M28 13H36M15 51H49" },
  ] },
  { id: "access", items: [
    { id: "wheelchair", path: "M27 8a5 5 0 1 0 0 10a5 5 0 1 0 0-10M26 21L29 36H44L51 50L57 47M28 27H41M20 29A14 14 0 1 0 39 43" },
    { id: "lift", path: "M11 8H53V56H11ZM32 8V56M21 41V23M16 28L21 23L26 28M43 23V41M38 36L43 41L48 36" },
    { id: "parking", detail: "parkingInfo", path: "M11 9H53V55H11ZM25 45V19H35A8 8 0 0 1 35 35H25" },
  ] },
];
