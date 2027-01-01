// Local sample content only, newest first. Replace before publication.
const examples = import.meta.env.DEV ? [
  { id: "robot", category: "services", image: "theatre", date: "2026-12-28" },
  { id: "booking", category: "notices", image: "reception", date: "2026-12-24" },
  { id: "stay", category: "articles", image: "room", date: "2026-12-20" },
  { id: "lab", category: "services", image: "lab", date: "2026-12-16" },
  { id: "pharmacy", category: "notices", image: "exterior", date: "2026-12-12" },
  { id: "visit", category: "articles", image: "lounge", date: "2026-12-08" },
] : [];

export const newsItems = [
  { id: "psychiatry", category: "services" },
  ...examples,
];
