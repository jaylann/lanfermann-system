import { describe, expect, it } from "vitest";

import { starsGiven, starsWidth } from "./rating-value";

describe("the stars of a rating", () => {
  it("are none without one, which is not a rating of 0", () => {
    expect(starsGiven(null)).toEqual({ max: 5, given: null, whole: 0, begun: 0 });
    expect(starsGiven(Number.NaN, 3)).toEqual({ max: 3, given: null, whole: 0, begun: 0 });
    expect(starsGiven(0)).toEqual({ max: 5, given: 0, whole: 0, begun: 0 });
    expect(starsGiven(4.6)).toEqual({ max: 5, given: 4.6, whole: 4, begun: 0.6 });
  });
});

describe("the width of a row of stars", () => {
  it("holds every star and the gaps between them", () => {
    expect(starsWidth(5)).toBe(78);
    expect(starsWidth(1)).toBe(14);
  });
});
