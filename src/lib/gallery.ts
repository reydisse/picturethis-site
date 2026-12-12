// Gallery photos come from src/data/gallery.json, which Pages CMS edits ("Gallery" in the CMS).
// The page derives the chips, counts and the editorial grid from that list at build time.
import data from "../data/gallery.json";

export const categories = [
  { id: "sound", label: "Sound" },
  { id: "cameras", label: "Cameras & video" },
  { id: "show-calling", label: "Show calling" },
  { id: "events", label: "Events & visits" },
  { id: "lighting", label: "Lighting & streaming" },
] as const;

export type CategoryId = (typeof categories)[number]["id"];

type RawPhoto = { image?: string; category?: string; alt?: string; caption?: string; kind?: string; date?: string };

export type Photo = {
  image: string;
  category: CategoryId;
  categoryLabel: string;
  alt: string;
  caption: string;
  kind: "stock" | "event";
  dateLabel: string;
  provenance: string;
};

const dateFormat = new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function formatDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}/.test(value)) return "";
  // "Dec 11, 2026" (en-CA adds a full stop after short months on some engines).
  return dateFormat.format(new Date(`${value.slice(0, 10)}T00:00:00Z`)).replace(".", "");
}

export function galleryPhotos(): Photo[] {
  const raw = ((data as { photos?: RawPhoto[] }).photos ?? []) as RawPhoto[];
  return raw.flatMap((p) => {
    const category = categories.find((c) => c.id === p.category);
    if (!p.image || !category) return [];
    const kind = p.kind === "event" ? "event" : "stock";
    const dateLabel = kind === "event" ? formatDate(p.date) : "";
    const caption = (p.caption || p.alt || "").trim();
    return [{
      image: p.image,
      category: category.id,
      categoryLabel: category.label,
      alt: (p.alt || caption).trim(),
      caption,
      kind,
      dateLabel,
      provenance: kind === "event" ? ["PictureThis event", dateLabel].filter(Boolean).join(" · ") : "Illustrative stock photo",
    }];
  });
}

// Desktop editorial rows for the "All" view (spans of 12 and image height), repeated as needed.
const desktopRows = [
  { spans: [8, 4], height: 560 },
  { spans: [3, 3, 3, 3], height: 300 },
  { spans: [4, 8], height: 520 },
  { spans: [6, 3, 3], height: 400 },
];

// Phone rows: full-width tiles and pairs (columns of 2, image height), repeated as needed.
const phoneRows = [
  { size: 1, height: 228 },
  { size: 2, height: 224 },
  { size: 2, height: 128 },
  { size: 1, height: 200 },
  { size: 2, height: 128 },
  { size: 1, height: 228 },
  { size: 2, height: 224 },
];

export type Slot = { span: number; height: number; mspan: number; mheight: number };

export function editorialSlots(count: number): Slot[] {
  const desk: { span: number; height: number }[] = [];
  for (let row = 0; desk.length < count; row++) {
    const { spans, height } = desktopRows[row % desktopRows.length];
    const left = count - desk.length;
    // A short last row shares the width evenly instead of leaving a gap.
    const use = left < spans.length ? Array(left).fill(12 / left) : spans;
    use.forEach((span) => desk.push({ span, height }));
  }
  const phone: { mspan: number; mheight: number }[] = [];
  for (let row = 0; phone.length < count; row++) {
    const { size, height } = phoneRows[row % phoneRows.length];
    const left = count - phone.length;
    if (size === 2 && left === 1) phone.push({ mspan: 2, mheight: 228 });
    else for (let i = 0; i < size; i++) phone.push({ mspan: size === 1 ? 2 : 1, mheight: height });
  }
  return desk.map((d, i) => ({ ...d, ...phone[i] }));
}
