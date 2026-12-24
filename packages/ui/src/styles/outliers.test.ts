import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, it } from "vitest";

import { TIERS, TYPE } from "@/components/outliers/plot-layout";

const css = readFileSync(join(import.meta.dirname, "outliers.css"), "utf8");

it("takes the layout of a plot's names at the widths they were laid out for", () => {
  const steps = [...css.matchAll(/@container outliers \(width >= ([\d.]+)rem\) \{([^}]*)\}/g)];
  expect(steps.map(([, from]) => Number(from) * 16)).toEqual(TIERS.map(({ from }) => from));
  steps.forEach(([, , body], at) => {
    const { name } = TIERS[at]!;
    const taken = [...body!.matchAll(/var\(--[a-z]+-([a-z])\)/g)].map(([, tier]) => tier);
    expect(new Set(taken)).toEqual(new Set([name]));
  });
});

it("reserves room for the names in the sizes of the type scale", () => {
  const scale = readFileSync(join(import.meta.dirname, "type.css"), "utf8");
  const size = (name: string) =>
    16 * Number(new RegExp(`--text-${name}: ([\\d.]+)rem;`).exec(scale)?.[1]);
  const { large, small } = TYPE;
  expect([large.amount[0], large.name[0], large.rate[0]]).toEqual(["lg", "sm", "xs"].map(size));
  expect([small.amount[0], small.name[0]]).toEqual(["sm", "xs"].map(size));
});
