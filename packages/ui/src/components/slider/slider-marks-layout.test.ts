import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { textWidth } from "@/internal/text-width";

import {
  laySliderMarks,
  type MarksLayout,
  REACH,
  SLIDER_MARK_TIERS,
  type WrittenMark,
} from "./slider-marks-layout";

const mark = (at: number, figure: string, word = "", beyond = false): WrittenMark => ({
  ...{ at, figure, word, beyond, goal: false, origin: false },
});
const goal = (written: WrittenMark): WrittenMark => ({ ...written, goal: true });

/** The layouts that place their words; those of a list follow each other in the page. */
const placed = (marks: readonly WrittenMark[]) =>
  laySliderMarks(marks).filter(({ form }) => form !== "list");

const words = [
  "heute",
  "mindestens",
  "üblich in der Stadt",
  "deckt auch den Urlaub",
  "Vorschrift",
  "teuerster Mitbewerber",
  "volle Finanzierung",
  "",
];

/** Sets of marks no one has thought of, the same ones on every run. */
function sets(count: number, size: number): WrittenMark[][] {
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const place = () => {
    const kind = next();
    // Often at an end, or all in one spot.
    if (kind < 0.15) return 0;
    if (kind < 0.3) return 1;
    return kind < 0.5 ? 0.5 + next() * 0.05 : next();
  };
  return Array.from({ length: count }, () =>
    Array.from({ length: 1 + Math.floor(next() * size) }, () => {
      const at = place();
      const word = words[Math.floor(next() * words.length)]!;
      return mark(at, `${Math.round(at * 2400)} €`, word, (at === 0 || at === 1) && next() < 0.3);
    }).toSorted((a, b) => a.at - b.at),
  );
}

const samples = [
  [mark(0.27, "8 cm", "heute"), mark(0.47, "14 cm", "Vorschrift"), mark(0.67, "20 cm", "reicht")],
  [mark(0.82, "82", "empfohlen"), mark(0.84, "84", "bisher"), mark(1, "100", "Original")],
  [mark(0, "0 %", "volle Finanzierung"), mark(1, "100 %", "ohne Bank")],
  [mark(0, "0", "heute"), mark(1, "64", "decken die Miete", true)],
];

/** Each layout with every width it is drawn at: the narrowest and the widest slider of its tiers. */
const drawn = (marks: readonly WrittenMark[]) =>
  placed(marks).flatMap((layout) =>
    layout.tiers.flatMap((tier) => {
      const [from, next] = [SLIDER_MARK_TIERS[tier]!, SLIDER_MARK_TIERS[tier + 1] ?? 1900];
      return [from, next - 1].map((width) => ({
        layout,
        width,
        boxes: boxesOf(marks, layout, width),
      }));
    }),
  );

/** Where everything stands on a scale `width` px wide. */
const boxesOf = (marks: readonly WrittenMark[], layout: MarksLayout, width: number) =>
  layout.words.map(({ left, width: wide, tie, row }, index) => {
    const x = marks[index]!.at * width;
    return { left: x + left, right: x + left + wide, thread: x + tie, row };
  });

const all = [...samples, ...sets(120, 6)];

describe("the layouts of a slider's marks", () => {
  it("has one for every tier, and shares those that come out alike", () => {
    for (const marks of all) {
      const tiers = laySliderMarks(marks).flatMap((layout) => layout.tiers);
      expect(tiers.toSorted((a, b) => a - b)).toEqual([...SLIDER_MARK_TIERS.keys()]);
    }
    expect(placed([mark(0.5, "50")])).toHaveLength(1);
  });

  it("is a list where a slider is narrower than its words", () => {
    for (const marks of all) {
      const [first] = laySliderMarks(marks);
      expect(first).toMatchObject({ form: "list" });
      expect(first!.tiers).toContain(0);
    }
  });

  it("draws nothing without marks", () => {
    expect(laySliderMarks([])).toEqual([]);
  });

  it("keeps all words within the trough's ends", () => {
    for (const { boxes, width } of all.flatMap(drawn))
      for (const { left, right } of boxes) {
        // The hair two discs give each other comes on top of the 9px.
        expect(left).toBeGreaterThanOrEqual(-10.5);
        expect(right).toBeLessThanOrEqual(width + 10.5);
      }
  });

  it("lets no two in a row touch, not even where they are pressed", () => {
    for (const { boxes } of all.flatMap(drawn))
      for (const [index, one] of boxes.entries())
        for (const two of boxes.slice(index + 1)) {
          if (one.row !== two.row) continue;
          const apart = Math.max(two.left - one.right, one.left - two.right);
          expect(apart).toBeGreaterThanOrEqual(2 * REACH - 1);
        }
  });

  it("lays no words on a thread that passes them", () => {
    for (const { boxes, layout } of all.flatMap(drawn)) {
      if (layout.form !== "stair") continue;
      for (const near of boxes)
        for (const far of boxes)
          if (far.row > near.row) {
            const beside = Math.max(near.left - far.thread, far.thread - near.right);
            expect(beside).toBeGreaterThan(3);
          }
    }
  });

  it("leans a thread enough to be seen, and never so far that it lies flat", () => {
    for (const { form, words: laid } of all.flatMap((marks) => laySliderMarks(marks)))
      for (const { tie, from } of laid) {
        const lean = Math.abs(tie - from);
        if (form !== "fan") expect(lean).toBe(0);
        else if (lean > 0) {
          expect(lean).toBeGreaterThanOrEqual(4);
          expect(lean).toBeLessThanOrEqual(35);
        }
      }
  });

  it("cuts no word and drops none", () => {
    for (const marks of all)
      for (const { form, words: laid } of laySliderMarks(marks))
        for (const [index, { lines, width }] of laid.entries()) {
          const { figure, word } = marks[index]!;
          const text = form === "fan" ? word : `${figure} ${word}`.trim();
          expect(lines.join(" ")).toBe(text);
          if (form === "list") continue;
          for (const line of [...lines, figure])
            expect(width).toBeGreaterThanOrEqual(textWidth(line, 13.5));
        }
  });

  it("gives every mark a finger's width", () => {
    for (const { words: laid } of all.flatMap((marks) => laySliderMarks(marks)))
      for (const { width } of laid) expect(width + 2 * REACH).toBeGreaterThanOrEqual(44);
  });

  it("stands a mark alone straight on its words, and at an end flush with it", () => {
    const [middle] = placed([mark(0.5, "10 %", "üblich")]);
    expect(middle!.words[0]).toMatchObject({ from: 0, tie: 0, align: "center" });
    const [first] = placed([mark(0, "0 %", "ohne Eigenes")]);
    const [last] = placed([mark(1, "100", "Original")]);
    expect(first!.words[0]).toMatchObject({ tie: 0, align: "start" });
    expect(last!.words[0]).toMatchObject({ tie: 0, align: "end" });
  });

  it("stands the goal straight where one of two has to give way", () => {
    const [left, right] = [mark(0.45, "45", "im Vertrag"), mark(0.62, "62", "mindestens")];
    const leans = (marks: readonly WrittenMark[]) =>
      placed(marks)
        .filter(({ form, words }) => form === "fan" && words.some(({ tie, from }) => tie !== from))
        .map(({ words }) => words.map(({ tie, from }) => tie !== from));
    const [first, second] = [leans([goal(left), right]), leans([left, goal(right)])];
    expect(first.length).toBeGreaterThan(0);
    for (const [goalLeans] of first.filter((each) => each.includes(false)))
      expect(goalLeans).toBe(false);
    for (const [, goalLeans] of second.filter((each) => each.includes(false)))
      expect(goalLeans).toBe(false);
  });

  it("hangs the words of a mark past the end under the head of its arrow", () => {
    const beyond = [mark(0, "0", "heute"), mark(1, "64", "decken die Miete", true)];
    for (const { words: laid } of placed(beyond)) expect(laid[1]!.from).toBe(7);
  });

  it("draws two marks next to each other a disc apart", () => {
    const marks = [mark(0.5, "50", "heute"), mark(0.502, "51", "morgen")];
    for (const { layout, width } of drawn(marks)) {
      const [one, two] = layout.words.map(({ from }, index) => marks[index]!.at * width + from);
      expect(two! - one!).toBeGreaterThanOrEqual(6);
    }
  });

  it("keeps the mark it began at and the goal in place, and lets the others give way", () => {
    const began = { ...mark(0.5, "50", "heute"), origin: true };
    for (const { layout } of drawn([began, mark(0.502, "51", "üblich")])) {
      expect(layout.words[0]!.from).toBe(0);
      expect(layout.words[1]!.from).toBeGreaterThan(4);
    }
    for (const { layout } of drawn([mark(0.498, "49", "üblich"), goal(mark(0.5, "50", "reicht"))]))
      expect(layout.words[1]!.from).toBe(0);
  });

  it("still finds a way for marks on one place, and for many", () => {
    const same = [
      mark(0.4, "40", "heute"),
      mark(0.4, "40", "im Vertrag"),
      mark(0.4, "40", "üblich"),
    ];
    for (const { words: laid } of laySliderMarks(same))
      expect(laid.every(({ row }) => row < 3)).toBe(true);
    const many = Array.from({ length: 14 }, (_, i) => mark(i / 13, `${i * 5} Std.`, "je Woche"));
    expect(laySliderMarks(many).flatMap(({ tiers }) => tiers)).toHaveLength(
      SLIDER_MARK_TIERS.length,
    );
  });

  it("is cheap enough to be worked out on a server for every slider", () => {
    const some = sets(60, 6);
    const start = performance.now();
    for (const marks of some) laySliderMarks(marks);
    // About 1.5 ms each on a small server; ten times that is a search gone wrong.
    expect((performance.now() - start) / some.length).toBeLessThan(15);
  });
});

const css = readFileSync(join(import.meta.dirname, "../../styles/slider.css"), "utf8");

it("sets the rows apart for a real touch pointer and a forced one alike", () => {
  const lane = css.split("@utility slider-marks-lane {")[1]!.split("\n}")[0]!;
  const [, real, forced] = lane
    .split(/@media \(pointer: coarse\) \{|&:where\(\[data-pointer="coarse"\] \*\) \{/)
    .map((block) => block.match(/--mark-\w+: [^;]+;/g));
  expect(real).toHaveLength(2);
  expect(real).toEqual(forced);
});

it("has the same tiers as the style sheet that shows them", () => {
  const [, utility] = css.split("@utility slider-marks {");
  const tiers = [
    ...utility!.split("\n}")[0]!.matchAll(/@container \((.+)\) \{\s*&\[data-tiers~="(\d+)"\]/g),
  ];
  expect(tiers.map(([, range, tier]) => [Number(tier), range])).toEqual(
    SLIDER_MARK_TIERS.map((from, tier) => {
      const to = SLIDER_MARK_TIERS[tier + 1];
      const end = to === undefined ? "" : `${to / 16}rem`;
      if (tier === 0) return [tier, `width < ${end}`];
      return [tier, end ? `${from / 16}rem <= width < ${end}` : `width >= ${from / 16}rem`];
    }),
  );
});
