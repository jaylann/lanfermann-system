import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, it } from "vitest";

import { TIERS } from "@/components/track-record/layout";

const css = readFileSync(join(import.meta.dirname, "track-record.css"), "utf8");
/** What the plot says of itself from each width of the figure on, in rem. */
const steps = (() => {
  const [, first] = /@utility track-tiers \{([^@]*)@container/.exec(css)!;
  const later = [...css.matchAll(/@container track \(width >= ([\d.]+)rem\) \{([^}]*)\}/g)];
  const said: Record<string, string> = {};
  return [
    [0, first!] as const,
    ...later.map(([, from, body]) => [Number(from), body!] as const),
  ].map(([from, body]) => {
    for (const [, name, value] of body.matchAll(/--([a-z-]+):([^;]*);/g))
      said[name!] = value!.trim();
    return { from, ...said };
  }) as ({ from: number; side: string } & Record<`tier-${string}`, string>)[];
})();

it("lets one layout of a track record through at a time, from the width it was worked out for", () => {
  const open = steps.map((step) =>
    TIERS.filter(({ name }) => step[`tier-${name}`] === "initial").map(({ name }) => name),
  );
  expect(open.every((names) => names.length === 1)).toBe(true);
  const from = (name: string) => steps[open.findIndex(([one]) => one === name)]!.from;
  for (const tier of TIERS) expect(from(tier.name)).toBe(tier.from);
  // One that is shut is empty and not left out, or its places would fall back to nothing.
  for (const step of steps)
    for (const { name } of TIERS) expect(["", "initial"]).toContain(step[`tier-${name}`]);
});

it("never finds a plot narrower than the one its layout was worked out for", () => {
  for (const step of steps) {
    const tier = TIERS.find(({ name }) => step[`tier-${name}`] === "initial")!;
    // The narrowest figure there is stands on the smallest phone.
    if (step.from === 0) continue;
    expect((step.from - Number.parseFloat(step.side)) * 16).toBeGreaterThanOrEqual(tier.plot);
  }
});
