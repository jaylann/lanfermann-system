/**
 * How wide words are, told from their letters, so that a server can lay out words nothing has
 * measured. Take `textWidth`, `wrapped` and `lineCount` where the typeface is the one that is drawn
 * and a px more or less is no harm; take `textWidthAtMost`, `linesIn` and `roomFor` where two texts must never
 * touch, also in the face the typeface falls back to (`type.css`) or in another script. Where the
 * browser can size a box to its words, let it.
 *
 * Pure and server-safe. Internal.
 */

/**
 * The font's own advance widths of Sofia Sans, in hundredths of the font size, at weight 500 (400 is
 * never wider by more than a hundredth). Digits are the proportional ones, not `tabular-nums`. Of
 * other alphabets it has the letters in use that are wider than `AT_MOST` takes them for.
 */
const ADVANCES: readonly (readonly [number, string])[] = [
  [11, "\u202f"],
  [19, "'"],
  [21, " \u00a0"],
  [24, "!,.:ijlíï’‘"],
  [25, ";·"],
  [26, "I"],
  [27, "()[]J"],
  [34, '"'],
  [36, "r"],
  [37, "f"],
  [38, "/"],
  [39, "t°"],
  [41, "„“"],
  [46, "1"],
  [47, "sz"],
  [48, "?L"],
  [49, "-x"],
  [50, "akvyäàáâå«»"],
  [51, "F"],
  [52, "cegéèêëç"],
  [53, "5"],
  [54, "27ETYbdopquöüóôúûø"],
  [55, "34PZß"],
  [56, "Xhnñ"],
  [57, "6ASÄ"],
  [58, "08B"],
  [59, "9V"],
  [60, "+=#<>K−×"],
  [61, "R"],
  [63, "€$£¥"],
  [64, "CD"],
  [65, "OQUÖÜ"],
  [66, "GHN"],
  [67, "&"],
  [71, "жф"],
  [72, "w…ŵ"],
  [73, "ы"],
  [74, "–юљ"],
  [75, "Ή"],
  [77, "MМΜφψ"],
  [78, "æωώ"],
  [80, "Ψ"],
  [81, "Φ"],
  [82, "њЫ"],
  [83, "ш"],
  [84, "œÆтщФ"],
  [85, "m"],
  [86, "WŴ"],
  [87, "ЖЉ"],
  [88, "ŒЮ"],
  [89, "Ш"],
  [90, "Щ"],
  [94, "%"],
  [97, "Њ"],
];

const ADVANCE = new Map(ADVANCES.flatMap(([width, chars]) => [...chars].map((c) => [c, width])));

/** A letter without an advance of its own is as wide as it is at the most; a sign is a wide one. */
function unknownWidth(char: string): number {
  const most = widthAtMost(char);
  return most === 0 || /\p{L}/u.test(char) ? 100 * most : 100;
}

/** The width of `text` in px at `size` px, up to a px on the generous side. */
export function textWidth(text: string, size: number): number {
  let sum = 0;
  for (const char of text) sum += ADVANCE.get(char) ?? unknownWidth(char);
  return Math.ceil((sum * size) / 100);
}

/** What to give `textWidth` for a text set in `tabular-nums`: each digit is as wide as a "€". */
export const tabular = (text: string): string => text.replace(/\d/g, "€");

/** The lines `text` takes when it may be `room` px wide, or null where a word alone is wider. */
export function wrapped(text: string, size: number, room: number): string[] | null {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    if (textWidth(word, size) > room) return null;
    const last = lines.at(-1);
    if (last !== undefined && textWidth(`${last} ${word}`, size) <= room)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** On how many lines `text` stands in `room` px. A word wider than that goes on in the next line. */
export function lineCount(text: string, size: number, room: number): number {
  let lines = 1;
  let line = "";
  for (const word of text.split(" ")) {
    const longer = line === "" ? word : `${line} ${word}`;
    if (textWidth(longer, size) <= room) {
      line = longer;
      continue;
    }
    if (line !== "") lines++;
    lines += Math.ceil(textWidth(word, size) / room) - 1;
    line = word;
  }
  return lines;
}

/**
 * The most a letter takes, in shares of the font's size: as wide as in the wider of the typeface and
 * the face it falls back to. The first that holds a letter counts; a figure is a tabular one.
 */
const AT_MOST: readonly [letters: RegExp, width: number][] = [
  // The sign that makes an emoji of the one before it, which alone counts as less.
  [/\ufe0f/u, 0.6],
  // A mark on the letter before it, and what is not seen in the middle of a line.
  [/[\p{Mn}\u00ad\u200b-\u200f]/u, 0],
  [/[mw]/u, 0.86],
  [/[ijlIJ.,:;!|'’‘·\s]/u, 0.29],
  [/[frt()[\]/„“”"\-‐]/u, 0.4],
  [/[ckLsvxyz]/u, 0.52],
  [/[a-zß-öø-ÿ\d?+−–$€]/u, 0.61],
  [/[MW%—…]/u, 0.97],
  [
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Emoji_Presentation}]/u,
    1.1,
  ],
  [/[\p{Lu}&]/u, 0.74],
];
const OTHER_AT_MOST = 0.66;

/** Kept by letter: a plot asks for the same few thousands of times. */
const widths = new Map<string, number>();
function widthAtMost(letter: string): number {
  let width = widths.get(letter);
  if (width === undefined) {
    width = AT_MOST.find(([letters]) => letters.test(letter))?.[1] ?? OTHER_AT_MOST;
    widths.set(letter, width);
  }
  return width;
}

/** The most `text` takes on one line in px at `size` px: an upper bound, some of it to spare. */
export function textWidthAtMost(text: string, size: number): number {
  let width = 0;
  for (const letter of text) width += widthAtMost(letter);
  return width * size;
}

/** What stays together when a text breaks: a hyphen with what stands before it. */
export const wordsIn = (text: string) =>
  text.split(/\s+|(?<=\p{L}-)(?=\p{L})/u).filter((word) => word !== "");

/**
 * On how many lines a text stands in `room` px, at the most: broken between its words as a browser
 * does, and inside a word only where that word alone is wider than the room.
 */
export function linesIn(text: string, size: number, room: number): number {
  if (!(room > 0)) return Infinity;
  const space = textWidthAtMost(" ", size);
  let lines = 1;
  let used = 0;
  for (const word of wordsIn(text)) {
    const width = textWidthAtMost(word, size);
    const from = used === 0 ? 0 : used + space;
    if (from + width <= room) {
      used = from + width;
      continue;
    }
    if (used > 0) lines++;
    // A little is lost at each break inside a word.
    const rows = Math.ceil(width / Math.max(size, room - size));
    if (width > room) lines += rows - 1;
    used = width > room ? room : width;
  }
  return lines;
}

/**
 * The least room, up to `most` px, in which a text stands on `lines` lines or fewer with every word
 * whole; else `most`.
 */
export function roomFor(text: string, size: number, lines: number, most: number): number {
  const whole = Math.ceil(textWidthAtMost(text, size));
  const longest = Math.ceil(
    Math.max(0, ...wordsIn(text).map((word) => textWidthAtMost(word, size))),
  );
  const least = Math.max(longest, Math.ceil(whole / lines));
  for (let room = least; room < Math.min(most, whole); room += 2)
    if (linesIn(text, size, room) <= lines) return room;
  return Math.min(most, whole);
}
