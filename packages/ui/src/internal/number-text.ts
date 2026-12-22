/**
 * Reads the point and the comma of a typed number, ahead of Base UI's own parsing. Base UI takes
 * the mark a locale groups thousands with as nothing but that, wherever it stands: "1.5" in a
 * German field is 15, "1,5" in an English one too. Here a mark that cannot group is the decimal
 * mark, and the text handed on says so ("1,5"); all the rest of the reading stays Base UI's.
 */

import { numberFormatter } from "@/lib/format";

/** The two marks of a locale that writes numbers with a point and a comma. */
export type NumberMarks = {
  group: "." | ",";
  decimal: "." | ",";
  /** How many digits stand between two group marks: three, or two in India. */
  between: number;
};

/**
 * How the field's locale and format write numbers, or `null` where a point and a comma are not
 * both in use (French and Swiss numbers). There Base UI reads the text as it is: a point in a
 * French number is a decimal mark, but a comma in a Swiss one ends it ("1,5" is 1).
 */
export function numberMarks(
  locale: Intl.LocalesArgument,
  format: Intl.NumberFormatOptions | undefined,
): NumberMarks | null {
  // Left out, it is the runtime's locale, as for Base UI, and not the kit's German.
  const own = locale ?? [];
  const parts = numberFormatter(own, {
    ...format,
    notation: "standard",
    useGrouping: true,
  }).formatToParts(1234567);
  const group = parts.find((part) => part.type === "group")?.value;
  const decimal = numberFormatter(own)
    .formatToParts(1.5)
    .find((part) => part.type === "decimal")?.value;
  const between = parts.filter((part) => part.type === "integer")[1]?.value.length ?? 3;
  if (group === "." && decimal === ",") return { group, decimal, between };
  if (group === "," && decimal === ".") return { group, decimal, between };
  return null;
}

/** A number within the text: digits and marks, not the point of a unit („Std.“) beside it. */
const NUMBER = /(?:(?<![\p{L}\d])[.,])?\d[\d.,]*/gu;

/**
 * The text as Base UI should read it, or `null` where its marks add up to no number ("1.5.0", a
 * date). The last mark is the decimal one unless exactly three digits follow it and, where it
 * stands alone, one to three lead it, the first of them not a zero: "1.500" stays what it is in
 * German, "0.125" and "1234.567" are decimals. A number written the other language's way
 * ("1,234.56") is turned round whole. Every mark keeps its place, so the text keeps its length.
 */
export function readMarks(text: string, marks: NumberMarks): string | null {
  let readable = true;
  const read = text.replace(NUMBER, (number) => {
    const turned = readNumber(number, marks);
    readable &&= turned !== null;
    return turned ?? number;
  });
  return readable ? read : null;
}

/** The digits a first group mark may stand behind. */
const LEADS_GROUPS = /^[1-9]\d{0,2}$/;

function readNumber(number: string, { group, decimal, between }: NumberMarks): string | null {
  const digits = number.split(/[.,]/);
  const signs = number.match(/[.,]/g) ?? [];
  const last = signs.at(-1);
  if (last === undefined) return number;
  const inner = signs.slice(0, -1);
  const grouped = digits.slice(1, -1);
  // What stands before the last mark is grouped by one and the same mark, or not at all.
  if (inner.some((sign) => sign !== inner[0])) return null;
  if (grouped.some((run) => run.length !== 3 && run.length !== between)) return null;
  const lead = digits[0] ?? "";
  if (inner.length > 0 && lead === "") return null;

  const end = digits.at(-1) ?? "";
  const groups =
    lead !== "" &&
    (last === group
      ? // Nothing behind it yet: still open, and no digit is read wrong by it.
        end === "" ||
        (end.length === 3 && (inner.length > 0 ? inner[0] === group : LEADS_GROUPS.test(lead)))
      : // One comma is the decimal mark of a German field; two are another language's groups.
        end.length === 3 && inner[0] === last);
  return [lead, ...grouped.map((run) => group + run), (groups ? group : decimal) + end].join("");
}

/** One change of a field's text. */
export type NumberEdit = {
  after: string;
  /** Where the caret stands in `after`. */
  caret: number;
  /** What was put in, up to the caret; `null` where the text is new as a whole. */
  inserted: string | null;
  /** Whether the field wrote the text before the change itself, so its group marks are its own. */
  formatted: boolean;
};

/** What the field shows after a change, where its caret goes, and what Base UI reads. */
export type NumberReading = { shown: string; caret: number; read: string };

/**
 * Takes a change in: `null` for one that puts in a mark no number has, which is then not taken,
 * as a letter is not.
 *
 * The group marks a field has written go with the first change: they were right for the number
 * before it. One digit off "1.500" leaves "150" and not "1.50", which would read as one and a
 * half. When the field is left, it groups the number again. Marks someone typed stay, until a
 * digit taken or put in among them leaves no number; then they go as well.
 */
export function takeEdit(edit: NumberEdit, marks: NumberMarks): NumberReading | null {
  const { after, caret, inserted, formatted } = edit;
  const whole = { shown: after, caret };
  const taken =
    formatted && inserted !== null ? withoutGroups(whole, inserted.length, marks) : whole;
  const read = readMarks(taken.shown, marks);
  if (read !== null) return { ...taken, read };
  if (inserted === null || /[.,]/.test(inserted)) return null;
  const plain = withoutGroups(taken, 0, marks);
  return { ...plain, read: readMarks(plain.shown, marks) ?? plain.shown };
}

/** The text without its group marks, but for the last `typed` characters before the caret. */
function withoutGroups(
  { shown, caret }: { shown: string; caret: number },
  typed: number,
  marks: NumberMarks,
): { shown: string; caret: number } {
  // A mark after a letter is the point of a unit („Std.“).
  const plain = (text: string) =>
    text.replace(/(?<!\p{L})[.,]/gu, (mark) => (mark === marks.group ? "" : mark));
  const head = plain(shown.slice(0, caret - typed)) + shown.slice(caret - typed, caret);
  return { shown: head + plain(shown.slice(caret)), caret: head.length };
}
