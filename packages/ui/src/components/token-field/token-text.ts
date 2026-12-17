/**
 * The pure parts of a `TokenField`: a value split into text and tokens, the field's content read
 * back as that value, string offsets to points in the content and back, and the options the
 * trigger's list offers, filtered and ranked. Nothing here touches the document: the content is
 * read through `TreeNode`, which a DOM node is and a test can build from plain objects.
 */

/** A piece of a value: text as typed, or one token as its raw text. */
export type TokenSegment = { kind: "text"; text: string } | { kind: "token"; raw: string };

/**
 * The caller's pattern as one that finds every match: global, never sticky. A copy, so the
 * caller's `lastIndex` is never moved.
 */
export function globalPattern(pattern: RegExp): RegExp {
  const flags = pattern.flags.replace(/[gy]/g, "");
  return new RegExp(pattern.source, `${flags}g`);
}

/**
 * Splits a value into text and tokens: every match of `pattern` that `isToken` accepts is a
 * token, the rest is text. Neighbouring text is one segment; an empty match is never a token.
 */
export function splitTokens(
  value: string,
  pattern: RegExp,
  isToken: (raw: string) => boolean,
): TokenSegment[] {
  const segments: TokenSegment[] = [];
  let text = "";
  let from = 0;
  // `matchAll` steps past an empty match by a whole code point with the `u` and `v` flags; a
  // step of one unit would land inside a surrogate pair, where the engine steps back, forever.
  for (const match of value.matchAll(globalPattern(pattern))) {
    const raw = match[0];
    if (raw === "") continue;
    if (!isToken(raw)) continue;
    text += value.slice(from, match.index);
    if (text !== "") segments.push({ kind: "text", text });
    text = "";
    segments.push({ kind: "token", raw });
    from = match.index + raw.length;
  }
  text += value.slice(from);
  if (text !== "") segments.push({ kind: "text", text });
  return segments;
}

/** Where each token of a value stands: `[start, end)` in the string. */
export function tokenRanges(segments: readonly TokenSegment[]): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  let at = 0;
  for (const segment of segments) {
    const length = segment.kind === "text" ? segment.text.length : segment.raw.length;
    if (segment.kind === "token") ranges.push([at, at + length]);
    at += length;
  }
  return ranges;
}

/**
 * What a node of the field's content has to offer to be read: a DOM `Node` has all of it. An
 * element's attributes are read with `getAttribute`.
 */
export type TreeNode = {
  readonly nodeType: number;
  readonly nodeName: string;
  readonly nodeValue: string | null;
  readonly childNodes: ArrayLike<TreeNode>;
  getAttribute?: (name: string) => string | null;
};

const ELEMENT = 1;
const TEXT = 3;

/** Elements that start a line of their own. The field never makes them; a browser might. */
const BLOCKS = new Set(["DIV", "P", "LI", "BLOCKQUOTE", "PRE", "H1", "H2", "H3", "H4", "H5", "H6"]);

/** The attribute that marks an element as one token; its value is the token's raw text. */
export const TOKEN_ATTRIBUTE = "data-token";

/**
 * A zero-width space beside a token where no text is: before one that starts a line, after one
 * that ends it or stands before another. No browser lets the caret stand before an element that
 * cannot be edited at a line's start, and Safari types nowhere after one at a line's end; this
 * gives the caret a character to stand beside. It is read as nothing, so one typed by hand is
 * dropped from the value too.
 */
export const ANCHOR = "\u200b";

/** The raw text of a token element, or `null` for anything else. */
export function tokenOf(node: TreeNode): string | null {
  if (node.nodeType !== ELEMENT) return null;
  return node.getAttribute?.(TOKEN_ATTRIBUTE) ?? null;
}

/** A point in the content: a child index of an element, or a character index of a text. */
export type TreePoint = { container: TreeNode; offset: number };

/**
 * One piece of what the content says, in order. `break` is a line break: a `<br>`, a line feed
 * inside a text, or the edge between two blocks. `start` is where it begins in the value.
 */
type Piece =
  | { kind: "text"; node: TreeNode; from: number; text: string; start: number }
  | { kind: "token"; node: TreeNode; parent: TreeNode; index: number; raw: string; start: number }
  | {
      kind: "break";
      /** Where the break stands: before `index` in `parent`, or at `char` in a text node. */
      at: TreePoint;
      /** The point just after it. */
      after: TreePoint;
      /** It ends its block, so nothing shows after it: the browser draws no line for it. */
      ignored: boolean;
      start: number;
    };

/** A point the reader asked about, and the value offset found for it. */
type Probe = { point: TreePoint; found: number | null };

/**
 * Reads the field's content in order. A `<br>` or a line feed that ends its block draws no line
 * (a browser keeps one there so the caret can stand on an empty last line), so it is read as
 * nothing: content that ends in two breaks says one. A block that follows content starts a line.
 * `probe`, when given, is a point whose value offset is found on the way.
 */
function readPieces(root: TreeNode, probe?: Probe): Piece[] {
  const pieces: Piece[] = [];
  let length = 0;
  // A block ended and something may follow it on a line of its own.
  let pendingBlockBreak: TreePoint | null = null;

  const record = (offset: number) => {
    if (probe && probe.found === null) probe.found = offset;
  };
  const flushBlockBreak = () => {
    if (pendingBlockBreak === null) return;
    pieces.push({
      kind: "break",
      at: pendingBlockBreak,
      after: pendingBlockBreak,
      ignored: false,
      start: length,
    });
    length += 1;
    pendingBlockBreak = null;
  };
  const containsPoint = (node: TreeNode, point: TreePoint): boolean => {
    if (node === point.container) return true;
    for (let i = 0; i < node.childNodes.length; i++) {
      const child = node.childNodes[i];
      if (child && containsPoint(child, point)) return true;
    }
    return false;
  };

  const walk = (node: TreeNode) => {
    const children = node.childNodes;
    for (let index = 0; index <= children.length; index++) {
      if (probe && probe.point.container === node && probe.point.offset === index) {
        record(length);
      }
      const child = index < children.length ? children[index] : undefined;
      if (child === undefined) continue;
      if (child.nodeType === TEXT) {
        const text = child.nodeValue ?? "";
        const probeHere =
          probe && probe.point.container === child ? Math.min(probe.point.offset, text.length) : -1;
        let from = 0;
        let read = false;
        for (let i = 0; i <= text.length; i++) {
          if (i === probeHere) {
            // A point in a text stands on that text's line, after a block's pending break.
            if (text.length > 0) flushBlockBreak();
            record(length + (i - from));
          }
          const character = text[i];
          if (i === text.length || character === "\n" || character === ANCHOR) {
            if (i > from) {
              flushBlockBreak();
              pieces.push({
                kind: "text",
                node: child,
                from,
                text: text.slice(from, i),
                start: length,
              });
              length += i - from;
              read = true;
            }
            if (character === "\n") {
              flushBlockBreak();
              pieces.push({
                kind: "break",
                at: { container: child, offset: i },
                after: { container: child, offset: i + 1 },
                ignored: false,
                start: length,
              });
              length += 1;
              read = true;
            }
            from = i + 1;
          }
        }
        if (!read && text !== "") {
          // Anchors only: nothing to read, but a place for the caret, after them, on a line
          // they hold open.
          flushBlockBreak();
          pieces.push({ kind: "text", node: child, from: text.length, text: "", start: length });
        }
        continue;
      }
      if (child.nodeType !== ELEMENT) continue;
      const raw = tokenOf(child);
      if (raw !== null) {
        flushBlockBreak();
        if (probe && containsPoint(child, probe.point)) record(length);
        pieces.push({ kind: "token", node: child, parent: node, index, raw, start: length });
        length += raw.length;
        continue;
      }
      if (child.nodeName === "BR") {
        flushBlockBreak();
        pieces.push({
          kind: "break",
          at: { container: node, offset: index },
          after: { container: node, offset: index + 1 },
          ignored: false,
          start: length,
        });
        length += 1;
        continue;
      }
      if (BLOCKS.has(child.nodeName)) {
        // A block after content starts a new line; one at the very start does not.
        if (pendingBlockBreak === null && pieces.length > 0) {
          pendingBlockBreak = { container: node, offset: index };
        }
        flushBlockBreak();
        const start = pieces.length;
        walk(child);
        endBlock(start);
        pendingBlockBreak = { container: node, offset: index + 1 };
        continue;
      }
      // Any other element (a span a browser wrapped text in) is read through.
      walk(child);
    }
  };

  /** The last break of a block draws no line: it is kept, but read as nothing. */
  const endBlock = (blockStart: number) => {
    const last = pieces[pieces.length - 1];
    if (pieces.length > blockStart && last?.kind === "break") last.ignored = true;
  };

  walk(root);
  endBlock(0);
  // A probe at the very end, after everything.
  record(length);

  // Each ignored break took a character while reading: give it back, to the pieces after it and
  // to the probe where it stood after one.
  const found = probe?.found ?? null;
  let shift = 0;
  let probeShift = 0;
  for (const piece of pieces) {
    const readStart = piece.start;
    piece.start -= shift;
    if (piece.kind === "break" && piece.ignored) {
      shift += 1;
      if (found !== null && readStart < found) probeShift += 1;
    }
  }
  if (probe && found !== null) probe.found = found - probeShift;
  return pieces;
}

/** The value the content says: text, a `\n` per line break, every token as its raw text. */
export function readValue(root: TreeNode): string {
  let value = "";
  for (const piece of readPieces(root)) {
    switch (piece.kind) {
      case "text":
        value += piece.text;
        break;
      case "token":
        value += piece.raw;
        break;
      case "break":
        if (!piece.ignored) value += "\n";
        break;
      default: {
        const never: never = piece;
        return never;
      }
    }
  }
  return value;
}

/**
 * The value offset of a point in the content. A point inside a token counts as before it; a
 * point after the content's last, unseen break counts as the end.
 */
export function offsetOf(root: TreeNode, point: TreePoint): number {
  const probe: Probe = { point, found: null };
  const pieces = readPieces(root, probe);
  const length = valueLength(pieces);
  return Math.min(probe.found ?? length, length);
}

function valueLength(pieces: readonly Piece[]): number {
  let length = 0;
  for (const piece of pieces) {
    if (piece.kind === "text") length += piece.text.length;
    else if (piece.kind === "token") length += piece.raw.length;
    else if (!piece.ignored) length += 1;
  }
  return length;
}

/**
 * The point in the content where a value offset stands, for the caret. Inside a text it is a
 * character of that text; beside a token or a break it is a child index, so the caret stands
 * beside the token, never in it. An offset inside a token goes to the token's end. The end of
 * the value is before the content's unseen last break, on the last line that shows.
 */
export function pointAt(root: TreeNode, offset: number): TreePoint {
  const pieces = readPieces(root);
  for (const [index, piece] of pieces.entries()) {
    switch (piece.kind) {
      case "text":
        if (offset >= piece.start && offset <= piece.start + piece.text.length) {
          return { container: piece.node, offset: piece.from + (offset - piece.start) };
        }
        break;
      case "token": {
        const end = piece.start + piece.raw.length;
        if (offset === piece.start) return { container: piece.parent, offset: piece.index };
        // Right after it, a text that follows takes the caret: a place in a text is one every
        // browser types at.
        const next = pieces[index + 1];
        if (offset === end && next?.kind === "text" && next.start === end) break;
        if (offset > piece.start && offset <= end) {
          return { container: piece.parent, offset: piece.index + 1 };
        }
        break;
      }
      case "break":
        if (offset === piece.start) return piece.at;
        if (!piece.ignored && offset === piece.start + 1) {
          // After a break is the start of the next line: let the next piece say where, unless
          // nothing follows.
          const next = pieces[index + 1];
          if (next === undefined) return piece.after;
        }
        break;
      default: {
        const never: never = piece;
        return never;
      }
    }
  }
  return { container: root, offset: root.childNodes.length };
}

/** Where the content's token elements stand in its value: `[start, end)` each. */
export function chipRanges(root: TreeNode): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  for (const piece of readPieces(root)) {
    if (piece.kind === "token") ranges.push([piece.start, piece.start + piece.raw.length]);
  }
  return ranges;
}

/**
 * Where an anchor is missing: before a token that starts a line, or after one with no text
 * after it (at a line's end, or before another token).
 */
export type MissingAnchor = { token: TreeNode; side: "before" | "after" };

/**
 * The tokens that start or end a line with no anchor beside them there, so the caret could not
 * stand before or after them in every browser. Only the content's own children: the field keeps
 * its content flat.
 */
export function missingAnchors(root: TreeNode): MissingAnchor[] {
  const found: MissingAnchor[] = [];
  const children = Array.from({ length: root.childNodes.length }, (_, i) => root.childNodes[i]);
  let lineStart = true;
  let anchored = false;
  children.forEach((child, index) => {
    if (!child) return;
    if (child.nodeType === TEXT) {
      const text = child.nodeValue ?? "";
      const read = text.replaceAll(ANCHOR, "");
      if (read !== "") lineStart = read.endsWith("\n");
      if (text !== "") anchored = text.endsWith(ANCHOR);
      return;
    }
    if (child.nodeName === "BR") {
      lineStart = true;
      anchored = false;
      return;
    }
    if (tokenOf(child) !== null) {
      if (lineStart && !anchored) found.push({ token: child, side: "before" });
      const next = children[index + 1];
      const nextText = next?.nodeType === TEXT ? (next.nodeValue ?? "") : null;
      // No text right after it: the end of a line, or another token.
      const bare =
        next === undefined ||
        next.nodeName === "BR" ||
        tokenOf(next) !== null ||
        (nextText !== null && (nextText === "" || nextText.startsWith("\n")));
      if (bare) found.push({ token: child, side: "after" });
    }
    lineStart = false;
    anchored = false;
  });
  return found;
}

/** Whether the content holds only what the field makes: text, `<br>` and token elements. */
export function isPlainContent(root: TreeNode): boolean {
  for (let i = 0; i < root.childNodes.length; i++) {
    const child = root.childNodes[i];
    if (!child) continue;
    if (child.nodeType === TEXT) continue;
    if (child.nodeType !== ELEMENT) return false;
    if (child.nodeName === "BR" || tokenOf(child) !== null) continue;
    return false;
  }
  return true;
}

/**
 * The query of the trigger's list: what was typed after the trigger at `start`, up to the caret.
 * `null` once the list has no reason to stay open: the caret went before the trigger or the
 * trigger is gone, a space or a line break was typed, or a token stands in the query.
 */
export function triggerQuery(
  value: string,
  start: number,
  caret: number,
  trigger: string,
  tokens: ReadonlyArray<readonly [number, number]>,
): string | null {
  if (caret <= start || value.slice(start, start + trigger.length) !== trigger) return null;
  if (caret < start + trigger.length) return null;
  const query = value.slice(start + trigger.length, caret);
  if (/\s/.test(query)) return null;
  if (tokens.some(([from, to]) => from < caret && to > start)) return null;
  return query;
}

/**
 * Whether the trigger just typed, ending at `caret`, opens the list: it stands at the start of
 * the value or after white space.
 */
export function opensList(value: string, caret: number, trigger: string): boolean {
  const start = caret - trigger.length;
  if (start < 0 || value.slice(start, caret) !== trigger) return false;
  return start === 0 || /\s/.test(value[start - 1] ?? "");
}

/** Text as it is compared: no case, no accents, „ß“ as „ss“. */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ß/g, "ss");
}

/** Where a word starts: after a space, a dot, a dash, an underscore, a slash or an arrow. */
const WORD_START = /[\s._\-/›>:]/;

function startsAWord(text: string, query: string): boolean {
  for (let at = text.indexOf(query); at !== -1; at = text.indexOf(query, at + 1)) {
    if (at === 0 || WORD_START.test(text[at - 1] ?? "")) return true;
  }
  return false;
}

/** How an option is found by its words; what the list reads of it. */
export type RankedOption = {
  value: string;
  label: string;
  group?: string;
  keywords?: readonly string[];
};

/**
 * How well an option answers a query, lower is better, or `null` where it does not. Its label
 * beginning with the query is best, then a word of the label, then the label holding it; then
 * the same for its group and keywords; last its raw value holding it.
 */
export function rankOption(option: RankedOption, query: string): number | null {
  const wanted = fold(query);
  if (wanted === "") return 0;
  const label = fold(option.label);
  if (label.startsWith(wanted)) return 0;
  if (startsAWord(label, wanted)) return 1;
  if (label.includes(wanted)) return 2;
  const others = [option.group ?? "", ...(option.keywords ?? [])].map(fold);
  if (others.some((other) => other.startsWith(wanted) || startsAWord(other, wanted))) return 3;
  if (others.some((other) => other.includes(wanted))) return 4;
  if (fold(option.value).includes(wanted)) return 5;
  return null;
}

/** The options of one group, as the list shows them. `group` is `undefined` for those without. */
export type OptionGroup<Option> = { group: string | undefined; options: Option[] };

/**
 * The options that answer a query, under their groups: the best match first, the group that
 * holds it first. An empty query keeps every option, in the caller's order, each group where its
 * first option stood.
 */
export function filterOptions<Option extends RankedOption>(
  options: readonly Option[],
  query: string,
): Array<OptionGroup<Option>> {
  const found: Array<{ option: Option; rank: number; order: number }> = [];
  options.forEach((option, order) => {
    const rank = rankOption(option, query);
    if (rank !== null) found.push({ option, rank, order });
  });
  found.sort((a, b) => a.rank - b.rank || a.order - b.order);
  const groups = new Map<string | undefined, OptionGroup<Option>>();
  for (const { option } of found) {
    const key = option.group;
    let group = groups.get(key);
    if (group === undefined) {
      group = { group: key, options: [] };
      groups.set(key, group);
    }
    group.options.push(option);
  }
  return [...groups.values()];
}

/**
 * What can still go in under a limit: all of it, or as much as fits. A token that does not fit
 * whole is left out with everything after it, and text is cut between characters, never inside
 * one that takes two units (an emoji).
 */
export function fitSegments(segments: readonly TokenSegment[], room: number): TokenSegment[] {
  const fitted: TokenSegment[] = [];
  let left = room;
  for (const segment of segments) {
    if (segment.kind === "token") {
      if (segment.raw.length > left) break;
      fitted.push(segment);
      left -= segment.raw.length;
      continue;
    }
    if (segment.text.length <= left) {
      fitted.push(segment);
      left -= segment.text.length;
      continue;
    }
    let cut = Math.max(0, left);
    const code = segment.text.charCodeAt(cut - 1);
    // The cut would leave the first half of a pair behind.
    if (cut > 0 && code >= 0xd800 && code <= 0xdbff) cut -= 1;
    if (cut > 0) fitted.push({ kind: "text", text: segment.text.slice(0, cut) });
    break;
  }
  return fitted;
}

/** The text of segments, tokens as their raw text. */
export function joinSegments(segments: readonly TokenSegment[]): string {
  return segments.map((segment) => (segment.kind === "text" ? segment.text : segment.raw)).join("");
}

/** Text as a value of one line keeps it: every line break, with the spaces around it, a space. */
export function oneLine(text: string): string {
  return text.replace(/[^\S\n\r]*(?:\r\n|[\r\n\u2028\u2029])+[^\S\n\r]*/g, " ");
}

/** Line breaks as the value holds them: `\n` only. */
export function plainBreaks(text: string): string {
  return text.replace(/\r\n?|[\u2028\u2029]/g, "\n");
}
