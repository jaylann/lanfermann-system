import { describe, expect, it } from "vitest";

import {
  BESIDE,
  cut,
  depthsOf,
  type PlanEnd,
  type PlanFlow,
  type PlanLoss,
  planRiver,
  type PlanStep,
  type RiverPlan,
  scaleOf,
  shareBanks,
  sourceOf,
  stretchesOf,
  threadOf,
  unnamedLoss,
} from "./across-plan";
import type { Band } from "./across-shape";

const wideOf = ([a, b]: Band) => b - a;
const loss = (value: number, more: Partial<PlanLoss> = {}): PlanLoss => ({
  value,
  words: 60,
  ...more,
});
const step = (value: PlanStep["value"], more: Partial<PlanStep> = {}): PlanStep => ({
  value,
  isFresh: false,
  left: [],
  ...more,
});
const flow = (
  steps: readonly PlanStep[],
  doors: readonly number[] = [],
  ends: readonly PlanEnd[] = [],
): PlanFlow => ({ steps, ends, doors: doors.map((value) => ({ value, joins: true })) });

const office = flow(
  [
    step(3_270),
    step(1_240, { left: [loss(2_030)] }),
    step(790, { left: [loss(450)] }),
    step(760, { left: [loss(30, { waits: true })] }),
  ],
  [1_040, 870, 610, 540, 210],
  [241, 207, 188, 96, 28].map((value) => ({ value })),
);

/** Every pixel of a river's lower edge is somebody's: those who go on, or a stream that leaves. */
function expectWhole(plan: RiverPlan) {
  for (const { falls, column } of plan.falls) {
    const drawn = falls.filter(({ isDrawn }) => isDrawn);
    // At the head of a stretch nobody has counted, who goes on is not known.
    if (drawn.length === 0 || plan.courses[column] === "unknown") continue;
    const from = drawn.map(({ fall }) => fall.from).toSorted((a, b) => a[0] - b[0]);
    // Neighbours share the pixel between them, so each begins where the one over it ends.
    expect(from[0]![0]).toBeLessThanOrEqual(plan.wide[column]!);
    // Where it widens there, that is its new bank.
    expect(from.at(-1)![1]).toBe(Math.max(plan.wide[column - 1]!, plan.wide[column]!));
    from.slice(1).forEach((band, at) => expect(band[0]).toBeLessThanOrEqual(from[at]![1]));
  }
}

describe("the scale", () => {
  it("is one for all of it: doors, steps, who left and what the end falls into", () => {
    const plan = planRiver(office, 200);
    const per = 200 / 3_270;
    expect(plan.wide).toEqual([3_270, 1_240, 790, 760].map((value) => Math.round(value * per)));
    expect(plan.ways[0]).toBe(Math.round(1_040 * per));
    expect(plan.parts[0]).toBe(Math.round(241 * per));
    expect(plan.falls[0]!.falls[0]!.fall.wide).toBeCloseTo(2_030 * per, -0.5);
  });

  it("is filled by the largest count, also where that is no first step", () => {
    const plan = planRiver(flow([step(100), step(400), step(50, { left: [loss(350)] })]), 120);
    expect(plan.wide).toEqual([30, 120, 15]);
  });

  it("keeps a thread for whatever counts anything, and nothing for nought", () => {
    const thick = scaleOf(flow([step(100_000), step(1)]), 200);
    expect(thick(1)).toBe(2);
    expect(thick(0)).toBe(0);
    expect(thick(-5)).toBe(0);
    expect(thick(Number.NaN)).toBe(0);
  });

  it("draws nothing at all where nothing has come yet", () => {
    const plan = planRiver(flow([step(0), step(0)], [0, 0], [{ value: 0 }]), 200);
    expect(plan.wide).toEqual([0, 0]);
    expect(plan.sections).toEqual([null, null]);
    expect(plan.mouth).toBeNull();
    expect(plan.parts).toEqual([0]);
  });
});

describe("the streams of a river", () => {
  it("add up: what a step has less is what falls out before it", () => {
    for (const full of [24, 82, 120, 200, 320]) {
      for (const form of ["across", "close", "down"] as const)
        expectWhole(planRiver(office, full, form));
    }
  });

  it("add up whatever the numbers are", () => {
    // Numbers that come out differently every time and the same in every run.
    let seed = 7;
    const next = (most: number) => (seed = (seed * 16_807) % 2_147_483_647) % most;
    for (let run = 0; run < 200; run += 1) {
      const first = 50 + next(9_000);
      let last = first;
      const steps = [step(first)];
      for (let at = 0; at < 1 + next(5); at += 1) {
        const left = [next(last + 1), next(40), next(3)].filter((value) => value > 0);
        const gone = left.reduce((all, one) => all + one, 0);
        if (gone > last) continue;
        last -= gone;
        steps.push(step(last, { left: left.map((value) => loss(value)) }));
      }
      const plan = planRiver(flow(steps), 200);
      expectWhole(plan);
      for (const { falls } of plan.falls)
        for (const { fall } of falls) {
          expect(Number.isInteger(fall.from[0]) && Number.isInteger(fall.from[1])).toBe(true);
          expect(fall.to).toBe(plan.land);
          expect(fall.from[1]).toBeLessThan(plan.land);
        }
    }
  });

  it("lets the doors fill the first step, one under the other", () => {
    const { mouth, wide } = planRiver(office, 200);
    expect(mouth!.band).toEqual([0, wide[0]]);
    expect(mouth!.slices[0]![0]).toBe(0);
    expect(mouth!.slices.at(-1)![1]).toBe(wide[0]);
    mouth!.slices.slice(1).forEach(([from], at) => expect(from).toBe(mouth!.slices[at]![1] - 1));
  });

  it("is wider than its doors where some came through none, and has no stream for them", () => {
    const { mouth, ways, wide } = planRiver(flow([step(500)], [200, 180]), 100);
    expect(ways).toEqual([40, 36]);
    expect(mouth!.band).toEqual([0, wide[0]]);
    expect(mouth!.slices).toEqual([
      [0, 53],
      [52, 100],
    ]);
    // More through the doors than the step counts: they are as wide as it is together.
    const over = planRiver(flow([step(300)], [200, 180]), 100).mouth!;
    expect([over.slices.at(-1)![1], over.band[1]]).toEqual([79, 79]);
  });

  it("makes room for a few who leave, so that they come out where they left", () => {
    // 45 and 23 of 940 are a pixel or two; each is drawn as a thread.
    const steps = [
      step(2_310),
      step(940, { isFresh: true }),
      step(872, { left: [loss(45), loss(23)] }),
    ];
    for (const form of ["across", "close", "down"] as const) {
      const { wide, falls } = planRiver(flow(steps), 82, form);
      const from = falls[0]!.falls.map(({ fall }) => fall.from);
      for (const [a, b] of from)
        expect(Math.min(b, wide[1]!) - Math.max(a, wide[2]!)).toBeGreaterThan(0);
    }
    // The same count goes on as wide as it came, and a large loss takes nothing from the rest.
    const on = planRiver(flow([...steps, step(872)]), 82).wide;
    expect(on[3]).toBe(on[2]);
    expect(planRiver(office, 200).wide[1]).toBe(76);
  });

  it("opens the last step into its parts, turned from the words inwards", () => {
    const { opens, wide } = planRiver(office, 200);
    expect([opens[0]![0], opens.at(-1)![1]]).toEqual([0, wide[3]]);
    const down = planRiver(office, 82, "down");
    expect(down.opens[0]![1]).toBe(down.wide[3]);
    expect(down.opens.at(-1)![0]).toBe(0);
  });

  it("lets the fewest leave first, so that no two cross", () => {
    const plan = planRiver(
      flow([step(900), step(700, { left: [loss(120), loss(20), loss(60)] })]),
      200,
    );
    const { falls } = plan.falls[0]!;
    expect(falls.map((each) => each.loss)).toEqual([1, 2, 0]);
    const at = falls.map(({ fall }) => fall.at[1]);
    expect(at).toEqual(at.toSorted((a, b) => a - b));
    const low = falls.map(({ fall }) => fall.from[1]);
    expect(low).toEqual(low.toSorted((a, b) => b - a));
  });

  it("lets an arm leave as a thread where the river has no room for one", () => {
    expect(threadOf([11, 11], 2)).toEqual([9, 11]);
    expect(threadOf([4, 9], 5)).toEqual([4, 9]);
    expect(threadOf([0, 0], 0)).toEqual([0, 0]);
  });

  it("widens before those leave who did so while more came", () => {
    const plan = planRiver(flow([step(100), step(130, { left: [loss(15)] })]), 260);
    expect(plan.sections[0]).toMatchObject({ from: [0, 200], to: [0, 260], bends: true });
    expect(plan.falls[0]!.falls[0]!.fall.from[1]).toBe(260);
    // They come out from under the water that goes on, which is all the tongue lies on.
    expect(plan.sections[0]!.under.map(({ of }) => of)).toEqual(["next"]);
  });

  it("stays below its upper edge where more left than there were", () => {
    const plan = planRiver(flow([step(100), step(60, { left: [loss(70), loss(50)] })]), 200);
    for (const { fall } of plan.falls[0]!.falls) {
      expect(fall.from[0]).toBeGreaterThanOrEqual(0);
      expect(fall.from[1]).toBeGreaterThan(fall.from[0]);
    }
  });

  it("gives each its own room under the river, however wide its words are", () => {
    const plan = planRiver(
      flow([step(900), step(880, { left: [loss(12, { words: 90 }), loss(8, { words: 70 })] })]),
      200,
    );
    const [first, second] = plan.falls[0]!.falls;
    expect(second!.fall.at[1] - first!.fall.at[1]).toBe(70 + BESIDE);
    expect(second!.room).toBe(90);
  });

  it("lands them one under another where it stands closer, clear of the words behind", () => {
    const steps = [step(900), step(700, { left: [loss(120), loss(20), loss(60)] })];
    const [closer, beside] = (["close", "across"] as const).map(
      (form) => planRiver(flow(steps), 160, form).falls[0]!.falls,
    );
    closer!.forEach(({ fall }, at) => {
      expect(fall.hangs).toBe(true);
      // The words of the next one begin past the water of this one, which goes on down beside them.
      const next = closer![at + 1];
      if (next) expect(next.fall.at[1]).toBeGreaterThan(fall.at[1] + fall.wide);
    });
    // However many they are, the column is little wider than the words of one.
    const reach = (falls: typeof closer) => falls!.at(-1)!.fall.at[1] + falls!.at(-1)!.room;
    expect(reach(closer)).toBeLessThan(reach(beside) - 60);
    // The same people leave from the same places, whatever they land on.
    expect(closer!.map(({ fall }) => fall.from)).toEqual(beside!.map(({ fall }) => fall.from));
  });
});

describe("a step nobody has counted", () => {
  const trees = flow(
    [
      step(912),
      step(null),
      step(null),
      step(774, { left: [loss(91, { waits: true }), loss(38), loss(9)] }),
      step(433, { left: [loss(341)] }),
    ],
    [630, 214, 68],
  );

  it("has no water, and a bed as wide as what is known to have come through", () => {
    const plan = planRiver(trees, 200);
    expect(plan.sections[1]).toBeNull();
    expect(plan.beds).toEqual([{ from: 1, is: "unknown", band: [0, plan.wide[3]] }]);
  });

  it("lets those who are missed behind it leave where it begins", () => {
    const plan = planRiver(trees, 200);
    expect(plan.falls[0]).toMatchObject({ column: 1 });
    expect(plan.falls[1]).toMatchObject({ column: 4 });
    expect(plan.falls[0]!.falls.at(-1)!.waits).toBe(true);
    expect(plan.falls[0]!.falls[0]!.fall.from[1]).toBe(plan.wide[0]);
  });

  it("lets those leave who are named where nobody is counted any more", () => {
    const plan = planRiver(
      flow([step(100), step(null), step(null, { left: [loss(10), loss(20)] })]),
      200,
    );
    expect(plan.falls).toHaveLength(1);
    expect(plan.falls[0]!.column).toBe(1);
    expect(plan.falls[0]!.falls.every(({ isDrawn }) => isDrawn)).toBe(true);
    // Its bed is as wide as those who may have gone on, and they leave under it, a line for both.
    expect(plan.beds).toEqual([{ from: 1, is: "unknown", band: [0, 140] }]);
    expect(Math.min(...plan.falls[0]!.falls.map(({ fall }) => fall.from[0]))).toBe(139);
  });

  it("is passed over by the step after it", () => {
    const courses = ["count", "unknown", "unknown", "count"] as const;
    expect(sourceOf(courses, 3)).toBe(0);
    expect(sourceOf(courses, 1)).toBe(0);
    expect(sourceOf(["unknown", "count"], 1)).toBe(-1);
    expect(stretchesOf(["unknown", "count", "unknown", "unknown"])).toEqual([
      { from: 0, many: 1 },
      { from: 2, many: 2 },
    ]);
  });
});

describe("who left without a reason", () => {
  it("is a stream of its own, so that the losses add up", () => {
    const steps = [step(500), step(320, { left: [loss(100)] }), step(null), step(300)];
    expect(unnamedLoss(steps, 1)).toBe(80);
    expect(unnamedLoss(steps, 2)).toBe(0);
    expect(unnamedLoss(steps, 3)).toBe(20);
    expect(unnamedLoss(steps, 0)).toBe(0);
  });

  it("is nobody where a new count begins or the step counts nobody", () => {
    expect(unnamedLoss([step(500), step(320, { isFresh: true })], 1)).toBe(0);
    expect(unnamedLoss([step(500), step(false)], 1)).toBe(0);
    expect(unnamedLoss([step(500), step(620)], 1)).toBe(0);
  });

  it("then bends the river into the width of that count", () => {
    const plan = planRiver(flow([step(500), step(320, { isFresh: true }), step(400)]), 200);
    expect(plan.sections[0]).toMatchObject({ bends: true, to: [0, plan.wide[1]] });
    expect(plan.sections[1]).toMatchObject({ bends: true, to: [0, plan.wide[2]] });
    expect(plan.sections[2]).toMatchObject({ bends: false, foot: "round" });
  });
});

describe("what lies under a tongue", () => {
  it("is what goes on and who leaves, each with a light of its own", () => {
    const [first, , third, last] = planRiver(office, 200).sections;
    expect(first!.under.map(({ of }) => of)).toEqual(["next", "gone"]);
    // Those who wait have no water, and catch no light.
    expect(third!.under.map(({ of }) => of)).toEqual(["next"]);
    expect(last!.under.map(({ of }) => of)).toEqual(Array(5).fill("end"));
  });

  it("is nothing at the end of a river, which is round there", () => {
    const plan = planRiver(flow([step(10), step(4, { left: [loss(6)] })]), 200);
    expect(plan.sections[1]).toMatchObject({ foot: "round", under: [] });
  });
});

describe("cutting a band", () => {
  it("fills it to the pixel and keeps a thread for the smallest", () => {
    const slices = cut([0, 100], [900, 1, 99, 0]);
    expect(slices[0]![0]).toBe(0);
    expect(slices.at(-1)![1]).toBe(100);
    expect(wideOf(slices[1]!)).toBe(2);
    expect(wideOf(slices[3]!)).toBe(0);
    slices.slice(1).forEach(([from], at) => expect(from).toBe(slices[at]![1]));
  });

  it("is nothing where nothing is cut", () => {
    expect(cut([0, 100], [0, 0])).toEqual([
      [0, 0],
      [0, 0],
    ]);
  });

  it("draws one line and not two where streams touch", () => {
    const bands: Band[] = [
      [0, 40],
      [40, 60],
      [60, 90],
    ];
    expect(shareBanks(bands, () => true)).toEqual([
      [0, 40],
      [39, 60],
      [59, 90],
    ]);
    // One without water has no edge to share: it takes both from its neighbours.
    expect(shareBanks(bands, (at) => at !== 1)).toEqual([
      [0, 40],
      [39, 61],
      [60, 90],
    ]);
    // One that counts nothing lies between no two.
    expect(
      shareBanks(
        [
          [0, 0],
          [0, 40],
          [40, 40],
          [40, 60],
        ],
        () => true,
      ),
    ).toEqual([
      [0, 0],
      [0, 40],
      [40, 40],
      [39, 60],
    ]);
  });
});

describe("how deep the water is", () => {
  it("deepens from step to step, and more so the fewer are left", () => {
    const depths = depthsOf(office.steps);
    expect(depths).toEqual(depths.toSorted((a, b) => a - b));
    const [, most] = depthsOf([step(100), step(96)]);
    const [, few] = depthsOf([step(100), step(4)]);
    expect(few).toBeGreaterThan(most!);
    for (const deep of depths) expect(deep).toBeLessThan(0.9);
  });

  it("is a step's own where it says so", () => {
    expect(depthsOf([step(100, { deep: 0.4 }), step(50, { deep: 7 })])).toEqual([0.4, 1]);
  });
});
