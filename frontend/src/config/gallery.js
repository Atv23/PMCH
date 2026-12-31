// Illustration-only preview. Replace with consented media before publication.
export const galleryItems = [
  { id: "exterior", category: "premises", type: "photo", count: 6 },
  { id: "reception", category: "interiors", type: "photo", count: 3 },
  { id: "room", category: "facilities", type: "photo", count: 3 },
  { id: "tour", category: "premises", type: "video" },
  { id: "lounge", category: "interiors", type: "photo", count: 3 },
  { id: "theatre", category: "facilities", type: "photo", count: 3 },
  { id: "team", category: "teamCategory", type: "photo", count: 3 },
  { id: "highlights", category: "events", type: "video" },
  { id: "opening", category: "history", type: "photo", count: 3 },
  { id: "recognition", category: "history", type: "photo", count: 3 },
  { id: "lab", category: "facilities", type: "photo", count: 3 },
  { id: "community", category: "events", type: "photo", count: 3 },
];

export const galleryCategories = ["all", ...new Set(galleryItems.map(item => item.category))];
