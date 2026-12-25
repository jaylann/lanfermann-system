/**
 * What the elements of some built modules may carry (slots, attributes, classes), read from their
 * text, and whether a selector could meet one of them.
 */
import { splitAt } from "./css-atoms.ts";
import { type BuiltFile, stringsOf } from "./lost-classes.ts";

/** What one file writes. */
type Written = {
  /** Its strings, as the running script has them. */
  strings: Set<string>;
  /** The names put together from pieces (`${slot}-title`), as what they may come to. */
  patterns: RegExp[];
  /** How the custom properties begin whose end is put in: `--lf-series-` of `${n}`. */
  stems: string[];
};

/** What some modules write, together and each for itself. */
export type Carried = Written & {
  files: Written[];
  classes: Set<string>;
  /** Everything in one text, for what stands inside a string. */
  text: string;
};

function readFile(file: BuiltFile): Written {
  const { whole, composed } = stringsOf(file);
  // Pieces of a name, not of a sentence or of a list of classes.
  const names = composed.filter(
    (pieces) => pieces.some((piece) => /[\w-]{3}/.test(piece)) && !/[^\w-]/.test(pieces.join("")),
  );
  return {
    strings: new Set(whole),
    patterns: names.map((pieces) => new RegExp(`^${pieces.join("([\\w-]+)")}$`)),
    stems: composed.flatMap((pieces) =>
      pieces.slice(0, -1).flatMap((piece) => /--[\w-]+-$/.exec(piece) ?? []),
    ),
  };
}

/** What `files` write; `classes` are those Tailwind finds in them. */
export function carriedBy(files: BuiltFile[], classes: string[]): Carried {
  const written = files.map(readFile);
  const strings = new Set(written.flatMap((each) => [...each.strings]));
  return {
    files: written,
    strings,
    patterns: written.flatMap(({ patterns }) => patterns),
    stems: written.flatMap(({ stems }) => stems),
    classes: new Set(classes),
    text: [...strings].join("\n"),
  };
}

const writes = ({ strings, patterns }: Written, name: string): boolean =>
  strings.has(name) || patterns.some((pattern) => pattern.test(name));

/**
 * Whether an element of `own` may have a slot. Its name is written whole, or put together: then
 * its pieces are written here, and it is not the whole name of a slot that another module has.
 */
function hasSlot(value: string, operator: string, own: Carried, all: Carried): boolean {
  if (operator) return own.text.includes(value);
  if (all.strings.has(value)) return own.strings.has(value);
  return own.patterns.some((pattern) => {
    const pieces = pattern.exec(value)?.slice(1);
    return pieces !== undefined && pieces.every((piece) => own.strings.has(piece));
  });
}

/**
 * Whether only modules beside `own` give an element this attribute, or this value of it. A value is
 * looked for in the file that writes the attribute: one that `own` hands over from another file is
 * taken for the others' when a file of theirs has both.
 */
function isOthers(attribute: string, value: string | undefined, own: Carried, all: Carried) {
  if (writes(all, attribute) && !writes(own, attribute)) return true;
  if (!value) return false;
  const inOneFile = ({ files }: Carried) =>
    files.some((file) => writes(file, attribute) && writes(file, value));
  return inOneFile(all) && !inOneFile(own);
}

/** The end of the bracket that opens at `open`. */
function closing(text: string, open: number): number {
  let depth = 0;
  for (let index = open; index < text.length; index++) {
    if (text[index] === "\\") index++;
    else if (text[index] === "(") depth++;
    else if (text[index] === ")" && --depth === 0) return index;
  }
  return text.length;
}

/** What a selector asks of an element: a function of selectors, an attribute, a class. */
const ASKED =
  /:(is|where|has|not)\(|\[([\w-]+)(?:([~|^$*]?)=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?[^\]]*\]|\.((?:\\.|[\w-])+)/g;

/**
 * Whether a selector could meet an element of `own`, some of the modules in `all`. Said on the
 * safe side: an attribute or a class that no module writes may come from Base UI, from the page or
 * from the reader's mode, so it rules nothing out; one that only other modules write does.
 */
export function mayMeet(selector: string, own: Carried, all: Carried): boolean {
  const asked = new RegExp(ASKED);
  for (let match = asked.exec(selector); match; match = asked.exec(selector)) {
    const [, pseudo, attribute, operator = "", double, single, bare, className] = match;
    const value = double ?? single ?? bare;
    if (pseudo) {
      const open = match.index + match[0].length - 1;
      const close = closing(selector, open);
      const list = splitAt(selector.slice(open + 1, close), ",");
      if (pseudo !== "not" && !list.some((each) => mayMeet(each, own, all))) return false;
      asked.lastIndex = close + 1;
    } else if (attribute === "data-slot") {
      if (value !== undefined && !hasSlot(value, operator, own, all)) return false;
    } else if (attribute) {
      if (isOthers(attribute, value, own, all)) return false;
    } else if (className) {
      const name = className.replaceAll(/\\(.)/g, "$1");
      if (all.classes.has(name) && !own.classes.has(name)) return false;
    }
  }
  return true;
}
