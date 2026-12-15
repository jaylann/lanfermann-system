/**
 * For stories only (not exported from the library): slides as the check draws them, drawn
 * inline so the stories need no network, and a gallery of decks, each with its cover (one of
 * those slides, 16:9) or none yet, where its title stands on the well instead.
 */
import type { ReactNode } from "react";

import { MediaFrame } from "@/components/media-frame/media-frame";

/** A slide as the check draws it (480 by 270). */
const slide = (body: string) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="0 0 480 270">${body}</svg>`,
  );

/** A title slide on Paper: the title in two lines, the client under it. */
export const TITLE_SLIDE = slide(
  '<rect width="480" height="270" fill="#f6f4ef"/><rect x="32" y="32" width="40" height="6" fill="#5f50d0"/><rect x="32" y="120" width="300" height="22" rx="2" fill="#13121c"/><rect x="32" y="150" width="220" height="22" rx="2" fill="#13121c"/><rect x="32" y="196" width="160" height="10" rx="2" fill="#8a8794"/>',
);

/** Visitors per month, as columns. */
export const CHART_SLIDE = slide(
  '<rect width="480" height="270" fill="#ffffff"/><rect x="32" y="32" width="240" height="14" rx="2" fill="#13121c"/><rect x="32" y="236" width="416" height="2" fill="#d9d6cf"/><rect x="56" y="150" width="56" height="86" fill="#5f50d0"/><rect x="152" y="118" width="56" height="118" fill="#5f50d0"/><rect x="248" y="96" width="56" height="140" fill="#5f50d0"/><rect x="344" y="70" width="56" height="166" fill="#f2c27b"/>',
);

/** A customer's words on Ink. */
export const QUOTE_SLIDE = slide(
  '<rect width="480" height="270" fill="#13121c"/><path d="M48 64h28v28c0 18-10 30-28 34v-10c10-4 14-12 14-24H48z" fill="#f2c27b"/><rect x="48" y="150" width="340" height="16" rx="2" fill="#f6f4ef"/><rect x="48" y="176" width="260" height="16" rx="2" fill="#f6f4ef"/><rect x="48" y="214" width="120" height="8" rx="2" fill="#8a8794"/>',
);

/** A photo across the whole slide, with its caption at the foot. */
export const PHOTO_SLIDE = slide(
  '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f2766"/><stop offset="1" stop-color="#d98b5f"/></linearGradient></defs><rect width="480" height="270" fill="url(#s)"/><circle cx="340" cy="170" r="40" fill="#f2c27b"/><rect y="200" width="480" height="70" fill="#1f1a17"/><rect x="32" y="226" width="180" height="12" rx="2" fill="#f6f4ef"/>',
);

/** One deck of the gallery: its title, its facts, and its cover if it has one. */
export type StoryDeck = { id: string; name: string; meta: string; cover?: string };

export const DECKS: StoryDeck[] = [
  {
    id: "relaunch",
    name: "Angebot Website-Relaunch",
    meta: "12 Folien · gestern",
    cover: TITLE_SLIDE,
  },
  { id: "zahlen", name: "Besucher im Herbst", meta: "8 Folien · vor 2 Tagen", cover: CHART_SLIDE },
  {
    id: "stimmen",
    name: "Was Gäste sagen",
    meta: "6 Folien · vor 3 Tagen",
    cover: QUOTE_SLIDE,
  },
  { id: "rueckblick", name: "Jahresrückblick 2026", meta: "24 Folien · 2.12." },
  { id: "abend", name: "Ein Abend an der Theke", meta: "10 Folien · 28.11.", cover: PHOTO_SLIDE },
  { id: "pitch", name: "Pitch Getränkekarte", meta: "9 Folien · 20.11." },
];

/** A deck's title on the well, where it has no cover: at the foot, as the gallery sets it. */
export function DeckTitle({ children }: { children: ReactNode }) {
  return (
    <span className="flex size-full flex-col justify-end p-3 text-sm font-medium text-balance text-fg">
      {children}
    </span>
  );
}

/** A deck's cover as a tile's `preview`: its title slide, or its title on the well. */
export function DeckCover({ deck }: { deck: StoryDeck }) {
  return (
    <MediaFrame src={deck.cover ?? null} alt="" fallback={<DeckTitle>{deck.name}</DeckTitle>} />
  );
}
