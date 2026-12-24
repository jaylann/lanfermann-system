import { COMING, FAULT, GONE, type RiverPlan, type Under } from "./across-plan";
import type { Band } from "./across-shape";
import { lossesAt, type RiverView } from "./across-view";
import type { Light, Look, RiverPart } from "./across-water";

/** The least a stream is to catch light under a tongue, in px. */
const LIT = 7;

/**
 * How each part of the water looks: how deep it is, and whether it is lit, chosen or steps back.
 * `hasColours`: with `tone="accent"`, where a fault has a colour of its own.
 */
export function looksOf(
  view: RiverView,
  plan: RiverPlan,
  lit: RiverPart | null,
  chosen: RiverPart | null,
  hasColours: boolean,
) {
  const last = plan.sections.findLast((section) => section !== null)?.deep ?? COMING;
  const at = (part: RiverPart, deep: number, tone?: Look["tone"]): Look => ({
    part,
    is: lit === null ? undefined : lit === part ? "lit" : "quiet",
    // In a grey river a fault is told by its words alone: its water is as any other's.
    deep: tone && hasColours ? FAULT : deep,
    tone,
  });
  const looks = {
    door: (door: number) => at(`door ${door}`, COMING),
    /** Where they join: lit with any of them, and no part of one alone. */
    mouth: (): Look => ({
      is: lit === null ? undefined : lit.startsWith("door") ? "lit" : "quiet",
      deep: COMING,
    }),
    /** Between a step's line and the next. */
    step: (step: number): Look => ({
      ...at(`step ${step}`, plan.sections[step]?.deep ?? COMING),
      chosen: chosen === `step ${step}`,
    }),
    /** Who leaves at a column's line belongs to the way they did not go: it is lit with them. */
    loss: (column: number, loss: number): Look => ({
      ...at(passageTo(view, column), GONE, lossesAt(view, column)?.losses[loss]?.tone),
      gone: true,
    }),
    end: (end: number) => at(`end ${end}`, last, view.ends[end]?.tone),
  };
  /**
   * What lies under a tongue at a column's line, and catches its light. Side by side, water of one
   * tone is one as far as the light goes; what is no wider than a thread is all edge and has none.
   */
  const lights = (column: number, under: readonly Under[]): Light[] => {
    const runs: { look: Look; band: Band }[][] = [];
    for (const { band, of, at } of under.toSorted((a, b) => a.band[0] - b.band[0])) {
      const look =
        of === "next" ? looks.step(at) : of === "end" ? looks.end(at) : looks.loss(column, at);
      const run = runs.at(-1);
      const before = run?.at(-1);
      const isOne =
        before !== undefined &&
        before.look.deep === look.deep &&
        !before.look.gone &&
        !look.gone &&
        band[0] - before.band[1] <= 1;
      if (run && isOne) run.push({ look, band });
      else runs.push([{ look, band }]);
    }
    return runs
      .filter((run) => run.at(-1)!.band[1] - run[0]!.band[0] >= LIT)
      .flatMap((run) =>
        run.map(({ look, band }, i) => ({
          ...look,
          band,
          goesOn: [i > 0, i < run.length - 1] as const,
        })),
      );
  };
  return { ...looks, lights };
}
export type Looks = ReturnType<typeof looksOf>;

/**
 * The way that ends at a column's line, by the column its share stands in: the one before, or the
 * column itself where nobody has counted it, for then who is missed behind it left somewhere in it.
 */
export function passageTo({ stretches }: RiverView, column: number): RiverPart {
  const isSilent = stretches.some(({ from }) => from === column);
  return `step ${isSilent ? column : Math.max(0, column - 1)}`;
}
