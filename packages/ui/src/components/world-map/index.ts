// Public API of @lanfermann/ui/world-map: the map with its outlines, apart from the library's main
// entry (src/index.ts), which must not reach them; `entry.test.ts` checks it. The map's skeleton is
// in the main entry: imported from here, it would bring the outlines along with it.
export type { WorldMapCountry } from "./types";
export type { WorldMapWholeFrom } from "./whole-from";
export { WorldMap, type WorldMapProps, type WorldMapWords } from "./world-map";
