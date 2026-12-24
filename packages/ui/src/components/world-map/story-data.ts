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

/** Each country with its share of the whole as its second fact. */
function withShare(countries: readonly WorldMapCountry[]): WorldMapCountry[] {
  const sum = countries.reduce((total, { value }) => total + (value ?? 0), 0);
  // One decimal, or the last ones would say „0 %“ for a country that brought someone.
  const percent = new Intl.NumberFormat("de-DE", {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return countries.map((country) => {
    const share = (country.value ?? 0) / sum;
    // Neither may one that brought someone say „0,0 %“.
    const least = share > 0 && share < 0.0005;
    return { ...country, detail: least ? `unter ${percent.format(0.001)}` : percent.format(share) };
  });
}

export const visitorsWithShare = withShare(visitors);

/** The same from countries far apart: no part of the world has most of them. */
export const visitorsFarApart = withShare([
  { code: "US", value: 1180 },
  { code: "DE", value: 964 },
  { code: "JP", value: 731 },
  { code: "BR", value: 522 },
  { code: "GB", value: 208 },
  { code: "AU", value: 96 },
  { code: "CA", value: 71 },
  { code: "FR", value: 38 },
  { code: "SG", value: 24 },
  { code: "KR", value: 19 },
]);

/** Revenue with the longest name there is at the top, and amounts from ten euros to a million. */
export const revenue = withShare([
  { code: "GS", value: 1234567.89 },
  { code: "BA", value: 412903.4 },
  { code: "AE", value: 298411.05 },
  { code: "VC", value: 120344.12 },
  { code: "DE", value: 98120 },
  { code: "CF", value: 42110.9 },
  { code: "TT", value: 3120.5 },
  { code: "PG", value: 1190 },
  { code: "NZ", value: 1084.01 },
]);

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

/**
 * Revenue of which a part came in other currencies: some with a rate, so its amount has a colour,
 * and some without one, which only its text can say.
 */
export const revenueInCurrencies: readonly WorldMapCountry[] = [
  { code: "GB", value: 2140, text: "1.830,00 £", currency: "GBP" },
  { code: "DE", value: 1284.5 },
  { code: "AT", value: 236 },
  { code: "NL", value: 74 },
  { code: "BE", value: 22 },
  { code: "CH", value: null, text: "512,50 CHF", currency: "CHF" },
  { code: "LI", value: null, text: "48,00 CHF", currency: "CHF" },
  { code: "", value: 61, text: "71,00 $", currency: "USD" },
];

/** Some of it from no country the map knows: no code at all, and one that is no country's. */
export const partlyUnknown: readonly WorldMapCountry[] = [
  ...visitors.slice(0, 8),
  { code: "", value: 37 },
  { code: "EU", value: 5, name: "EU, Land unbekannt" },
];

/** All of it from nowhere the map knows. */
export const onlyUnknown: readonly WorldMapCountry[] = partlyUnknown.slice(-2);

/** Most of them from a country of several islands. */
export const visitorsFromIslands = withShare([
  { code: "JP", value: 2140 },
  { code: "KR", value: 186 },
  { code: "TW", value: 121 },
  { code: "US", value: 88 },
  { code: "DE", value: 42 },
  { code: "SG", value: 17 },
]);

/** Each country with a page of its own. */
export const visitorsWithPages: readonly WorldMapCountry[] = visitorsWithShare.map((country) => ({
  ...country,
  href: `#land-${country.code.toLowerCase()}`,
}));
