import { lettersOf, splitName } from "@/components/attachment/kinds";

/** The way a text is written, or `undefined` where it has letters of both ways, or none. */
type Way = "ltr" | "rtl" | undefined;

/** A text in the two parts a style sheet can cut it with: the start gives way, the end stays. */
export type SplitText = {
  start: string;
  /** Empty where no end can stand apart: the text is then cut at its end. */
  end: string;
  /** The way the two follow each other; that of the place the text stands in where it is open. */
  way: Way;
  /** The way the start is written, so that it is cut at its own end. */
  startWay: Way;
};

/** The blocks of Hebrew, Arabic and the other scripts written from right to left. */
const RIGHT_TO_LEFT =
  /[\u0590-\u08ff\u200f\ufb1d-\ufdff\ufe70-\ufefc\u{10800}-\u{10fff}\u{1e800}-\u{1efff}]/u;

/** The ways of a text's letters, one per letter. Digits and signs have none of their own. */
function waysOf(text: string): Way[] {
  return (text.match(/\p{L}/gu) ?? []).map((letter) =>
    RIGHT_TO_LEFT.test(letter) ? "rtl" : "ltr",
  );
}

/** The one way all these letters are written. */
function oneWay(ways: Way[]): Way {
  return ways.every((way) => way === ways[0]) ? ways[0] : undefined;
}

/**
 * The text as it is cut before it can be measured, with the end `fitName` keeps: the extension and
 * the last `keep` letters before it. White space is as a line draws it (runs as one space, none at
 * the edges), since the two parts keep theirs: a space at the seam would be lost otherwise.
 *
 * Two boxes stand in one order, and a text of both ways does not: "…bst" of a Latin name in a
 * Hebrew line stands in the middle of it. There an end stands apart only where the way changes
 * just before it, as before the „.pdf“ of a Hebrew name.
 */
export function splitText(text: string, keep: number): SplitText {
  const drawn = text.replace(/[ \t\n\r\f]+/g, " ").replace(/^ | $/g, "");
  const { stem, end: extension } = splitName(drawn);
  const ways = waysOf(drawn);
  const way = oneWay(ways);
  if (way || ways.length === 0) {
    const letters = lettersOf(stem);
    const tail = Math.min(keep, Math.max(0, letters.length - 1));
    const seam = letters.length - tail;
    return {
      start: letters.slice(0, seam).join(""),
      end: letters.slice(seam).join("") + extension,
      way,
      startWay: way,
    };
  }
  // An extension of digits alone has no way of its own: it goes along with what is before it.
  const extensionWay = waysOf(extension)[0];
  const turns = extensionWay !== undefined && extensionWay !== waysOf(stem).at(-1);
  const start = turns ? stem : drawn;
  return { start, end: turns ? extension : "", way: undefined, startWay: oneWay(waysOf(start)) };
}

/**
 * A text cut by `fitName` in what stands before its ellipsis, what is left out and what stands after
 * it; `null` where nothing is cut. An ellipsis of the text's own can stand in either part, so the
 * one that was put in is where the text begins and ends as the cut does. A cut of another text (the
 * last one's, in the render before the new one is measured) has no such place, and is `null` too.
 */
export function cutParts(
  text: string,
  cut: string,
): { start: string; left: string; end: string } | null {
  if (cut === text) return null;
  for (let at = cut.indexOf("…"); at !== -1; at = cut.indexOf("…", at + 1)) {
    const start = cut.slice(0, at);
    const end = cut.slice(at + 1);
    if (start.length + end.length > text.length) return null;
    if (text.startsWith(start) && text.endsWith(end)) {
      return { start, left: text.slice(start.length, text.length - end.length), end };
    }
  }
  return null;
}
