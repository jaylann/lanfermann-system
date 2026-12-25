import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { chartFormat, farApart } from "@/internal/chart/format";

import {
  amountOf,
  branches,
  byTier,
  CHIP,
  endWith,
  gapOf,
  isAbout,
  isAhead,
  LINE,
  lyingFan,
  pile,
  PITCH,
  pushed,
  standingFan,
  standingMeasure,
  type Step,
  sumOf,
  TIERS,
} from "./gap";
import { usual } from "./story-data";

const steps = (...values: (number | null)[]): Step[] =>
  values.map((value, index) => ({ key: `s${index}`, name: `Schritt ${index}`, value }));
const none = new Set<string>();
const studio = usual.map((step) => ({ ...step, key: step.key! }));

describe("how steps and gap compare", () => {
  it("is an estimate where a step that brings anything is one", () => {
    const [first, second, third] = steps(40, 20, null) as [Step, Step, Step];
    expect(isAbout([first, second])).toBe(false);
    expect(isAbout([first, { ...second, kind: "about" }])).toBe(true);
    expect(isAbout([first, { ...second, value: 0, kind: "about" }])).toBe(false);
    expect(isAbout([first, { ...third, kind: "about" }])).toBe(false);
  });

  it("is open, exact, over or reached", () => {
    expect(gapOf(4380, 8400, studio)).toMatchObject({
      missing: 4020,
      total: 411,
      state: "open",
      rest: 3609,
    });
    expect(gapOf(0, 100, steps(60, 40))).toMatchObject({ state: "exact", rest: 0 });
    expect(gapOf(0, 100, steps(60, 50))).toMatchObject({ state: "over", rest: 10 });
    expect(gapOf(120, 100, steps(10))).toMatchObject({ state: "reached", missing: 0 });
    expect(gapOf(100, 100, [])).toMatchObject({ state: "reached" });
    expect(gapOf(0, 100, [])).toMatchObject({ state: "open", rest: 100 });
  });

  it("takes sums of decimals as they are meant", () => {
    expect(gapOf(0, 0.3, steps(0.1, 0.2)).state).toBe("exact");
    expect(gapOf(0.7, 1, steps(0.1, 0.2)).state).toBe("exact");
    // A real cent is a real cent.
    expect(gapOf(0, 0.31, steps(0.1, 0.2)).state).toBe("open");
  });

  it("counts places in a ranking towards the smaller number, and none before the first", () => {
    const gap = gapOf(7.5, 3, steps(1, 0.5), true);
    expect(gap).toMatchObject({ missing: 4.5, total: 1.5, state: "open", rest: 3 });
    expect([endWith(gap, 1.5), endWith(gap, 20), endWith(gap, 0)]).toEqual([6, 1, 7.5]);
    expect(gapOf(2, 3, steps(1), true)).toMatchObject({ state: "reached", missing: 0 });
    // Ten places more than there are bring it to the first, which is two over the goal.
    expect(gapOf(7.5, 3, steps(12), true)).toMatchObject({ state: "over", rest: 2 });
    expect([isAhead(gap), isAhead(gapOf(2, 3, [], true)), isAhead(gapOf(2, 3, []))]).toEqual([
      ...[true, false, true],
    ]);
  });

  it("stands on a scale turned over as it does on the other one", () => {
    const list = steps(1, 0.5);
    const up = standingFan(gapOf(7.5, 12, list), list, new Set(), { domain: [0, 14], height: 280 });
    const over = standingFan(gapOf(7.5, 3, list, true), list, new Set(), {
      ...{ domain: [15, 1], height: 280 },
    });
    expect(over).toEqual({ ...up, placed: up.placed });
  });

  it("compares amounts as they are written", () => {
    const whole = chartFormat("de-DE", { maximumFractionDigits: 0 });
    const gap = (from: number, to: number, ...values: number[]) =>
      gapOf(from, to, steps(...values), false, (one, other) => farApart(whole, one, other));
    expect(gap(100, 110.4, 10)).toMatchObject({ state: "exact" });
    expect(gap(100, 110, 10.2)).toMatchObject({ state: "exact" });
    expect(gap(100, 100.4)).toMatchObject({ state: "reached", missing: 0 });
    expect(gap(100, 100.4, 5)).toMatchObject({ state: "reached", missing: 0, rest: 5 });
    expect(gap(100, 110.6, 10)).toMatchObject({ state: "open" });
    expect(gap(100, 90, 5)).toMatchObject({ state: "reached", missing: 0 });
    // Both read „100“, and „11“, though what lies between them would be „1“.
    expect(gap(99.6, 100.4)).toMatchObject({ state: "reached", missing: 0 });
    expect(gap(100, 111.4, 10.6)).toMatchObject({ state: "exact", rest: 0 });
    // „99“ and „100“ are one apart, though it is less than a half.
    expect(gap(99.4, 99.8)).toMatchObject({ state: "open" });
    expect(whole.value(gap(99.4, 99.8).missing)).toBe("1");
    // They add up to the goal, though what is missing reads „3“ in one sum and „4“ in the other.
    expect(gap(0.6, 4.1, 0.1, 3.4)).toMatchObject({ state: "exact", rest: 0 });
  });

  it("says what is missing where a short form writes the end as the goal", () => {
    const short = chartFormat("de-DE", { notation: "compact" });
    const gap = (from: number, to: number, ...values: number[]) =>
      gapOf(from, to, steps(...values), false, (one, other) => farApart(short, one, other));
    expect(gap(1_460_000, 1_540_000)).toMatchObject({ state: "open", missing: 80_000 });
    expect(gap(0, 1_540_000, 1_460_000)).toMatchObject({ state: "open", rest: 80_000 });
  });

  it("has not reached a goal that is no number", () => {
    const far = (one: number, other: number) => farApart(chartFormat("de-DE"), one, other);
    for (const ranks of [false, true])
      for (const [from, to] of [
        [NaN, 5],
        [5, NaN],
        [NaN, NaN],
      ] as const)
        expect(gapOf(from, to, steps(1), ranks, far).state).toBe("open");
  });

  it("never takes an unknown or a negative step for an amount", () => {
    expect(steps(null, -5, 0, 7).map(amountOf)).toEqual([0, 0, 0, 7]);
  });
});

describe("the pile of the measure", () => {
  it("has the picked steps first and adds up, whatever is picked", () => {
    for (const picked of [none, new Set(["s1"]), new Set(["s4", "s9"]), new Set(["s2", "s1"])]) {
      const pieces = pile(studio, picked, 60);
      let top = 0;
      for (const piece of pieces) {
        expect(piece.from).toBe(top);
        expect(piece.to - piece.from).toBe(sumOf(piece.steps));
        top = piece.to;
      }
      expect(top).toBe(411);
      const lit = pieces.map((piece) => piece.lit);
      expect(lit).toEqual([...lit].sort((a, b) => Number(b) - Number(a)));
      expect(
        pieces.filter((piece) => piece.lit).reduce((sum, { from, to }) => sum + to - from, 0),
      ).toBe(sumOf(studio.filter(({ key }) => picked.has(key))));
    }
  });

  it("puts small steps into one piece, and leaves out what brings nothing", () => {
    const pieces = pile(steps(100, 50, 3, 2, 0, null), none, 10);
    expect(pieces.map(({ steps: list }) => list.length)).toEqual([1, 3]);
    expect(pile(steps(0, null), none)).toEqual([]);
  });
});

describe("the branches of the fan", () => {
  it("keep the caller's order, picked or not", () => {
    const order = (picked: ReadonlySet<string>) =>
      branches(studio, picked, 5).map(({ key }) => key);
    expect(order(none)).toEqual(order(new Set(["s9", "s2"])));
    expect(order(none)).toEqual(["step s1", "step s2", "step s3", "step s4", "rest"]);
  });

  it("stand for every step once, and add up", () => {
    for (let room = 1; room <= 12; room++) {
      for (const list of [studio, steps(5, null, 3, null, 2), steps(null, null), steps(4)]) {
        const drawn = branches(list, none, room);
        expect(drawn.flatMap(({ steps: of }) => of).map(({ key }) => key)).toHaveLength(
          list.length,
        );
        expect(drawn.length).toBeLessThanOrEqual(Math.max(room, 2));
        let top = 0;
        for (const { from, to } of drawn) {
          expect(from).toBe(top);
          top = to;
        }
        expect(top).toBe(sumOf(list));
      }
    }
  });

  it("say how much of the rest is lit where a picked step has no chip", () => {
    const rest = branches(studio, new Set(["s7"]), 4).at(-1)!;
    expect(rest).toMatchObject({ kind: "rest", lit: 9 });
    expect(rest.picked.map(({ key }) => key)).toEqual(["s7"]);
  });

  it("never hide the unknown in a sum", () => {
    expect(branches(steps(5, null, 3), none, 6).map(({ kind }) => kind)).toEqual([
      "one",
      "one",
      "one",
    ]);
    const several = branches(steps(5, null, 3, null), none, 6);
    expect(several.at(-1)).toMatchObject({ kind: "unknown", from: 8, to: 8 });
  });
});

/** Every place a gap can have on a scale of 100, on plots of every height, with few and many steps. */
function* everywhere() {
  const lists = [
    [],
    steps(4),
    steps(null),
    steps(20, 10, 5),
    steps(9, null, null),
    steps(...Array.from({ length: 40 }, (_, index) => 6 / (index + 1))),
    steps(30, 30, 40),
  ];
  for (const height of [200, 240, 300, 340, 480])
    for (let from = 0; from <= 100; from += 5)
      for (let to = 0; to <= 100; to += 5)
        for (const list of lists)
          for (const narrow of [false, true]) {
            const gap = gapOf(from, to, list);
            if (from + gap.total > 100) continue;
            yield { gap, list, narrow, plot: { domain: [0, 100] as const, height } };
          }
}

describe("a standing fan", () => {
  it("holds everything between the plot's head and foot, wherever the gap is", () => {
    // Collected, and expected once: an `expect` for each of so many places takes seconds.
    const wrong: string[] = [];
    let seen = 0;
    for (const { gap, list, narrow, plot } of everywhere()) {
      // The figure with words of one line, of two and of three, or none.
      for (const words of [1, 2, 3, 0]) {
        const figure = words > 0;
        // On the lowest plot three lines are one too many.
        if (words === 3 && plot.height < 240) continue;
        const told = (narrow ? 22 : 26) + Math.max(narrow ? 2 : 1, words) * (narrow ? 16 : 20);
        const lines = narrow ? 0 : 2;
        const fan = standingFan(gap, list, none, plot, { narrow, lines, figure, words });
        const holds = (what: string, fine: boolean) => {
          seen++;
          if (fine) return;
          wrong.push(
            `${what} ${JSON.stringify({ ...gap, n: list.length, narrow, words, h: plot.height })}`,
          );
        };
        const chips = fan.placed.map(({ centre }) => centre);
        for (const centre of chips) {
          holds("chip under the head", centre - CHIP / 2 >= -1);
          holds("chip over the foot", centre + CHIP / 2 <= plot.height + 1);
        }
        // From the first chip up, a chip and its gap apart.
        for (let index = 1; index < chips.length; index++)
          holds(
            "chips a pitch apart",
            chips[index - 1]! - chips[index]! === (narrow ? PITCH.narrow : PITCH.wide),
          );
        const highest = chips.length > 0 ? chips.at(-1)! - CHIP / 2 : plot.height;
        if (figure) {
          holds("figure under the head", fan.figure >= -1);
          holds("name under the head", fan.name >= 0);
          const under = fan.beside ? highest : lines > 0 ? fan.ends : plot.height;
          holds("figure clear of what is under it", fan.figure + told <= under + 1);
        }
        if (lines > 0) holds("ends over the foot", fan.ends + lines * LINE <= plot.height + 1);
        // The goal's name on its mark or as near as the chips let it, clear of them and of the figure.
        if (fan.named && !fan.beside) {
          const [upper, lower] = [fan.name - LINE / 2, fan.name + LINE / 2];
          const over = chips.every((centre) => lower <= centre - CHIP / 2 + 1);
          const under = chips.every((centre) => upper >= centre + CHIP / 2 - 1);
          holds("name clear of the chips", over || under || fan.name === 0);
          if (figure) holds("name over the figure", lower <= fan.figure + 1);
          if (under && chips.length > 0) holds("name on its mark", fan.name === fan.goal);
        }
      }
    }
    expect(seen).toBeGreaterThan(100_000);
    expect(wrong.slice(0, 5)).toEqual([]);
  });

  it("draws its stretches one on the other, none without a size to be seen", () => {
    for (const { gap, list, narrow, plot } of everywhere()) {
      const { placed, foot } = standingFan(gap, list, new Set(["s0"]), plot, { narrow });
      let low = foot;
      for (const { top, foot: from, half } of placed) {
        expect(from).toBeLessThanOrEqual(low + 0.01);
        expect(top).toBeLessThan(from);
        expect(half).toBeGreaterThan(0);
        low = from;
      }
    }
  });
});

describe("the stretches of a bar in px", () => {
  it("begin a cut after their place, or after one that is drawn thicker than its amount", () => {
    const wide = (amount: number) => amount;
    const starts = (...sizes: number[]) => {
      let top = 0;
      const list = sizes.map((size) => ({ from: top, to: (top += size) }));
      return pushed(list, wide, { cut: 2, least: 2 });
    };
    expect(starts(40, 30, 20)).toEqual([0, 2, 2]);
    // Of 1px at 40 there are 2 drawn, from 42 to 44, so the next begins at 46.
    expect(starts(40, 1, 20)).toEqual([0, 2, 5]);
    expect(starts(0.5, 20)).toEqual([0, 3.5]);
    // What brings nothing is not drawn, and pushes nothing.
    expect(starts(40, 0, 20)).toEqual([0, 2, 2]);
  });
});

describe("a standing measure", () => {
  const heights = { figure: 66, brief: 46, narrow: 58, keys: 98, tight: 78 };

  it("holds everything between the plot's head and foot, no text on another", () => {
    for (const { gap, list, narrow, plot } of everywhere()) {
      const keyed = list.length > 0;
      const keyLines = plot.height >= 240 ? 1 + (list.length % 2) : 1;
      const made = standingMeasure(gap, plot, { narrow, keyed, keyLines });
      const at = JSON.stringify({ ...gap, n: list.length, narrow, h: plot.height, made });
      const figure = narrow ? heights.narrow : made.brief ? heights.brief : heights.figure;
      const more = 20 * (keyLines - 1);
      const keys = narrow || !keyed ? 0 : more + (made.tight ? heights.tight : heights.keys);
      const names = made.names ? 0 : 2 * (LINE + 6);
      const need = names + figure + (made.keys || keys === 0 ? 0 : 12 + keys);
      const boxes: [number, number][] = [];
      const { top, bottom, align } = made.figure;
      expect(bottom - top, at).toBeGreaterThanOrEqual(need - 0.01);
      const start =
        align === "start" ? top : align === "end" ? bottom - need : (top + bottom - need) / 2;
      boxes.push([start, start + need]);
      if (made.keys) boxes.push([made.keys.top, made.keys.top + keys]);
      if (made.names)
        for (const middle of [made.names.goal, made.names.end])
          boxes.push([middle - LINE / 2, middle + LINE / 2]);
      boxes.sort((a, b) => a[0] - b[0]);
      // The names of the levels reach half a line past the plot, as those of the axis do.
      expect(boxes[0]![0], at).toBeGreaterThanOrEqual(-LINE / 2 - 0.01);
      expect(boxes.at(-1)![1], at).toBeLessThanOrEqual(plot.height + LINE / 2 + 0.01);
      for (let index = 1; index < boxes.length; index++)
        expect(boxes[index]![0], at).toBeGreaterThanOrEqual(boxes[index - 1]![1] - 0.01);
    }
  });
});

describe("the width steps of a lying part", () => {
  it("are those of the stylesheet, each shown by one container query", () => {
    const css = readFileSync(join(import.meta.dirname, "../../styles/shortfall.css"), "utf8");
    const steps = [
      ...css.matchAll(
        /@container \(([^)]*)\) \{([^{}]*)&\[data-tiers\]:not\(\[data-tiers~="(\d)"\]/g,
      ),
    ];
    const found = steps.map(([, query, , tier]) => [query, Number(tier)]);
    const last = TIERS.length - 1;
    expect(found).toEqual(
      TIERS.map((width, tier) => [
        tier === 0
          ? `width < ${TIERS[1]}px`
          : tier === last
            ? `width >= ${width}px`
            : `${width}px <= width < ${TIERS[tier + 1]}px`,
        tier,
      ]),
    );
  });

  it("each take their own numbers of every property a part may have", () => {
    const css = readFileSync(join(import.meta.dirname, "../../styles/shortfall.css"), "utf8");
    const own = [...css.matchAll(/(--[a-z]+): var\(\1-(\d)\);/g)].map(([, name, tier]) => [
      name,
      tier,
    ]);
    const names = [...new Set(own.map(([name]) => name))];
    expect(names).toEqual([
      "--from",
      "--to",
      "--least",
      "--cut",
      "--near",
      "--far",
      "--late",
      "--later",
      "--x",
    ]);
    expect(own).toEqual(TIERS.flatMap((_, tier) => names.map((name) => [name, String(tier)])));
  });

  it("cut a stretch by all of them", () => {
    const css = readFileSync(join(import.meta.dirname, "../../styles/shortfall.css"), "utf8");
    for (const way of ["along", "up"]) {
      const cut = new RegExp(`@utility shortfall-stretch-${way} \\{([^}]*)\\}`).exec(css)?.[1];
      for (const name of ["--from", "--to", "--least", "--cut"])
        expect(cut, `${way} ${name}`).toContain(`var(${name}`);
    }
  });

  it("are each drawn once, equal ones together", () => {
    const drawn = byTier((width) => ({ chips: Math.min(4, Math.floor(width / 100)) }));
    expect(drawn.flatMap(({ tiers }) => tiers.split(" ").map(Number))).toEqual([...TIERS.keys()]);
    expect(drawn.map(({ layout }) => layout.chips)).toEqual([1, 2, 3, 4]);
  });

  it("have room for every chip of the fan, and hide none of the steps", () => {
    for (const width of TIERS)
      for (const chip of [72, 86, 110]) {
        const drawn = lyingFan(gapOf(4380, 8400, studio), studio, none, width, chip);
        expect(drawn.length).toBeLessThanOrEqual(8);
        if (width >= 2 * chip + 8) expect(drawn.length * (chip + 8) - 8).toBeLessThanOrEqual(width);
        expect(drawn.flatMap(({ steps: of }) => of)).toHaveLength(studio.length);
      }
  });
});
