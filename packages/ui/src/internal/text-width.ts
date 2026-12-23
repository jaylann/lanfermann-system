/**
 * How wide a line of Sofia Sans is, from the font's own advance widths, so that a server can lay
 * out words nothing has measured. In hundredths of the font size, at weight 500 (400 is never
 * wider by more than a hundredth). Digits are the proportional ones, not `tabular-nums`.
 *
 * Pure and server-safe. Internal.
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
  [72, "w…"],
  [74, "–"],
  [77, "M"],
  [85, "m"],
  [86, "W"],
  [94, "%"],
];

const ADVANCE = new Map(ADVANCES.flatMap(([width, chars]) => [...chars].map((c) => [c, width])));

/** The width of `text` in px at `size` px, up to a px on the generous side. */
export function textWidth(text: string, size: number): number {
  let sum = 0;
  // A letter it does not know is taken as a wide one: of a font for another script, or a sign.
  for (const char of text) sum += ADVANCE.get(char) ?? 100;
  return Math.ceil((sum * size) / 100);
}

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
