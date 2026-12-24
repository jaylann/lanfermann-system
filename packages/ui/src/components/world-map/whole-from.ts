import type { TableShowFrom } from "@/components/table/table";

/**
 * From what width of its own on a `WorldMap` opens on the whole world, by the names a table's columns
 * go by (`TableShowFrom`): `"@sm"` (24rem) to `"@4xl"` (56rem). `"@lg"` (32rem, 512px) is where the
 * map's head becomes one row. The screen's sizes are not among them, as the map follows its card.
 */
export type WorldMapWholeFrom = Extract<TableShowFrom, `@${string}`>;

/**
 * The classes of a map that goes by its width: the number its view follows (`--map-whole`,
 * `viewOf`), and which of the key's two words shows. Whole class names, written out, or an app's
 * Tailwind would not find them. The word that is not meant keeps its room, unseen.
 */
export const wholeFromClasses: Record<
  WorldMapWholeFrom,
  { map: string; toWorld: string; toFrame: string }
> = {
  "@sm": {
    map: "@sm/map:[--map-whole:1]",
    toWorld: "@sm/map:invisible",
    toFrame: "invisible @sm/map:visible",
  },
  "@md": {
    map: "@md/map:[--map-whole:1]",
    toWorld: "@md/map:invisible",
    toFrame: "invisible @md/map:visible",
  },
  "@lg": {
    map: "@lg/map:[--map-whole:1]",
    toWorld: "@lg/map:invisible",
    toFrame: "invisible @lg/map:visible",
  },
  "@xl": {
    map: "@xl/map:[--map-whole:1]",
    toWorld: "@xl/map:invisible",
    toFrame: "invisible @xl/map:visible",
  },
  "@2xl": {
    map: "@2xl/map:[--map-whole:1]",
    toWorld: "@2xl/map:invisible",
    toFrame: "invisible @2xl/map:visible",
  },
  "@3xl": {
    map: "@3xl/map:[--map-whole:1]",
    toWorld: "@3xl/map:invisible",
    toFrame: "invisible @3xl/map:visible",
  },
  "@4xl": {
    map: "@4xl/map:[--map-whole:1]",
    toWorld: "@4xl/map:invisible",
    toFrame: "invisible @4xl/map:visible",
  },
};
