import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fitName } from "@/components/attachment/kinds";

import { type FittedText, fitTogether, fitWaiting, keepFitted, type Member } from "./fit-together";
import { KeptWidths } from "./kept-widths";

/** The drawn width of a text: a unit a letter and two for a wide one, so cuts differ by letter. */
const drawn = (text: string) =>
  Array.from(text).reduce((width, letter) => width + (/[mwMW_]/.test(letter) ? 2 : 1), 0);

/** The page: a width read after a write lays it out. Counts both. */
const page = { layouts: 0, writes: 0, dirty: true };
const read = <T>(value: T) => {
  if (page.dirty) page.layouts++;
  page.dirty = false;
  return value;
};

/** A name on that page, in a room so many units wide; `null` stands for `display: none`. */
type FakeName = {
  width: number | null;
  measured: (text: string) => number;
  font: string;
  shown: string;
  fits: number;
  woken: number;
  fitted: FittedText;
};

function fakeName(text: string, width: number | null): FakeName {
  let holds = text;
  const node = {
    nodeName: "#text",
    nextSibling: null,
    set nodeValue(next: string) {
      holds = next;
      page.dirty = true;
      page.writes++;
    },
  };
  const room = {
    getClientRects: () => read(fake.width === null ? [] : [{}]),
    get clientWidth() {
      return read(fake.width ?? 0);
    },
  };
  const probe = {
    firstChild: node,
    get textContent() {
      return holds;
    },
    get offsetWidth() {
      return read(fake.width === null ? 0 : fake.measured(holds));
    },
    style: { getPropertyValue: () => fake.font },
  };
  const fake: FakeName = {
    width,
    measured: drawn,
    font: "14px Inter",
    shown: "",
    fits: 0,
    woken: 0,
    fitted: {
      text,
      keep: 3,
      room: room as unknown as HTMLElement,
      probe: probe as unknown as HTMLElement,
      show: (cut) => {
        fake.shown = cut;
        fake.fits++;
      },
      wake: () => {
        fake.woken++;
      },
    },
  };
  return fake;
}

/** It as `fitTogether` takes it. */
const memberOf = ({ fitted }: FakeName): Member => ({
  ...fitted,
  style: fitted.probe.style,
  widths: new KeptWidths(),
});

/** A cut worked out one text and one width at a time. */
function cutAlone(text: string, room: number, keep = 3): string {
  if (drawn(text) <= room) return text;
  const search = fitName(text, room - 1, keep);
  let step = search.next(0);
  while (!step.done) step = search.next(drawn(step.value));
  return step.value;
}

const NAMES = [
  "Angebot_Kowalski_Herbst.pdf",
  "Backstube_Ofen_Nahaufnahme_bearbeitet_final.jpg",
  "Seminarplan_Wintersemester_2026_Gruppe_B.pdf",
  "LIESMICH",
  "Urlaub-📷📷📷📷.zip",
  "",
];

beforeEach(() => {
  Object.assign(page, { layouts: 0, writes: 0, dirty: true });
  vi.stubGlobal("window", { devicePixelRatio: 1 });
});
afterEach(() => vi.unstubAllGlobals());

describe("fitTogether", () => {
  it("cuts each text as it is cut alone, in every room", () => {
    for (let room = 0; room < 60; room++) {
      const names = NAMES.map((text) => fakeName(text, room));
      fitTogether(names.map((name) => memberOf(name)));
      expect(names.map((name) => name.shown)).toEqual(NAMES.map((text) => cutAlone(text, room)));
    }
  });

  it("lays the page out as often for many texts as for the one that takes longest", () => {
    const layoutsOf = (names: FakeName[]) => {
      Object.assign(page, { layouts: 0, dirty: true });
      fitTogether(names.map((name) => memberOf(name)));
      return page.layouts;
    };
    const alone = Math.max(...NAMES.map((text) => layoutsOf([fakeName(text, 20)])));
    const many = Array.from({ length: 300 }, (_, i) => fakeName(NAMES[i % NAMES.length]!, 20));
    expect(alone).toBeLessThan(9);
    expect(layoutsOf(many)).toBe(alone);
  });

  it("leaves the whole text in the probe, and writes nothing for a cut it knows", () => {
    const name = fakeName(NAMES[0]!, 20);
    const member = memberOf(name);
    fitTogether([member]);
    expect(name.fitted.probe.textContent).toBe(NAMES[0]);
    page.writes = 0;
    fitTogether([member]);
    expect(page.writes).toBe(0);
    expect(name.fits).toBe(1);
  });

  it("measures its own text in a probe whose words someone changed", () => {
    const name = fakeName(NAMES[0]!, 20);
    const member = memberOf(name);
    fitTogether([member]);
    // As a browser that translates the page does.
    name.fitted.probe.firstChild!.nodeValue = "Offer.pdf";
    fitTogether([member]);
    expect(name.shown).toBe(cutAlone(NAMES[0]!, 20));
  });

  it("measures anew in another font", () => {
    const name = fakeName(NAMES[0]!, 20);
    const member = memberOf(name);
    fitTogether([member]);
    const small = name.shown;
    name.font = "20px Inter";
    name.measured = (text) => drawn(text) * 2;
    fitTogether([member]);
    expect(name.shown).toBe(cutAlone(NAMES[0]!, 10.5));
    expect(name.shown).not.toBe(small);
  });

  it("shows a text whole that is not drawn, and keeps no width of it", () => {
    const name = fakeName(NAMES[0]!, null);
    const member = memberOf(name);
    fitTogether([member]);
    expect(name.shown).toBe(NAMES[0]);
    name.width = 20;
    fitTogether([member]);
    expect(name.shown).toBe(cutAlone(NAMES[0]!, 20));
  });
});

describe("keepFitted", () => {
  let frames: (() => void)[];
  let resized: (names: FakeName[]) => void;
  let fontsReady: () => void;
  let ending: (() => void)[];
  const listeners = new Set<() => void>();
  /** What listens to the page itself, by the event. */
  const heard = new Map<string, () => void>();
  const keep = (name: FakeName) => {
    const end = keepFitted(name.fitted);
    ending.push(end);
    return end;
  };
  const nextFrame = () => frames.splice(0).forEach((frame) => frame());

  beforeEach(() => {
    frames = [];
    ending = [];
    vi.stubGlobal("requestAnimationFrame", (frame: () => void) => frames.push(frame));
    vi.stubGlobal("getComputedStyle", (element: HTMLElement) => element.style);
    const ready = new Promise<void>((done) => (fontsReady = done));
    vi.stubGlobal("document", {
      addEventListener: (type: string, listener: () => void) => heard.set(type, listener),
      removeEventListener: (type: string) => heard.delete(type),
      fonts: {
        status: "loaded",
        ready,
        addEventListener: (_: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
      },
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = vi.fn();
        unobserve = vi.fn();
        constructor(report: (entries: { target: Element }[]) => void) {
          observerReports = report;
        }
      },
    );
    resized = (names) => observerReports(names.map((name) => ({ target: name.fitted.room })));
  });
  afterEach(() => ending.forEach((end) => end()));
  // The module makes its one observer once, so the report outlives a test.
  let observerReports: (entries: { target: Element }[]) => void = () => {};

  it("gathers the texts of a commit and wakes one of them", () => {
    const names = NAMES.map((text) => fakeName(text, 20));
    names.forEach(keep);
    expect(names.map((name) => name.woken)).toEqual([1, 0, 0, 0, 0, 0]);
    expect(page.layouts).toBe(0);
    fitWaiting();
    expect(names.map((name) => name.shown)).toEqual(NAMES.map((text) => cutAlone(text, 20)));
    expect(names.every((name) => name.fits === 1)).toBe(true);
  });

  it("wakes another when the one it woke goes before it could call", () => {
    const names = NAMES.map((text) => fakeName(text, 20));
    const ends = names.map(keep);
    ends[0]!();
    ends[1]!();
    expect(names.map((name) => name.woken)).toEqual([1, 0, 0, 0, 0, 1]);
    fitWaiting();
    expect(names.map((name) => name.fits)).toEqual([0, 0, 1, 1, 1, 1]);
  });

  it("wakes one again for what comes after a pass", () => {
    const first = fakeName(NAMES[0]!, 20);
    keep(first);
    fitWaiting();
    const second = fakeName(NAMES[1]!, 20);
    keep(second);
    expect(second.woken).toBe(1);
    fitWaiting();
    expect([first.fits, second.fits]).toEqual([1, 1]);
  });

  it("fits those with a new room together in the next frame", () => {
    const names = NAMES.map((text) => fakeName(text, 20));
    names.forEach(keep);
    fitWaiting();
    for (const name of names) name.width = 15;
    page.dirty = true;
    page.layouts = 0;
    resized(names.slice(0, 2));
    resized(names.slice(2, 4));
    const end = ending[3]!;
    end();
    expect(page.layouts).toBe(0);
    expect(frames).toHaveLength(1);
    nextFrame();
    expect(names.map((name) => name.fits)).toEqual([2, 2, 2, 1, 1, 1]);
    expect(names[0]!.shown).toBe(cutAlone(NAMES[0]!, 15));
  });

  it("measures everything anew when a font has arrived", async () => {
    Object.assign(document.fonts, { status: "loading" });
    const name = fakeName(NAMES[0]!, 20);
    keep(name);
    fitWaiting();
    name.measured = (text) => drawn(text) * 2;
    fontsReady();
    await document.fonts.ready;
    expect(name.shown).toBe(cutAlone(NAMES[0]!, 10.5));

    name.measured = drawn;
    listeners.forEach((listener) => listener());
    nextFrame();
    expect(name.shown).toBe(cutAlone(NAMES[0]!, 20));
  });

  it("listens for fonts and for a copy only while a text is there", () => {
    const end = keep(fakeName(NAMES[0]!, 20));
    expect(listeners.size).toBe(1);
    expect([...heard.keys()]).toEqual(["copy"]);
    end();
    expect(listeners.size).toBe(0);
    expect(heard.size).toBe(0);
  });
});
