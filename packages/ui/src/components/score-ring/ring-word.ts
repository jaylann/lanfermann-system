import { textWidth } from "@/internal/text-width";

/** The letters a word in a ring is set in, the larger first: their class, size and line, in px. */
const LETTERS = [
  { className: "text-sm leading-4", size: 13.5, line: 16 },
  // The floor of the type scale: nothing here is smaller.
  { className: "text-xs leading-3.5", size: 12, line: 14 },
] as const;

/** From the middle of a line of letters to their top or foot, as a share of their size. */
const HALF = 0.36;
/** What the words keep clear of the ring's line, in px. */
const CLEAR = 1;

/**
 * The letters in which `text`, each word on a line of its own, stands inside a circle of `radius`
 * px and touches it nowhere; null where even the smallest have no room. Told from the letters, so a
 * server draws what the browser does.
 */
export function ringLetters(text: string, radius: number): string | null {
  const words = text.trim().split(" ");
  const fits = ({ size, line }: (typeof LETTERS)[number]) =>
    words.every((word, index) => {
      const middle = Math.abs(index - (words.length - 1) / 2) * line;
      return Math.hypot(textWidth(word, size) / 2, middle + HALF * size) <= radius - CLEAR;
    });
  return LETTERS.find(fits)?.className ?? null;
}
