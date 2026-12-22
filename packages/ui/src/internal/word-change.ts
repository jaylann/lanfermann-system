/*
 * How the words of a label that changes give way to the next ones inside an `EaseWidth`. The
 * label in the page always says what it says now and is the only one assistive tech reads; what
 * it said before is drawn once more over it, in an `aria-hidden` layer that the width clips and
 * fades like the label, until it has gone. The copies draw their words as generated content, so
 * `textContent` and `innerText` give only the label even then.
 *
 * Three ways are built while Justin picks one (DESIGN.md, „Button word change“):
 *
 * - `shift`: the old words fade where they stand on `leave` (an exit does not travel) and the new
 *   ones rise 4px into place on `settle`, as a step that joins a list does.
 * - `blur`: the old words blur and fade on `leave`, the new ones come into focus on `settle`.
 * - `letters`: what both labels share, a run of two letters or more in the same order, travels
 *   from its old place to its new one on `glide`, the spring the width eases on, so it stays with
 *   the edge that moves. The new words ride along with it as they fade in, so they come in
 *   whole; the old ones fade on `leave` where they stand. Without a run in common the words only
 *   cross-fade where they stand. While it runs, the words are pieces in the layer, one per run
 *   (so kerning and ligatures inside a run stay), and the label itself is unseen; when they have
 *   arrived, the label is shown and the pieces go in the same frame, each standing exactly on its
 *   letters. A label in a script whose letters are shaped by their neighbours or set right to
 *   left cross-fades instead.
 *
 * All of it is CSS transitions between states that classes name (`data-word` on the label and
 * its copies, `data-letter` on the pieces): the script only measures, copies and sets the
 * states. A change that comes while one runs takes everything from where it is seen: the label
 * as it is drawn at that moment leaves from there, and words that come back turn round instead
 * of arriving a second time. Under reduced motion every way is a plain cross-fade: nothing
 * travels and nothing blurs (`--motion-enter-offset` is 0, the blur is `motion-safe:`, and no
 * pieces are cut).
 *
 * It is for labels that change at reading pace. A figure that counts up changes every frame and
 * would start a morph each time; that is `RollingNumber`'s.
 */

/** How the words of a label that changes give way to the next ones. */
export type WordChange = "shift" | "blur" | "letters";

const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

/** The letters of a text as a reader counts them: an „ä“ written with a combining mark is one. */
export function graphemes(text: string): string[] {
  if (!segmenter) return Array.from(text);
  return Array.from(segmenter.segment(text), (part) => part.segment);
}

/**
 * Which letters of `before` are still there in `after`, in order, so no two cross on their way:
 * the longest run the two share, then the same again on either side of it (Ratcliff and
 * Obershelp). A run stays whole where a longest common subsequence would tear it: „laden“ in
 * „Alle laden“ stays „laden“ instead of lending its „l“ to „Alle“. Of two runs as long, the one
 * that ends first in `before`. At worst cubic, for the length of a label.
 */
export function letterPairs(before: readonly string[], after: readonly string[]) {
  const pairs: [number, number][] = [];
  const match = (fromBefore: number, toBefore: number, fromAfter: number, toAfter: number) => {
    const width = toAfter - fromAfter + 1;
    // ending[j + 1]: how long the run is that ends at before[i] and after[fromAfter + j].
    let previous = new Uint16Array(width);
    let ending = new Uint16Array(width);
    let best = 0;
    let bestBefore = 0;
    let bestAfter = 0;
    for (let i = fromBefore; i < toBefore; i++) {
      for (let j = fromAfter; j < toAfter; j++) {
        const length = before[i] === after[j] ? previous[j - fromAfter]! + 1 : 0;
        ending[j - fromAfter + 1] = length;
        if (length > best) {
          best = length;
          bestBefore = i + 1 - length;
          bestAfter = j + 1 - length;
        }
      }
      [previous, ending] = [ending, previous];
    }
    if (best === 0) return;
    match(fromBefore, bestBefore, fromAfter, bestAfter);
    for (let k = 0; k < best; k++) pairs.push([bestBefore + k, bestAfter + k]);
    match(bestBefore + best, toBefore, bestAfter + best, toAfter);
  };
  match(0, before.length, 0, after.length);
  return pairs;
}

/**
 * The letters that travel when a label changes: the pairs of `letterPairs` that stand in a run of
 * at least two letters in both labels, or a symbol. A letter on its own that the two happen to
 * share (the „s“ of „Dieses“ in „Als“) would cross the new word to its place and spell nonsense
 * on the way; it fades instead. So does a single letter at the edge of a run that belongs to a
 * word the run leaves behind: the „e“ of „Alle“ in „e zeigen“ would tear „Alle“ apart. `weight`
 * says what a key is: 0 a space, 1 a letter, 2 a symbol.
 */
export function stayingPairs(
  before: readonly string[],
  after: readonly string[],
  weight: (key: string) => number,
) {
  const pairs = letterPairs(before, after);
  const staying: [number, number][] = [];
  let run: [number, number][] = [];
  const letter = (key: string | undefined) => key !== undefined && weight(key) === 1;
  const sum = (part: [number, number][]) =>
    part.reduce((total, [i]) => total + weight(before[i]!), 0);
  const close = () => {
    const spaces = run.flatMap(([i], k) => (weight(before[i]!) === 0 ? [k] : []));
    let first = 0;
    let last = run.length - 1;
    const opening = spaces[0];
    if (opening !== undefined && opening > 0) {
      const [i, j] = run[0]!;
      const torn = letter(before[i - 1]) || letter(after[j - 1]);
      if (torn && sum(run.slice(0, opening)) < 2) first = opening;
    }
    const closing = spaces.at(-1);
    if (closing !== undefined && closing < last && closing >= first) {
      const [i, j] = run[last]!;
      const torn = letter(before[i + 1]) || letter(after[j + 1]);
      if (torn && sum(run.slice(closing + 1)) < 2) last = closing;
    }
    const kept = run.slice(first, last + 1);
    if (sum(kept) >= 2) staying.push(...kept);
    run = [];
  };
  for (const pair of pairs) {
    const previous = run.at(-1);
    if (previous && (pair[0] !== previous[0] + 1 || pair[1] !== previous[1] + 1)) close();
    run.push(pair);
  }
  close();
  return staying;
}

// --- the page -----------------------------------------------------------------------------------

/**
 * Scripts whose letters are shaped by their neighbours or set right to left (Arabic, the Indic
 * scripts, Thai, …): cut into pieces they would be drawn wrong, so their labels cross-fade.
 */
const SHAPED =
  /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Mongolian}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Thai}\p{Script=Lao}\p{Script=Tibetan}\p{Script=Myanmar}\p{Script=Khmer}]/u;

/** A word that is leaving: the label's copy (`data-word="out"`) in a box laid over the label. */
const LEAVING = "absolute inset-0 flex justify-center gap-[inherit]";

/** The pieces' layer: a point at the label's top and horizontal middle. */
const STAGE = "absolute top-0 left-1/2 size-0";

/**
 * One piece of a morph: a run of letters, or a symbol. `rest` stands where it was seen, `from`
 * waits unseen, `travel` goes to its new place with the width (a new piece riding along fades in
 * on the way), `enter` fades in where it stands, `leave` fades out where it stands.
 */
const PIECE =
  "absolute top-0 left-0 flex whitespace-pre data-[letter=from]:opacity-0 data-[letter=travel]:transition-[opacity,translate] data-[letter=travel]:spring-glide data-[letter=enter]:transition-opacity data-[letter=enter]:spring-settle data-[letter=leave]:opacity-0 data-[letter=leave]:transition-opacity data-[letter=leave]:spring-leave";

/**
 * Draws a copy's words as generated content from `data-word-text`, which neither `textContent`
 * nor `innerText` includes: while the words leave, the button's text is still only its label.
 */
export const WRITTEN = "before:content-[attr(data-word-text)]";

/** What a word looks like at one moment: the values its transitions move. */
type Look = { opacity: string; translate: string; filter: string };

/** The label as it was after its last change: its words, and a copy that draws them. */
type Snapshot = { text: string; copy: HTMLElement };

/** Where something is drawn, from the label's top and horizontal middle, in layout pixels. */
type Spot = { x: number; y: number };

/** CSS properties and their values, which a piece sets on itself. */
type Face = (readonly [string, string])[];

/** One letter or symbol of a label, measured where the label draws it. */
type Glyph = Spot & {
  /** The letter and the elements it stands in: an „e“ in bold is not the „e“ beside it. */
  key: string;
  /** The letter as written; empty for a symbol. */
  text: string;
  /** The stretch of drawn text it stands in: letters of one stretch can be one piece. */
  run: number;
  /** What a piece of it sets so that it looks as it does in the label. */
  face: Face;
  /** The height of the letter as drawn, in layout pixels. */
  height: number;
  /** The element a symbol copies; none for a letter. */
  symbol: Element | null;
};

/** A copy in a morph: a run of letters drawn as one, or a symbol. */
type Piece = {
  /** The glyphs it draws, in order. */
  keys: string[];
  /** Where each glyph stands from the first one. */
  offsets: Spot[];
  /** Where its first glyph stands inside it: what its `translate` leaves out. */
  inset: Spot;
};

/** One glyph of the label a morph heads for: the piece that draws it, and which glyph it is there. */
type Letter = { glyph: Glyph; node: HTMLElement | null; index: number };

/** A morph of letters that runs. */
type Morph = {
  /** The layer of pieces, a point at the label's top and horizontal middle. */
  stage: HTMLElement;
  /** The label it heads for, glyph by glyph, spaces too, so the next change can pair them. */
  letters: Letter[];
  pieces: WeakMap<HTMLElement, Piece>;
};

/**
 * One step of a change: it only reads the page or only writes it. A change is a list of steps
 * that alternate, reading first; a missing step does nothing.
 */
type Step = (() => void) | undefined;

let together: Step[][] | null = null;

/**
 * Takes the changes of every label that changed in this task step by step together: all take
 * their first step, then all their second, and so on, so the page is laid out once per reading
 * step rather than once per label. Putting a copy into the page and reading it back costs about
 * 2ms each time on a page with `:has()` rules; six buttons that each did that on their own held
 * one frame for 150ms. Runs in a microtask, before the frame is drawn.
 */
function inStep(steps: Step[]) {
  if (!together) {
    together = [];
    queueMicrotask(() => {
      const changes = together ?? [];
      together = null;
      const length = Math.max(0, ...changes.map((each) => each.length));
      for (let index = 0; index < length; index++) {
        for (const steps of changes) steps[index]?.();
      }
    });
  }
  together.push(steps);
}

/** The values of a word's transitions as it is drawn now, mid-way or not. */
function lookOf(element: HTMLElement): Look {
  const style = getComputedStyle(element);
  return { opacity: style.opacity, translate: style.translate, filter: style.filter };
}

function setLook(element: HTMLElement, look: Look) {
  element.style.opacity = look.opacity;
  element.style.translate = look.translate;
  element.style.filter = look.filter;
}

function clearLook(element: HTMLElement) {
  element.style.removeProperty("opacity");
  element.style.removeProperty("translate");
  element.style.removeProperty("filter");
}

/** A `translate` as written or computed (`12px 3px`, `12px`, `none`), in pixels. */
function spotOf(translate: string): Spot {
  const [x, y] = translate.split(" ").map((part) => Number.parseFloat(part));
  return { x: Number.isFinite(x) ? x! : 0, y: Number.isFinite(y) ? y! : 0 };
}

/**
 * Makes what was just set the start of a transition: the browser computes the element's style
 * now, so the next change transitions from here instead of from what was there before.
 */
function commit(element: HTMLElement) {
  void getComputedStyle(element).opacity;
}

/** Waits until every one of the animations has ended or was cancelled. */
function settled(animations: Animation[]) {
  return Promise.allSettled(animations.map((animation) => animation.finished));
}

function snapshot(label: HTMLElement): Snapshot {
  const copy = label.cloneNode(true) as HTMLElement;
  copy.removeAttribute("style");
  copy.removeAttribute("data-word");
  return { text: label.textContent ?? "", copy };
}

/**
 * Turns the text of a copy into generated content (`WRITTEN`). Text of white space alone right
 * inside the copy goes: in its flex box it draws nothing, while an element there would take a gap.
 */
function unwritten<T extends Node>(copy: T): T {
  const texts: Text[] = [];
  const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  for (const text of texts) {
    if (text.data.trim() === "") {
      if (text.parentNode === (copy as Node)) text.remove();
      continue;
    }
    const words = document.createElement("span");
    words.className = WRITTEN;
    words.dataset.wordText = text.data;
    text.replaceWith(words);
  }
  return copy;
}

/**
 * How much larger the label is drawn than it is laid out (a button pressed down to its press
 * scale, a page under `zoom`): measured positions are divided by it to be layout pixels again.
 */
function drawnScale(label: HTMLElement) {
  const laid = Number.parseFloat(getComputedStyle(label).width);
  const drawn = label.getBoundingClientRect().width;
  return laid > 0 && drawn > 0 ? drawn / laid : 1;
}

/** The inherited faces a piece takes over from the element its text stood in. */
const FACE = [
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "font-stretch",
  "font-feature-settings",
  "font-variation-settings",
  "font-variant-numeric",
  "font-variant-caps",
  "font-variant-ligatures",
  "font-kerning",
  "letter-spacing",
  "text-transform",
  "text-shadow",
  "color",
] as const;

/** A line through or under text, which is drawn on what an element holds but not inherited. */
const DECORATION = [
  "text-decoration-line",
  "text-decoration-style",
  "text-decoration-color",
  "text-decoration-thickness",
] as const;

function faceOf(style: CSSStyleDeclaration) {
  return FACE.map((name) => [name, style.getPropertyValue(name)] as const);
}

/** The line an element draws on its text, if it draws one. */
function decorationOf(style: CSSStyleDeclaration): Face | null {
  if (style.getPropertyValue("text-decoration-line") === "none") return null;
  return DECORATION.map((name) => [name, style.getPropertyValue(name)] as const);
}

/**
 * The line drawn on the label's text from outside it (a link-like button), which the layer of
 * pieces does not get: it is placed absolutely, and a line does not reach into such a box. Looks
 * up to the first box that a line from further out would not reach into either.
 */
function decorationAbove(label: HTMLElement): Face {
  for (let element = label.parentElement; element; element = element.parentElement) {
    const style = getComputedStyle(element);
    const line = decorationOf(style);
    if (line) return line;
    if (style.display.startsWith("inline-") || /absolute|fixed/.test(style.position)) break;
  }
  return [];
}

/** Whether a colour draws nothing. */
function clear(colour: string) {
  return colour === "transparent" || /[,/]\s*0\)$/.test(colour);
}

/** Whether an element draws a box of its own around its content: a fill, an edge, a padding. */
function boxed(style: CSSStyleDeclaration) {
  return (
    !clear(style.backgroundColor) ||
    style.backgroundImage !== "none" ||
    style.boxShadow !== "none" ||
    ["top", "right", "bottom", "left"].some(
      (side) =>
        Number.parseFloat(style.getPropertyValue(`border-${side}-width`)) > 0 ||
        Number.parseFloat(style.getPropertyValue(`padding-${side}`)) > 0,
    )
  );
}

/** Whether an element cuts what it holds to its box. */
function clips(style: CSSStyleDeclaration) {
  return (
    style.overflowX !== "visible" ||
    style.overflowY !== "visible" ||
    style.clipPath !== "none" ||
    (style.clip !== "" && style.clip !== "auto")
  );
}

/**
 * Every letter and symbol a label draws, measured where it is drawn now. Only reads the page; the
 * pieces are drawn later, from what was read here. Text that is not drawn is left out: a space
 * the line swallowed, hidden text, text for assistive tech only (`sr-only`). An element with a
 * box of its own (a `Badge`, a `Kbd`) or one that cuts its content is a symbol, as an icon is:
 * copied whole, it keeps its fill and edge. `base` is the face the pieces inherit where they are
 * drawn: a piece sets only what differs from it, so pieces in the same face share their style,
 * which keeps putting them into the page cheap. `above` is the line drawn on the label from
 * outside it (`decorationAbove`).
 */
function glyphsOf(label: HTMLElement, base: Face, above: Face): Glyph[] {
  const box = label.getBoundingClientRect();
  const scale = drawnScale(label);
  const middle = box.left + box.width / 2;
  const spot = (rect: DOMRect): Spot => ({
    x: (rect.left - middle) / scale,
    y: (rect.top - box.top) / scale,
  });
  const glyphs: Glyph[] = [];
  const range = document.createRange();
  let run = 0;
  const walk = (parent: Element, style: CSSStyleDeclaration, path: string, outer: Face) => {
    const line = decorationOf(style) ?? outer;
    const face: Face = [
      ...faceOf(style).filter(([, value], index) => base[index]![1] !== value),
      ...line,
    ];
    const shown = style.visibility === "visible";
    for (const node of parent.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        run++;
        if (!shown) continue;
        let at = 0;
        for (const grapheme of graphemes(node.textContent ?? "")) {
          range.setStart(node, at);
          range.setEnd(node, at + grapheme.length);
          at += grapheme.length;
          const rect = range.getBoundingClientRect();
          if (rect.width === 0) {
            run++;
            continue;
          }
          glyphs.push({
            key: `${grapheme}${path}`,
            text: grapheme,
            run,
            face,
            height: rect.height / scale,
            symbol: null,
            ...spot(rect),
          });
        }
        continue;
      }
      if (!(node instanceof Element)) continue;
      const own = getComputedStyle(node);
      if (own.display === "none") continue;
      const nested = `${path}\u0000${node.tagName} ${node.getAttribute("class") ?? ""}`;
      if (own.display === "contents") {
        walk(node, own, nested, line);
        continue;
      }
      const rect = node.getBoundingClientRect();
      const cut = clips(own);
      // Text for assistive tech only: cut down to a pixel.
      if (cut && (rect.width <= 1 || rect.height <= 1)) continue;
      if ((node.textContent ?? "").trim() !== "" && !cut && !boxed(own)) {
        walk(node, own, nested, line);
        continue;
      }
      if (own.visibility !== "visible" || rect.width === 0 || rect.height === 0) continue;
      run++;
      glyphs.push({
        key: `\u0001${node.outerHTML}`,
        text: "",
        run,
        face: [],
        height: rect.height / scale,
        symbol: node,
        ...spot(rect),
      });
      run++;
    }
  };
  walk(label, getComputedStyle(label), "", above);
  return glyphs;
}

/** What a glyph's key is to `stayingPairs`: a space, a letter or a symbol. */
function weightOf(key: string) {
  if (key.startsWith("\u0001")) return 2;
  return (key.split("\u0000")[0] ?? "").trim() === "" ? 0 : 1;
}

/** Whether glyphs draw nothing: spaces only. */
function blank(glyphs: readonly Glyph[]) {
  return glyphs.every((glyph) => weightOf(glyph.key) === 0);
}

/** A piece that draws glyphs of one run as one, or a symbol, in the state it starts in. */
function pieceOf(glyphs: readonly Glyph[], state: string): [HTMLElement, Piece] {
  const node = document.createElement("span");
  const first = glyphs[0]!;
  node.dataset.letter = state;
  if (first.symbol) {
    node.className = PIECE;
    node.append(unwritten(first.symbol.cloneNode(true)));
  } else {
    node.className = `${PIECE} ${WRITTEN}`;
    node.dataset.wordText = glyphs.map((glyph) => glyph.text).join("");
    for (const [name, value] of first.face) node.style.setProperty(name, value);
  }
  return [
    node,
    {
      keys: glyphs.map((glyph) => glyph.key),
      offsets: glyphs.map((glyph) => ({ x: glyph.x - first.x, y: glyph.y - first.y })),
      inset: { x: 0, y: 0 },
    },
  ];
}

/** Where a piece's glyph is drawn when the piece stands at a `translate`. */
function glyphAt(piece: Piece, index: number, at: Spot): Spot {
  const offset = piece.offsets[index] ?? { x: 0, y: 0 };
  return { x: at.x + piece.inset.x + offset.x, y: at.y + piece.inset.y + offset.y };
}

/** Moves a piece so that its first glyph stands on a spot. */
function goTo(node: HTMLElement, piece: Piece, spot: Spot) {
  node.style.translate = `${spot.x - piece.inset.x}px ${spot.y - piece.inset.y}px`;
}

/** A run of glyphs that share their fate: from `first` to `last` of the old or the new label. */
type Stretch = { first: number; last: number };

/** Cuts indices into stretches of neighbours that `together` keeps together. */
function stretches(
  indices: readonly number[],
  together: (before: number, index: number) => boolean,
) {
  const all: Stretch[] = [];
  for (const index of indices) {
    const open = all.at(-1);
    if (open && open.last === index - 1 && together(open.last, index)) open.last = index;
    else all.push({ first: index, last: index });
  }
  return all;
}

/**
 * Watches the label inside an `EaseWidth` and lets its words give way the chosen way whenever
 * they change, from whatever changes them. Returns what stops it. Does nothing where the page
 * cannot animate (a test's DOM), and nothing on load: only a change after this call moves. A
 * change of attributes alone (an icon swapped for one with as many paths) is taken in without
 * moving, so the next change starts from what is drawn.
 */
export function watchWords(label: HTMLElement, layer: HTMLElement, way: WordChange) {
  if (typeof MutationObserver === "undefined" || typeof label.getAnimations !== "function") {
    return () => {};
  }
  let before = snapshot(label);
  let leaving: { text: string; word: HTMLElement; box: HTMLElement }[] = [];
  let morph: Morph | null = null;
  /** Counts the changes, so what ends late knows whether another change came since. */
  let round = 0;
  let stopped = false;

  /** Back to the label alone: every copy gone, the label as it is at rest. */
  const reset = () => {
    layer.replaceChildren();
    leaving = [];
    morph = null;
    clearLook(label);
    delete label.dataset.word;
  };

  /**
   * The words as they were seen leave from there, drawn by a copy over the label, and the label
   * comes in: from where a leaving copy of the same words is seen, or afresh. The pieces of a
   * morph that runs fade where they are seen.
   */
  const crossFade = (old: Snapshot, text: string): Step[] => {
    const at = round;
    const ending = morph;
    morph = null;
    let look: Look | null = null;
    let back: (typeof leaving)[number] | undefined;
    let seen: Look | null = null;
    let gone: (typeof leaving)[number] | null = null;
    const pinned: [HTMLElement, string][] = [];
    return [
      () => {
        look = lookOf(label);
        back = leaving.find((each) => each.text === text);
        seen = back ? lookOf(back.word) : null;
        for (const node of (ending?.stage.children ?? []) as HTMLCollectionOf<HTMLElement>) {
          if (node.dataset.letter !== "leave") {
            pinned.push([node, getComputedStyle(node).translate]);
          }
        }
      },
      () => {
        if (look && Number(look.opacity) > 0) {
          const box = document.createElement("span");
          box.className = LEAVING;
          setLook(old.copy, look);
          box.append(unwritten(old.copy));
          layer.append(box);
          gone = { text: old.text, word: old.copy, box };
          leaving.push(gone);
        }
        if (back) {
          leaving = leaving.filter((each) => each !== back);
          back.box.remove();
        }
        for (const [node, translate] of pinned) {
          node.style.translate = translate;
          node.dataset.letter = "leave";
        }
        label.dataset.word = "from";
        if (seen) setLook(label, seen);
      },
      () => {
        commit(label);
        if (gone) commit(gone.word);
      },
      () => {
        if (gone) {
          gone.word.style.removeProperty("opacity");
          gone.word.style.removeProperty("filter");
          gone.word.dataset.word = "out";
        }
        clearLook(label);
        label.dataset.word = "in";
      },
      () => {
        const word = gone;
        if (word) {
          void settled(word.word.getAnimations()).then(() => {
            if (!leaving.includes(word)) return;
            leaving = leaving.filter((each) => each !== word);
            word.box.remove();
          });
        }
        if (ending) {
          const stage = ending.stage;
          void settled(stage.getAnimations({ subtree: true })).then(() => stage.remove());
        }
        void settled(label.getAnimations()).then(() => {
          if (round === at && !morph) delete label.dataset.word;
        });
      },
    ];
  };

  /**
   * The runs both labels share travel as pieces, the rest fades out and in. A change that comes
   * while a morph runs takes its pieces from where they are seen: a piece that stays whole goes
   * on to its new place, one that is torn apart gives way to new pieces that stand exactly where
   * its parts were seen and look as it did, in the same frame.
   */
  const morphLetters = (old: Snapshot): Step[] => {
    const at = round;
    const current = morph;
    let base: Face = [];
    let above: Face = [];
    let target: Glyph[] = [];
    let was: Glyph[] = [];
    let opacity = "1";
    let probe: HTMLElement | null = null;
    let running: Morph | null = current;
    /** Where every piece of the morph that runs is seen now. */
    const seen = new Map<HTMLElement, { translate: string; opacity: string }>();
    /** The pieces this change draws, and how each starts and goes on. */
    const fresh: {
      node: HTMLElement;
      piece: Piece;
      first: Glyph;
      /** Where its first glyph is seen now, unless it rides along. */
      from?: Spot;
      /** The look it takes over from what it replaces. */
      look?: string;
      goal: "travel" | "leave" | "enter";
      to?: Spot;
      ride?: { before?: number; after?: number; middle: number };
    }[] = [];
    /** Pieces that stay whole and go on to their new place. */
    const going: { node: HTMLElement; to: Spot }[] = [];
    const leavers: HTMLElement[] = [];
    const revived: HTMLElement[] = [];
    const torn = new Set<HTMLElement>();
    let letters: Letter[] = [];
    /** For each glyph of the new label that stays, where it is seen now. */
    const from = new Map<number, Spot>();

    return [
      () => {
        base = faceOf(getComputedStyle(layer));
        above = decorationAbove(label);
        target = glyphsOf(label, base, above);
        opacity = getComputedStyle(label).opacity;
        if (!current) return;
        for (const node of current.stage.children as HTMLCollectionOf<HTMLElement>) {
          const style = getComputedStyle(node);
          seen.set(node, { translate: style.translate, opacity: style.opacity });
        }
      },
      // The old label is measured where it stood: its copy laid out unseen where the leaving
      // words go, which is where the label was drawn (both are centred in the box).
      () => {
        if (current) return;
        probe = document.createElement("span");
        probe.className = LEAVING;
        probe.style.opacity = "0";
        probe.append(old.copy);
        layer.append(probe);
      },
      () => {
        if (probe) was = glyphsOf(old.copy, base, above);
      },
      () => {
        probe?.remove();
        if (!running) {
          const stage = document.createElement("span");
          stage.className = STAGE;
          layer.append(stage);
          running = {
            stage,
            letters: was.map((glyph) => ({ glyph, node: null, index: 0 })),
            pieces: new WeakMap(),
          };
          morph = running;
          label.dataset.word = "hidden";
        }
        const morphing = running;
        const source = morphing.letters;
        /** Where a glyph of the label being left is seen now, and how opaque. */
        const sourceAt = (i: number): [Spot, string] => {
          const letter = source[i]!;
          const node = letter.node;
          const piece = node && morphing.pieces.get(node);
          const look = node && seen.get(node);
          if (!node || !piece || !look) return [letter.glyph, opacity];
          return [glyphAt(piece, letter.index, spotOf(look.translate)), look.opacity];
        };
        const whole = (stretch: Stretch) => {
          const letter = source[stretch.first]!;
          const piece = letter.node && morphing.pieces.get(letter.node);
          return (
            piece !== undefined &&
            piece !== null &&
            letter.index === 0 &&
            stretch.last - stretch.first + 1 === piece.keys.length
          );
        };
        const sameSource = (i: number, k: number) => {
          const a = source[i]!;
          const b = source[k]!;
          return (
            a.node === b.node && (a.node ? b.index === a.index + 1 : a.glyph.run === b.glyph.run)
          );
        };
        const pairs = stayingPairs(
          source.map((letter) => letter.glyph.key),
          target.map((glyph) => glyph.key),
          weightOf,
        );
        const pairOf = new Map(pairs.map(([i, j]) => [j, i]));
        const paired = new Set(pairs.map(([i]) => i));
        letters = target.map((glyph) => ({ glyph, node: null, index: 0 }));
        const assign = (node: HTMLElement | null, first: number, last: number) => {
          for (let j = first; j <= last; j++)
            letters[j] = { glyph: target[j]!, node, index: j - first };
        };

        // What stays: whole pieces go on, the parts of torn ones and the first change's runs
        // get pieces of their own where they are seen.
        const staying = stretches(
          pairs.map(([, j]) => j),
          (j, k) =>
            pairOf.get(k) === pairOf.get(j)! + 1 &&
            target[k]!.run === target[j]!.run &&
            sameSource(pairOf.get(j)!, pairOf.get(k)!),
        );
        for (const { first, last } of staying) {
          const span = { first: pairOf.get(first)!, last: pairOf.get(last)! };
          if (blank(target.slice(first, last + 1))) continue;
          if (whole(span)) {
            const node = source[span.first]!.node!;
            going.push({ node, to: target[first]! });
            assign(node, first, last);
            continue;
          }
          const owner = source[span.first]!.node;
          if (owner) torn.add(owner);
          const [node, piece] = pieceOf(target.slice(first, last + 1), "rest");
          const [spot, look] = sourceAt(span.first);
          fresh.push({
            node,
            piece,
            first: target[first]!,
            from: spot,
            look,
            goal: "travel",
            to: target[first]!,
          });
          assign(node, first, last);
        }

        // What goes: whole pieces fade where they are seen, the parts of torn ones as pieces of
        // their own.
        const gone = stretches(
          source.map((_, i) => i).filter((i) => !paired.has(i)),
          sameSource,
        );
        for (const span of gone) {
          const glyphs = source.slice(span.first, span.last + 1).map((letter) => letter.glyph);
          const owner = source[span.first]!.node;
          if (owner && whole(span)) {
            leavers.push(owner);
            continue;
          }
          if (owner) torn.add(owner);
          if (blank(glyphs)) continue;
          const [node, piece] = pieceOf(glyphs, "rest");
          const [spot, look] = sourceAt(span.first);
          fresh.push({ node, piece, first: glyphs[0]!, from: spot, look, goal: "leave" });
        }

        // What comes: a piece that is still fading out where it has to stand turns round; a new
        // one rides along with the runs that stay beside it, so the new words come in whole and
        // nothing that stays passes through them.
        const stayingAt = pairs.map(([, j]) => j);
        const pieces = morphing.pieces;
        const fading = [...morphing.stage.children] as HTMLElement[];
        const coming = stretches(
          target.map((_, j) => j).filter((j) => !pairOf.has(j)),
          (j, k) => target[k]!.run === target[j]!.run,
        );
        for (const { first, last } of coming) {
          const glyphs = target.slice(first, last + 1);
          if (blank(glyphs)) continue;
          const keys = glyphs.map((glyph) => glyph.key).join("\u0002");
          const back = fading.find((node) => {
            const piece = pieces.get(node);
            const look = seen.get(node);
            if (!piece || !look || node.dataset.letter !== "leave" || revived.includes(node)) {
              return false;
            }
            const spot = glyphAt(piece, 0, spotOf(look.translate));
            return (
              piece.keys.join("\u0002") === keys &&
              Math.abs(spot.x - glyphs[0]!.x) < 0.5 &&
              Math.abs(spot.y - glyphs[0]!.y) < 0.5
            );
          });
          if (back) {
            revived.push(back);
            assign(back, first, last);
            continue;
          }
          const [node, piece] = pieceOf(glyphs, "from");
          const beforeIt = stayingAt.findLast((j) => j < first);
          const afterIt = stayingAt.find((j) => j > last);
          const ride =
            beforeIt === undefined && afterIt === undefined
              ? undefined
              : { before: beforeIt, after: afterIt, middle: (glyphs[0]!.x + glyphs.at(-1)!.x) / 2 };
          fresh.push({
            node,
            piece,
            first: glyphs[0]!,
            from: ride ? undefined : glyphs[0]!,
            goal: ride ? "travel" : "enter",
            to: glyphs[0]!,
            ride,
          });
          assign(node, first, last);
        }

        for (const [j, i] of pairOf) from.set(j, sourceAt(i)[0]);
        for (const { node, piece, look } of fresh) {
          pieces.set(node, piece);
          if (look && look !== "1") node.style.opacity = look;
          morphing.stage.append(node);
        }
      },
      // Where each new piece's first glyph stands inside it.
      () => {
        if (fresh.length === 0) return;
        const origin = running!.stage.getBoundingClientRect();
        const scale = drawnScale(label);
        for (const { node, piece, first } of fresh) {
          const drawn = first.symbol ? (node.firstElementChild ?? node) : node;
          const rect = drawn.getBoundingClientRect();
          piece.inset = {
            x: (rect.left - origin.left) / scale,
            y:
              (rect.top - origin.top) / scale +
              (first.symbol ? 0 : (rect.height / scale - first.height) / 2),
          };
        }
      },
      () => {
        /** How far a glyph that stays still has to go to its new place. */
        const still = (j: number): Spot => {
          const seenAt = from.get(j)!;
          return { x: seenAt.x - target[j]!.x, y: seenAt.y - target[j]!.y };
        };
        for (const entry of fresh) {
          const { ride } = entry;
          if (!ride) {
            goTo(entry.node, entry.piece, entry.from!);
            continue;
          }
          // Between two runs that stay, it goes as far as its place between them says, so the
          // new words there keep their order while the two move apart or together.
          const { before, after, middle } = ride;
          let away: Spot;
          if (before !== undefined && after !== undefined) {
            const left = still(before);
            const right = still(after);
            const span = target[after]!.x - target[before]!.x;
            const share = span > 0 ? (middle - target[before]!.x) / span : 0;
            away = {
              x: left.x + (right.x - left.x) * share,
              y: left.y + (right.y - left.y) * share,
            };
          } else away = still((before ?? after)!);
          goTo(entry.node, entry.piece, { x: entry.first.x + away.x, y: entry.first.y + away.y });
        }
      },
      // What was just placed is where the transitions start.
      () => {
        for (const { node } of fresh) commit(node);
      },
      // Off they go: what stays travels with the width, and the new words with it; without a
      // run to ride along with, a new piece fades in where it stands. A torn piece goes in the
      // frame its parts come in.
      () => {
        const morphing = running!;
        for (const node of torn) node.remove();
        for (const node of leavers) {
          const look = seen.get(node);
          if (look) node.style.translate = look.translate;
          node.dataset.letter = "leave";
        }
        for (const node of revived) node.dataset.letter = "enter";
        for (const { node, to } of going) {
          node.dataset.letter = "travel";
          goTo(node, morphing.pieces.get(node)!, to);
        }
        for (const { node, piece, goal, to } of fresh) {
          node.style.removeProperty("opacity");
          node.dataset.letter = goal;
          if (goal === "travel") goTo(node, piece, to!);
        }
        morphing.letters = letters;
      },
      () => {
        const morphing = running!;
        void settled(morphing.stage.getAnimations({ subtree: true })).then(() => {
          if (round !== at || morph !== morphing) return;
          // Every piece stands on its letters: the label takes over in the same frame.
          morphing.stage.remove();
          morph = null;
          delete label.dataset.word;
        });
      },
    ];
  };

  const changed = () => {
    const old = before;
    before = snapshot(label);
    const text = before.text;
    if (text === old.text) return;
    round++;
    if (label.getClientRects().length === 0) {
      reset();
      return;
    }
    const plain =
      way !== "letters" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      SHAPED.test(text) ||
      SHAPED.test(old.text) ||
      label.closest("[dir=rtl]") !== null;
    const steps = plain ? crossFade(old, text) : morphLetters(old);
    inStep(steps.map((step) => step && (() => !stopped && step())));
  };

  const watch = new MutationObserver((records) => {
    // The label's own states and looks, which are written here.
    const own = records.every(
      (record) =>
        record.target === label &&
        record.type === "attributes" &&
        (record.attributeName === "style" || record.attributeName === "data-word"),
    );
    if (!own) changed();
  });
  watch.observe(label, { childList: true, characterData: true, subtree: true, attributes: true });
  return () => {
    stopped = true;
    watch.disconnect();
    reset();
  };
}
