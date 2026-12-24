import { fitName } from "@/components/attachment/kinds";

import { copyWhole } from "./copy-whole";
import { KeptWidths } from "./kept-widths";

/** One text that is cut to its room: where it is measured, and who is told the cut. */
export type FittedText = {
  text: string;
  /** How many letters before the extension stay after the ellipsis. */
  keep: number;
  /** Its width is the room. */
  room: HTMLElement;
  /**
   * Unseen, in the text's own font, and rendered with the whole text in it: what is written into
   * it is measured by its width.
   */
  probe: HTMLElement;
  /** Takes a cut that is new. Called while others are measured, so it only sets a state. */
  show: (cut: string) => void;
  /** Renders the component again, and calls `fitWaiting` in that commit's layout effects. */
  wake: () => void;
};

/** A text while it is on the page: what it asks for, and what was measured for it. */
export type Member = FittedText & {
  style: CSSStyleDeclaration;
  widths: KeptWidths;
  /** The cut it shows. */
  cut?: string;
};

function show(member: Member, cut: string): void {
  if (cut !== member.cut) member.show(cut);
  member.cut = cut;
}

/** The computed properties a drawn width depends on, besides the text. */
const drawingProperties = [
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "font-stretch",
  "font-variant-caps",
  "font-variant-numeric",
  "font-variant-ligatures",
  "font-feature-settings",
  "font-variation-settings",
  "font-kerning",
  "letter-spacing",
  "word-spacing",
  "text-transform",
];

/**
 * How a text is drawn, as one string a kept width holds for: its computed font and the zoom,
 * which rounds widths anew. A style read, which lays nothing out the way a width read after a
 * write does.
 */
function drawingOf(style: CSSStyleDeclaration): string {
  return JSON.stringify([
    ...drawingProperties.map((name) => style.getPropertyValue(name)),
    window.devicePixelRatio,
  ]);
}

/**
 * Writes a text into a probe, if it is not there yet. Looked up each time, not remembered: a
 * browser that translates the page changes the probe as well.
 *
 * Written into the text that is there. `textContent` puts a new node in its place, and a changed
 * list of children has the browser match the styles of the whole page again (the `:has()` rules of
 * a stylesheet ask for that): 95ms on a long page, against 1ms for a changed text.
 */
function write(probe: HTMLElement, text: string): void {
  if (probe.textContent === text) return;
  const node = probe.firstChild;
  if (node?.nodeName === "#text" && !node.nextSibling) node.nodeValue = text;
  else probe.textContent = text;
}

/**
 * Cuts all these texts with as few layouts as one of them needs alone. A width read after a write
 * lays the page out, so a text that measured itself cost a layout per try and per text, each
 * longer the longer the page is (#548). Here every probe is written, then every probe is read: one
 * layout for all rooms and whole texts, and one for each round of tries (`fitName` starts
 * where the letters' average width puts the cut, so a long path takes two or three).
 *
 * Between two passes a probe holds its whole text, so a pass that knows its cuts already (a column
 * easing open beside a grid of names) writes nothing at all.
 */
export function fitTogether(members: Iterable<Member>): void {
  const all = [...members];
  for (const { probe, text } of all) write(probe, text);

  /** The searches still going on, each with the text whose width it waits for. */
  let open: { member: Member; search: ReturnType<typeof fitName>; asks: string }[] = [];
  /**
   * Runs a search on over the widths that are kept, up to one that has to be measured. `width` is
   * that of the text it asked for last; a new search has asked for none.
   */
  const run = (member: Member, search: ReturnType<typeof fitName>, width = 0) => {
    let step = search.next(width);
    while (!step.done) {
      const kept = member.widths.get(step.value);
      if (kept === undefined) return { member, search, asks: step.value };
      step = search.next(kept);
    }
    show(member, step.value);
    return undefined;
  };

  for (const member of all) {
    const { room, probe, text, keep, style, widths } = member;
    // Not drawn (under `display: none`): nothing can be measured, and a width of 0 must not be
    // kept. The observer reports again once the room has a size.
    if (room.getClientRects().length === 0) {
      show(member, text);
      continue;
    }
    const width = room.clientWidth;
    // The room is the whole text's width where it fits, so the whole text is checked against it as
    // it is; a cut keeps a pixel to spare, since a width is read rounded. The whole text is
    // measured afresh: with no pixel to spare, a width rounded at another place on the page could
    // keep a name cut that fits. The cuts' widths are kept.
    const whole = probe.offsetWidth;
    if (whole <= width) {
      show(member, text);
      continue;
    }
    widths.drawnWith(drawingOf(style));
    widths.set(text, whole);
    const search = run(member, fitName(text, width - 1, keep));
    if (search) open.push(search);
  }

  while (open.length > 0) {
    for (const { member, asks } of open) write(member.probe, asks);
    const going: typeof open = [];
    for (const { member, search, asks } of open) {
      const width = member.probe.offsetWidth;
      member.widths.set(asks, width);
      const next = run(member, search, width);
      if (next) going.push(next);
    }
    open = going;
  }

  for (const { probe, text } of all) write(probe, text);
}

/** Every text on the page, by its room. */
const members = new Map<Element, Member>();
/** Those that came with the commit going on, or changed their text in it. */
const waiting = new Set<Member>();
/** The one of them that was woken, and so calls `fitWaiting`. */
let caller: Member | undefined;
/** Those with a new room, or in a font that has just arrived: fitted in the next frame. */
const refits = new Set<Member>();
let frame = 0;
/** Those first drawn while a font was still on its way. */
const early = new Set<Member>();
let rooms: ResizeObserver | undefined;

/** Takes the members out of a set, so that what is added while they are fitted waits anew. */
function take(set: Set<Member>): Member[] {
  const taken = [...set];
  set.clear();
  return taken;
}

function refit(some: Iterable<Member>): void {
  for (const member of some) refits.add(member);
  // Fitted in the next frame, not while the observer reports it: the cut it renders would be a
  // change of layout inside the report.
  frame ||= requestAnimationFrame(() => {
    frame = 0;
    fitTogether(take(refits));
  });
}

function fontsLoaded(): void {
  for (const member of members.values()) member.widths.clear();
  refit(members.values());
}

/** What is marked of any name is copied whole, also where it runs over many of them. */
const onCopy = () => copyWhole(members.values());

/** Fits what waits; called in the layout effects of the commit that `wake` asked for. */
export function fitWaiting(): void {
  caller = undefined;
  fitTogether(take(waiting));
}

/** Wakes one of those that wait: the last, since a list that goes is taken away from its start. */
function callOne(): void {
  caller = [...waiting].at(-1);
  caller?.wake();
}

/**
 * Keeps a text cut to its room, together with every other on the page; called in a layout effect.
 * Returns what ends it.
 *
 * The first cut has to be there in the first frame that is painted, and no effect knows that it is
 * the last one of its commit. So the texts of a commit only gather here, and one of them is
 * rendered again: React runs that render before the browser paints, after all layout effects of
 * the commit, and its layout effect fits them all. A microtask could be painted after, unless it
 * used `flushSync`, which cancels a view transition React has under way.
 */
export function keepFitted(fitted: FittedText): () => void {
  const member: Member = {
    ...fitted,
    style: getComputedStyle(fitted.probe),
    widths: new KeptWidths(),
  };
  // The web font changes every width while the computed font stays as it was, so its arrival
  // drops the kept widths: the font still on its way when the text is first drawn (`ready`), and
  // a face first asked for later, another weight or subset of letters (`loadingdone`).
  if (members.size === 0) {
    document.fonts?.addEventListener("loadingdone", fontsLoaded);
    // Before the page's own listeners, which may read what is marked.
    document.addEventListener("copy", onCopy, true);
  }
  members.set(member.room, member);
  rooms ??= new ResizeObserver((entries) =>
    refit(entries.flatMap(({ target }) => members.get(target) ?? [])),
  );
  rooms.observe(member.room);
  if (document.fonts && document.fonts.status !== "loaded") {
    if (early.size === 0) {
      void document.fonts.ready.then(() => {
        for (const each of early) each.widths.clear();
        fitTogether(take(early));
      });
    }
    early.add(member);
  }
  waiting.add(member);
  if (!caller) callOne();

  return () => {
    rooms?.unobserve(member.room);
    members.delete(member.room);
    for (const set of [waiting, refits, early]) set.delete(member);
    if (members.size === 0) {
      document.fonts?.removeEventListener("loadingdone", fontsLoaded);
      document.removeEventListener("copy", onCopy, true);
    }
    // It went before it could call (a parent took it away in the same commit): another does.
    if (caller === member) callOne();
  };
}
