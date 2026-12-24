import type { CSSProperties } from "react";

import { css, type Place } from "./shapes";

/**
 * One drawing for every width: a lying part is laid out for a few widths of its box (`TIERS`), and what
 * two of these layouts have in common is one element, with the numbers in which they differ. A container
 * query says which numbers count and which elements show (`shortfall-tiered` in `shortfall.css`), so the
 * server draws the final picture and nothing is measured, and a key stays the same key, with the focus
 * on it, while its box grows narrower. Pure and server-safe.
 */

/** What of an element differs from width to width, as the custom properties its CSS reads. */
export type Look = Readonly<Record<`--${string}`, string>>;

/**
 * From one place of the bar to another, for `shortfall-stretch` and `shortfall-band`: at least so many px
 * long, so that what brings anything is seen.
 */
export const spanOf = (from: Place, to: Place, least = 0): Look => ({
  "--from": css(from),
  "--to": css(to),
  "--least": `${least}px`,
});

/**
 * What one place holds where that differs from width to width, each once, by its `id`: the place stays one
 * element, which moves on when the data changes, and only what is in it is another.
 */
export const variants = <Item>(
  at: readonly (Item | undefined)[],
  id: (item: Item) => string,
): Shared<Item>[] =>
  shared(
    at.map((item) => (item === undefined ? [] : [item])),
    (item) => ({ id: id(item), name: "" }),
  );

/** The attributes of an element that takes `looks[tier]` at each width; without one it is not there. */
export function tiered(looks: readonly (Look | undefined)[]): {
  "data-tiers"?: string;
  style: CSSProperties;
} {
  const shown = looks.flatMap((look, tier) => (look ? [{ look, tier }] : []));
  const style: Record<string, string> = {};
  for (const [name, first] of Object.entries(shown[0]?.look ?? {})) {
    if (shown.every(({ look }) => look[name as keyof Look] === first)) style[name] = first;
    else for (const { look, tier } of shown) style[`${name}-${tier}`] = look[name as keyof Look]!;
  }
  return {
    "data-tiers":
      shown.length === looks.length ? undefined : shown.map(({ tier }) => tier).join(" "),
    style: style,
  };
}

/** Something that stands in one or more of the layouts, with what it is in each of them. */
export type Shared<Item> = {
  key: string;
  /** What it is where it stands first, from the widest layout on. */
  item: Item;
  at: readonly (Item | undefined)[];
};

/**
 * The things of several layouts as one list, in which each layout finds its own in their order: what has
 * the same `id` in two of them is one thing. Those that differ but have one `name` are told apart by a
 * number, the widest layout's first, so that a thing keeps its key as long as the layouts are alike.
 */
export function shared<Item>(
  layouts: readonly (readonly Item[])[],
  of: (item: Item, place: number) => { id: string; name: string },
): Shared<Item>[] {
  type Found = { id: string; name: string; key: string; at: (Item | undefined)[]; item: Item };
  const found: Found[] = [];
  for (const [tier, layout] of [...layouts.entries()].reverse()) {
    // Behind the one before it in this layout.
    let next = 0;
    layout.forEach((item, place) => {
      const { id, name } = of(item, place);
      let where = found.findIndex((each) => each.id === id);
      if (where === -1) {
        where = next;
        const alike = found.filter((each) => each.name === name).length;
        const at = layouts.map(() => undefined);
        // The number first: a name may end in one.
        found.splice(where, 0, { id, name, key: `${alike} ${name}`, at, item });
      }
      found[where]!.at[tier] = item;
      next = where + 1;
    });
  }
  return found;
}
