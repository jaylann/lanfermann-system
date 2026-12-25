import type { ReactNode } from "react";

import { drawn } from "@/internal/drawn";
import { textWidth, wrapped } from "@/internal/text-width";

import { isDense, type LaneView, type NoteView } from "./across-view";

/**
 * How much room the words of a `FunnelRiver` across take, by the letters: nothing in it is measured,
 * so it stands as it will be before a script runs. How high words are says where a stream leads to
 * them, how wide they are how far apart the falls are and when the river turns. The rows and columns
 * themselves grow with the words, so in another font a stream moves, not a word.
 */

/** The sizes of type in the figure, in px. */
export const TYPE = { count: 20, loss: 16, text: 13.5, small: 12 } as const;

/** A count is `tabular-nums`, each digit as wide as an O. In a name that is a px too much. */
const level = (text: string) => text.replace(/\d/g, "O");

/** As wide as a text is, in px. What is no plain text is taken for a short one. */
export function textWide(text: ReactNode, size: number = TYPE.text): number {
  if (typeof text !== "string") return drawn(text) ? 64 : 0;
  return textWidth(level(text), size);
}

const wordsOf = (text: string) => text.split(/ +/);
export const longestWord = (text: string, size: number = TYPE.text) =>
  Math.max(...wordsOf(text).map((word) => textWide(word, size)));
/** The longest word of a line that may be no plain text, which is taken for a short one. */
export const longestOf = (line: ReactNode, size: number = TYPE.text) =>
  typeof line === "string" ? longestWord(line, size) : textWide(line, size);
const longestSmall = (line: ReactNode) => longestOf(line, TYPE.small);

/** How many lines a text takes in a column so wide. A word that is longer than a line is broken. */
export function linesOf(text: string, room: number, size: number = TYPE.text): number {
  const lines = wrapped(level(text), size, room);
  return lines ? lines.length : Math.ceil((textWide(text, size) + room / 4) / room);
}

/** So wide is the sign that stands before the name of what somebody has to look at. */
const signWide = ({ tone }: Pick<LaneView, "tone">) => (tone ? 22 : 0);

/** The widest line of a name and what is under it. */
export const nameWide = ({ of, tone, remark, apart }: LaneView) =>
  Math.max(
    textWide(of?.name) + signWide({ tone }),
    textWide(remark, TYPE.small),
    textWide(apart, TYPE.small),
  );
/** How wide the words in the place of a count get before they wrap, in px: the figure's `max-w-32`. */
const WORD = 128;
/** A count, and under a door's what share of it went on. */
export const countWide = ({ count, isWord, kept }: LaneView) =>
  Math.max(
    isWord ? Math.min(WORD, textWide(count)) : textWide(count),
    typeof kept === "string" ? textWide(kept, TYPE.small) + 14 : 0,
  );

/** How high a line of a name is, and a small one under it. */
const [LINE, SMALL] = [20, 16];
/**
 * As high as the words beside a stream are, with so much room for the name: its lines, and the small
 * ones under it or under its count (`under`), whichever are more.
 */
export function wordsHigh(lane: LaneView, room: number, under: number): number {
  const small = [lane.remark, lane.apart].filter((line) => drawn(line)).length;
  const lines = Math.max(
    linesOf(lane.of?.name ?? "", room - signWide(lane)),
    lane.isWord && typeof lane.count === "string" ? linesOf(lane.count, WORD) : 1,
  );
  return lines * LINE + Math.max(small, under) * SMALL;
}

/**
 * As wide as a loss's words need: its reason on one line where there are few steps, on two where
 * there are many. The last of a column has whatever room is left beside it.
 */
export function lossWide({ of, count, tone }: LaneView, steps: number): number {
  const name = of?.name ?? "";
  const whole = textWide(name);
  const line = isDense(steps) ? whole / 2 + 8 : Math.min(whole, steps > 3 ? 104 : 136);
  const words = Math.max(longestWord(name), line);
  return Math.ceil(Math.max(44, words + 4, textWide(count, TYPE.loss) + signWide({ tone }) + 6));
}

// In the closer form (`across-close.tsx`).

/** The longest word of a name, with the sign before it, and of the small lines under it. */
export const longestIn = ({
  of,
  tone,
  remark,
  apart,
}: Pick<LaneView, "of"> & Partial<Pick<LaneView, "tone" | "remark" | "apart">>) =>
  Math.max(
    longestWord(of?.name ?? "") + signWide({ tone }),
    longestSmall(remark),
    longestSmall(apart),
  );

/** The longest word under a step's count: of what is said there, or of the mark before it. */
export const noteWide = ({ words, mark }: NoteView) =>
  Math.max(longestSmall(words), mark ? longestWord(`${mark.label}:`, TYPE.small) : 0);

/** As wide as a loss's words need there: how many and why in one text, on two lines or three. */
export function dropWide({ of, count, tone, remark }: LaneView): number {
  const first = signWide({ tone }) + textWide(count) + 4;
  const line = Math.min(136, (first + textWide(of?.name)) / 2 + 10);
  const word = Math.max(longestWord(of?.name ?? ""), longestSmall(remark));
  return Math.ceil(Math.max(44, first, word + 4, line));
}

/** The line under a name there: its count, and beside it a door's share or what a part brings. */
export function stackedWide({ count, isWord, kept, figure }: LaneView): number {
  const own = isWord ? Math.min(WORD, textWide(count)) : textWide(count);
  // What is no plain text, a hidden amount for one, is a short one here as well, in small type.
  const worth = typeof figure === "string" ? textWide(figure, TYPE.small) : drawn(figure) ? 56 : 0;
  const beside = typeof kept === "string" ? textWide(kept, TYPE.small) + 14 : worth;
  return own + (beside && beside + 6);
}

/** As high as such words are: the name, that line, and the small ones under it. */
export function stackHigh(lane: LaneView, room: number): number {
  const small = [lane.apart, lane.remark].map((line) =>
    typeof line === "string" ? linesOf(line, room, TYPE.small) : drawn(line) ? 1 : 0,
  );
  const lines = linesOf(lane.of?.name ?? "", room - signWide(lane)) + 1;
  return lines * LINE + (small[0]! + small[1]!) * SMALL;
}
