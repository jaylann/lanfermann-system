/*
 * How the words of a label that changes give way to the next ones inside an `EaseWidth`. The
 * label in the page always says what it says now and is the only one assistive tech reads; what
 * it said before is drawn once more over it, in an `aria-hidden` layer that the width clips and
 * fades like the label, until it has gone.
 *
 * Three ways are built while Justin picks one (DESIGN.md, „Button resize“):
 *
 * - `shift`: the old words fade where they stand on `leave` (an exit does not travel) and the new
 *   ones rise 4px into place on `settle`, as a step that joins a list does.
 * - `blur`: the old words blur and fade on `leave`, the new ones come into focus on `settle`.
 * - `letters`: what both labels share, a run of two letters or more in the same order, travels
 *   from its old place to its new one on `glide`, the spring the width eases on, so it stays with
 *   the edge that moves. The new letters ride along with it as they fade in, so the new words
 *   come in whole; the old ones fade on `leave` where they stand. Without a run in common the
 *   letters only cross-fade where they stand. While it runs, the letters are copies in the
 *   layer and the label itself is unseen; when they have arrived, the label is shown and the
 *   copies go in the same frame, each standing exactly on its letter.
 *
 * All of it is CSS transitions between states that classes name (`data-word` on the label and
 * its copies, `data-letter` on the copied letters): the script only measures, copies and sets
 * the states. A change that comes while one runs takes everything from where it is seen: the
 * label as it is drawn at that moment leaves from there, and words or letters that come back
 * turn round instead of arriving a second time. Under reduced motion every way is a plain
 * cross-fade: nothing travels and nothing blurs (`--motion-enter-offset` is 0, the blur is
 * `motion-safe:`, and the letters are never copied).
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
 * Which letters of `before` are still there in `after`: the pairs of one longest common
 * subsequence, in order, so no two letters cross on their way. „Vorjahr zeigen“ and „Dieses
 * Jahr zeigen“ keep „ahr zeigen“; the rest fades. Quadratic, for the length of a label.
 */
export function letterPairs(before: readonly string[], after: readonly string[]) {
  const rows = before.length;
  const cols = after.length;
  const width = cols + 1;
  // longest[i * width + j]: the longest run that before[i..] and after[j..] share.
  const longest = new Uint16Array((rows + 1) * width);
  for (let i = rows - 1; i >= 0; i--) {
    for (let j = cols - 1; j >= 0; j--) {
      longest[i * width + j] =
        before[i] === after[j]
          ? longest[(i + 1) * width + j + 1]! + 1
          : Math.max(longest[(i + 1) * width + j]!, longest[i * width + j + 1]!);
    }
  }
  const pairs: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < rows && j < cols) {
    if (before[i] === after[j]) {
      pairs.push([i, j]);
      i++;
      j++;
    } else if (longest[(i + 1) * width + j]! >= longest[i * width + j + 1]!) i++;
    else j++;
  }
  return pairs;
}

/**
 * The letters that travel when a label changes: the pairs of `letterPairs` that stand in a run of
 * at least two letters in both labels, or a symbol. A letter on its own that the two happen to
 * share (the „s“ of „Dieses“ in „Als“) would cross the new word to its place and spell nonsense
 * on the way; it fades instead. `weight` says what a key is: 0 a space, 1 a letter, 2 a symbol.
 */
export function stayingPairs(
  before: readonly string[],
  after: readonly string[],
  weight: (key: string) => number,
) {
  const pairs = letterPairs(before, after);
  const staying: [number, number][] = [];
  let run: [number, number][] = [];
  const close = () => {
    if (run.reduce((sum, [i]) => sum + weight(before[i]!), 0) >= 2) staying.push(...run);
    run = [];
  };
  for (const pair of pairs) {
    const last = run.at(-1);
    if (last && (pair[0] !== last[0] + 1 || pair[1] !== last[1] + 1)) close();
    run.push(pair);
  }
  close();
  return staying;
}

// --- the page -----------------------------------------------------------------------------------

/** A word that is leaving: the label's copy (`data-word="out"`) in a box laid over the label. */
const LEAVING = "absolute inset-0 flex justify-center gap-[inherit]";

/** The letters' layer: a point at the label's top and horizontal middle. */
const LETTERS = "absolute top-0 left-1/2 size-0";

/**
 * One copied letter or symbol. `rest` stands where it was seen, `from` waits unseen, `travel` goes
 * to its new place with the width (a new letter riding along fades in on the way), `enter` fades
 * in where it stands, `leave` fades out where it stands. Under reduced motion the letters are
 * never copied: the label cross-fades instead.
 */
const LETTER =
  "absolute top-0 left-0 flex whitespace-pre data-[letter=from]:opacity-0 data-[letter=travel]:transition-[opacity,translate] data-[letter=travel]:spring-glide data-[letter=enter]:transition-opacity data-[letter=enter]:spring-settle data-[letter=leave]:opacity-0 data-[letter=leave]:transition-opacity data-[letter=leave]:spring-leave";

/** What a word looks like at one moment: the values its transitions move. */
type Look = { opacity: string; translate: string; filter: string };

/** The label as it was after its last change: its words, and a copy that draws them. */
type Snapshot = { text: string; copy: HTMLElement };

/** Where a letter is drawn, from the label's top and horizontal middle, in layout pixels. */
type Spot = { x: number; y: number };

/** One letter or symbol of a label, measured where the label draws it. */
type Glyph = Spot & {
  /** The letter and the elements it stands in: an „e“ in bold is not the „e“ beside it. */
  key: string;
  /** A copy that draws it alone; none for a space, which draws nothing. */
  draw: (() => HTMLElement) | null;
};

/** One letter of the label being morphed to, and its copy in the layer. */
type Letter = { key: string; node: HTMLElement | null };

/** A morph of letters that runs. */
type Morph = {
  /** The layer of copied letters, a point at the label's top and horizontal middle. */
  stage: HTMLElement;
  /** The label it heads for, letter by letter, spaces too, so the next change can pair them. */
  letters: Letter[];
  /** Which letter each copy draws. */
  keys: WeakMap<HTMLElement, string>;
  /** Where each copy's letter stands inside the copy: what its `translate` leaves out. */
  inset: WeakMap<HTMLElement, Spot>;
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
 * How much larger the label is drawn than it is laid out (a button pressed down to its press
 * scale, a page under `zoom`): measured positions are divided by it to be layout pixels again.
 */
function drawnScale(label: HTMLElement) {
  const laid = Number.parseFloat(getComputedStyle(label).width);
  const drawn = label.getBoundingClientRect().width;
  return laid > 0 && drawn > 0 ? drawn / laid : 1;
}

/** The faces a copied letter takes over from the element its text stood in. */
const FACE = [
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "font-stretch",
  "font-feature-settings",
  "font-variation-settings",
  "letter-spacing",
  "color",
] as const;

/** The faces of an element, as `FACE` lists them. */
function faceOf(element: Element) {
  const style = getComputedStyle(element);
  return FACE.map((name) => [name, style.getPropertyValue(name)] as const);
}

/**
 * Every letter and symbol of a label, measured where it is drawn now. Only reads the page; the
 * copies it returns are drawn later, from what was read here. `base` is the face the copies
 * inherit where they are drawn: a letter sets only what differs from it, so copies in the same
 * face share their style, which keeps putting twenty of them into the page cheap.
 */
function glyphsOf(label: HTMLElement, base: ReturnType<typeof faceOf>): Glyph[] {
  const box = label.getBoundingClientRect();
  const scale = drawnScale(label);
  const middle = box.left + box.width / 2;
  const spot = (rect: DOMRect): Spot => ({
    x: (rect.left - middle) / scale,
    y: (rect.top - box.top) / scale,
  });
  const glyphs: Glyph[] = [];
  const range = document.createRange();
  const walk = (parent: Node, path: string) => {
    for (const node of parent.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        const face = node.parentElement
          ? faceOf(node.parentElement).filter(([, value], index) => base[index]![1] !== value)
          : [];
        let at = 0;
        for (const grapheme of graphemes(node.textContent ?? "")) {
          range.setStart(node, at);
          range.setEnd(node, at + grapheme.length);
          at += grapheme.length;
          const draw =
            grapheme.trim() === ""
              ? null
              : () => {
                  const letter = document.createElement("span");
                  letter.textContent = grapheme;
                  for (const [name, value] of face) letter.style.setProperty(name, value);
                  return letter;
                };
          glyphs.push({ key: `${grapheme}${path}`, draw, ...spot(range.getBoundingClientRect()) });
        }
      } else if (node instanceof Element) {
        if ((node.textContent ?? "").trim() !== "") {
          walk(node, `${path}\u0000${node.tagName} ${node.getAttribute("class") ?? ""}`);
          continue;
        }
        // A symbol (an icon): one piece that keeps its place or fades as a whole.
        const symbol = node.cloneNode(true);
        glyphs.push({
          key: `\u0001${node.outerHTML}`,
          draw: () => {
            const holder = document.createElement("span");
            holder.append(symbol.cloneNode(true));
            return holder;
          },
          ...spot(node.getBoundingClientRect()),
        });
      }
    }
  };
  walk(label, "");
  return glyphs;
}

/** What a glyph's key is to `stayingPairs`: a space, a letter or a symbol. */
function weightOf(key: string) {
  if (key.startsWith("\u0001")) return 2;
  return (key.split("\u0000")[0] ?? "").trim() === "" ? 0 : 1;
}

/** Where the letter or symbol a copy draws stands inside it, in layout pixels. */
function insetOf(node: HTMLElement, origin: DOMRect, scale: number): Spot {
  const drawn = node.firstChild;
  let rect: DOMRect;
  if (drawn && drawn.nodeType === Node.TEXT_NODE) {
    const range = document.createRange();
    range.selectNodeContents(drawn);
    rect = range.getBoundingClientRect();
  } else if (drawn instanceof Element) rect = drawn.getBoundingClientRect();
  else rect = node.getBoundingClientRect();
  return { x: (rect.left - origin.left) / scale, y: (rect.top - origin.top) / scale };
}

/** Moves a copy so that its letter stands on a spot. */
function goTo(morph: Morph, node: HTMLElement, spot: Spot) {
  const inset = morph.inset.get(node) ?? { x: 0, y: 0 };
  node.style.translate = `${spot.x - inset.x}px ${spot.y - inset.y}px`;
}

/** Whether a copy stands, or is headed, where a letter has to stand. */
function standsAt(morph: Morph, node: HTMLElement, spot: Spot) {
  const inset = morph.inset.get(node);
  const at = spotOf(node.style.translate);
  return (
    inset !== undefined &&
    Math.abs(at.x + inset.x - spot.x) < 0.5 &&
    Math.abs(at.y + inset.y - spot.y) < 0.5
  );
}

/**
 * Watches the label inside an `EaseWidth` and lets its words give way the chosen way whenever
 * they change, from whatever changes them. Returns what stops it. Does nothing where the page
 * cannot animate (a test's DOM), and nothing on load: only a change after this call moves.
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
   * comes in: from where a leaving copy of the same words is seen, or afresh.
   */
  const crossFade = (old: Snapshot, text: string): Step[] => {
    const at = round;
    let look: Look | null = null;
    let back: (typeof leaving)[number] | undefined;
    let seen: Look | null = null;
    let gone: (typeof leaving)[number] | null = null;
    return [
      () => {
        look = lookOf(label);
        back = leaving.find((each) => each.text === text);
        seen = back ? lookOf(back.word) : null;
      },
      () => {
        if (look && Number(look.opacity) > 0) {
          const box = document.createElement("span");
          box.className = LEAVING;
          setLook(old.copy, look);
          box.append(old.copy);
          layer.append(box);
          gone = { text: old.text, word: old.copy, box };
          leaving.push(gone);
        }
        if (back) {
          leaving = leaving.filter((each) => each !== back);
          back.box.remove();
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
        void settled(label.getAnimations()).then(() => {
          if (round === at && !morph) delete label.dataset.word;
        });
      },
    ];
  };

  /** The letters both labels share travel, the others fade out and in. */
  const morphLetters = (old: Snapshot): Step[] => {
    const at = round;
    let current = morph;
    let target: Glyph[] = [];
    let was: Glyph[] = [];
    let base: ReturnType<typeof faceOf> = [];
    let probe: HTMLElement | null = null;
    const seenAt = new Map<HTMLElement, string>();
    /** New copies, and the glyph each first stands on. */
    const placed: { node: HTMLElement; glyph: Glyph }[] = [];
    const back = new Set<HTMLElement>();
    const leavers: HTMLElement[] = [];
    /**
     * For a new copy, the letters that stay on either side of it (their indices in the new
     * label), which it rides along with.
     */
    const rides = new Map<HTMLElement, { before?: number; after?: number }>();
    let letters: Letter[] = [];

    const copy = (morph: Morph, glyph: Glyph, state: string) => {
      const node = glyph.draw!();
      node.className = LETTER;
      node.dataset.letter = state;
      morph.keys.set(node, glyph.key);
      morph.stage.append(node);
      placed.push({ node, glyph });
      return node;
    };

    return [
      // Where the new label's letters stand, and where every copy of a morph that runs is seen.
      () => {
        base = faceOf(layer);
        target = glyphsOf(label, base);
        if (!current) return;
        for (const node of current.stage.children as HTMLCollectionOf<HTMLElement>) {
          seenAt.set(node, getComputedStyle(node).translate);
        }
      },
      // The old label is measured where it stood: its copy laid out unseen where the leaving
      // words go, which is where the label was drawn (both are centred in the box).
      () => {
        if (current) return;
        probe = document.createElement("span");
        probe.className = LEAVING;
        old.copy.style.visibility = "hidden";
        probe.append(old.copy);
        layer.append(probe);
      },
      () => {
        if (probe) was = glyphsOf(old.copy, base);
      },
      // The copies: on the old label's letters (the label goes in the same frame), and new ones
      // where the new letters will stand.
      () => {
        probe?.remove();
        if (!current) {
          const stage = document.createElement("span");
          stage.className = LETTERS;
          layer.append(stage);
          const started: Morph = { stage, letters: [], keys: new WeakMap(), inset: new WeakMap() };
          started.letters = was.map((glyph) => ({
            key: glyph.key,
            node: glyph.draw ? copy(started, glyph, "rest") : null,
          }));
          current = started;
          morph = started;
          label.dataset.word = "hidden";
        }
        const running = current;
        const pairs = stayingPairs(
          running.letters.map((letter) => letter.key),
          target.map((glyph) => glyph.key),
          weightOf,
        );
        letters = target.map((glyph) => ({ key: glyph.key, node: null }));
        for (const [i, j] of pairs) letters[j]!.node = running.letters[i]!.node;
        const kept = new Set(letters.map((letter) => letter.node));
        const staying = pairs.filter(([i]) => running.letters[i]!.node).map(([, j]) => j);
        // A letter that is still fading out where a new one has to stand turns round.
        const copies = [...running.stage.children] as HTMLElement[];
        target.forEach((glyph, index) => {
          if (letters[index]!.node || !glyph.draw) return;
          const node = copies.find(
            (each) =>
              each.dataset.letter === "leave" &&
              !back.has(each) &&
              running.keys.get(each) === glyph.key &&
              standsAt(running, each, glyph),
          );
          if (node) {
            letters[index]!.node = node;
            back.add(node);
            kept.add(node);
            return;
          }
          const fresh = copy(running, glyph, "from");
          letters[index]!.node = fresh;
          // It rides along with the letters that stay beside it, so the new words come in
          // whole and the letters that stay never pass through a new one.
          const before = staying.findLast((each) => each < index);
          const after = staying.find((each) => each > index);
          if (before !== undefined || after !== undefined) rides.set(fresh, { before, after });
        });
        // The others fade where they are seen now (a copy of the old label only once it has
        // been drawn where it stands, below).
        for (const node of copies) {
          if (kept.has(node) || node.dataset.letter === "leave") continue;
          const seen = seenAt.get(node);
          if (seen) node.style.translate = seen;
          leavers.push(node);
        }
      },
      () => {
        if (!current || placed.length === 0) return;
        const origin = current.stage.getBoundingClientRect();
        const scale = drawnScale(label);
        for (const { node } of placed) current.inset.set(node, insetOf(node, origin, scale));
      },
      () => {
        const running = current!;
        const fromAt = new Map(placed.map(({ node, glyph }) => [node, glyph as Spot]));
        /** Where a copy is seen now. */
        const seen = (node: HTMLElement): Spot => {
          const placedAt = fromAt.get(node);
          if (placedAt && node.dataset.letter === "rest") return placedAt;
          const at = spotOf(seenAt.get(node) ?? node.style.translate);
          const inset = running.inset.get(node) ?? { x: 0, y: 0 };
          return { x: at.x + inset.x, y: at.y + inset.y };
        };
        /** How far a letter that stays still has to go to its new place. */
        const still = (index: number): Spot => {
          const from = seen(letters[index]!.node!);
          const to = target[index]!;
          return { x: from.x - to.x, y: from.y - to.y };
        };
        for (const { node, glyph } of placed) {
          const ride = rides.get(node);
          if (!ride) {
            goTo(running, node, glyph);
            continue;
          }
          // Between two letters that stay, it goes as far as its place between them says, so
          // the new letters there keep their order while the two move apart or together.
          const { before, after } = ride;
          let away: Spot;
          if (before !== undefined && after !== undefined) {
            const left = still(before);
            const right = still(after);
            const span = target[after]!.x - target[before]!.x;
            const share = span > 0 ? (glyph.x - target[before]!.x) / span : 0;
            away = {
              x: left.x + (right.x - left.x) * share,
              y: left.y + (right.y - left.y) * share,
            };
          } else away = still((before ?? after)!);
          goTo(running, node, { x: glyph.x + away.x, y: glyph.y + away.y });
        }
      },
      // What was just placed is where the transitions start.
      () => {
        for (const { node } of placed) commit(node);
      },
      // Off they go: the letters that stay travel with the width, and the new ones with them;
      // without a letter to ride along with, a new one fades in where it stands.
      () => {
        const running = current!;
        for (const node of leavers) node.dataset.letter = "leave";
        letters.forEach((letter, index) => {
          const node = letter.node;
          if (!node) return;
          if (back.has(node) || (node.dataset.letter === "from" && !rides.has(node))) {
            node.dataset.letter = "enter";
          } else {
            node.dataset.letter = "travel";
            goTo(running, node, target[index]!);
          }
        });
        running.letters = letters;
      },
      () => {
        const running = current!;
        void settled(running.stage.getAnimations({ subtree: true })).then(() => {
          if (round !== at || morph !== running) return;
          // Every copy stands on its letter: the label takes over in the same frame.
          running.stage.remove();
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
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const steps = morph || (way === "letters" && !still) ? morphLetters(old) : crossFade(old, text);
    inStep(steps.map((step) => step && (() => !stopped && step())));
  };

  const watch = new MutationObserver(changed);
  watch.observe(label, { childList: true, characterData: true, subtree: true });
  return () => {
    stopped = true;
    watch.disconnect();
    reset();
  };
}
