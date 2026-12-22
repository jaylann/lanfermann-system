import type { WorldMapCountry } from "./types";
import { PLACES } from "./world";

/**
 * Sample figures for the world map stories: the visitors and the orders of a small workshop's
 * site. Written out or made by a formula, so every capture draws the same map.
 */

/** A month of visitors: most of them near by, a few from anywhere, some from very small places. */
export const visitors: readonly WorldMapCountry[] = [
  { code: "DE", value: 1284 },
  { code: "AT", value: 236 },
  { code: "CH", value: 188 },
  { code: "US", value: 121 },
  { code: "NL", value: 74 },
  { code: "FR", value: 58 },
  { code: "IT", value: 41 },
  { code: "GB", value: 39 },
  { code: "PL", value: 27 },
  { code: "LU", value: 24 },
  { code: "BE", value: 22 },
  { code: "ES", value: 17 },
  { code: "DK", value: 14 },
  { code: "SE", value: 12 },
  { code: "CZ", value: 11 },
  { code: "LI", value: 9 },
  { code: "CA", value: 8 },
  { code: "JP", value: 6 },
  { code: "AU", value: 5 },
  { code: "SG", value: 4 },
  { code: "BR", value: 3 },
  { code: "MT", value: 2 },
  { code: "IN", value: 2 },
  { code: "ZA", value: 1 },
];

const sum = visitors.reduce((total, { value }) => total + (value ?? 0), 0);

/** The same with each country's share as its second fact. */
export const visitorsWithShare: readonly WorldMapCountry[] = visitors.map((country) => ({
  ...country,
  detail: new Intl.NumberFormat("de-DE", { style: "percent", maximumFractionDigits: 0 }).format(
    (country.value ?? 0) / sum,
  ),
}));

/** Revenue with the longest name there is at the top, and amounts from one cent to a million. */
export const revenue: readonly WorldMapCountry[] = [
  { code: "GS", value: 1234567.89, detail: "57 %" },
  { code: "BA", value: 412903.4, detail: "19 %" },
  { code: "AE", value: 298411.05, detail: "14 %" },
  { code: "VC", value: 120344.12, detail: "6 %" },
  { code: "DE", value: 98120, detail: "5 %" },
  { code: "CF", value: 4211.9, detail: "0 %" },
  { code: "TT", value: 312.5, detail: "0 %" },
  { code: "PG", value: 1, detail: "0 %" },
  { code: "NZ", value: 0.01, detail: "0 %" },
];

/** An amount for every country there is: many small ones, a few large ones. */
export const everyCountry: readonly WorldMapCountry[] = [...PLACES.keys()]
  .sort()
  .map((code, index) => ({ code, value: Math.round(1.055 ** ((index * 89) % 250)) }));

/** Islands and city states beside one large country. */
export const smallCountries: readonly WorldMapCountry[] = [
  { code: "US", value: 420 },
  { code: "BB", value: 96 },
  { code: "LC", value: 71 },
  { code: "MQ", value: 64 },
  { code: "TT", value: 58 },
  { code: "GD", value: 33 },
  { code: "VC", value: 21 },
  { code: "GP", value: 18 },
  { code: "PR", value: 12 },
  { code: "JM", value: 9 },
];

/** Some of it from no country the map knows: a hidden address, a code of a provider's own. */
export const partlyUnknown: readonly WorldMapCountry[] = [
  ...visitors.slice(0, 8),
  { code: "", value: 37 },
  { code: "T1", value: 5, name: "Tor-Netzwerk" },
];
