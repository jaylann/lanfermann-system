import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Seam } from "./seam";
import { type SeamDirection, seamOutline, type SeamRaised } from "./seam-outline";

const render = (props: Parameters<typeof Seam>[0]) => renderToStaticMarkup(<Seam {...props} />);

/** The y of every point of an outline, in px at scale 1 in a strip that is `height` high. */
function heights(raised: SeamRaised, direction: SeamDirection, height = 100): number[] {
  return seamOutline[raised][direction]
    .slice("polygon(".length, -1)
    .split(/, (?=0 |100% |calc\()/)
    .map((point) => {
      const y = point.replace(/^(?:calc\(.*?\* var\(--seam-scale\)\)|0|100%) /, "");
      const sum = y.replace(/^calc\(|\)$/g, "").replace(/ \* var\(--seam-scale\)?/, "");
      return sum
        .split(" + ")
        .map((part) => (part === "100%" ? height : Number.parseFloat(part)))
        .reduce((a, b) => a + b, 0);
    });
}

describe("the part that lies on top", () => {
  it("is the one above unless `raised` says otherwise", () => {
    expect(render({ direction: "up", above: "well" })).toBe(
      render({ raised: "above", direction: "up", above: "well" }),
    );
    expect(render({})).toContain('data-raised="above"');
  });

  it("wears its own colour, whichever side of the seam it stands on", () => {
    const colours = { above: "ground", below: "well" } as const;
    const plate = (raised: SeamRaised) =>
      render({ raised, direction: "up", ...colours }).split('data-slot="seam-plate"')[1]!;
    expect(plate("above")).toContain("bg-(--seam-above)");
    expect(plate("above")).not.toContain("bg-(--seam-below)");
    expect(plate("below")).toContain("bg-(--seam-below)");
    expect(plate("below")).not.toContain("bg-(--seam-above)");
  });

  it("has a lit edge when it faces up and a shaded one when it faces down", () => {
    expect(render({ raised: "below" })).toContain("--depth-seam-lit-hi");
    expect(render({ raised: "below" })).not.toContain("--depth-seam-lo");
    expect(render({ raised: "above" })).toContain("--depth-seam-lo");
    expect(render({ raised: "above" })).not.toContain("--depth-seam-lit");
  });

  it("shows the other part's colour in its notch, and nothing under its tongue", () => {
    const fill = (raised: SeamRaised, direction: SeamDirection) =>
      render({ raised, direction })
        .split('data-slot="seam-plate"')[0]!
        .match(/bg-\(--seam-\w+\)/)?.[0];
    expect(fill("above", "up")).toBe("bg-(--seam-below)");
    expect(fill("above", "down")).toBeUndefined();
    expect(fill("below", "down")).toBe("bg-(--seam-above)");
    expect(fill("below", "up")).toBeUndefined();
  });
});

describe("the outline", () => {
  it.each(["down", "up"] as const)("runs the same way %s on the page for both parts", (way) => {
    // Without the two corners on the plate's far side and what stands after it, the edge itself.
    const edge = (raised: SeamRaised) => {
      const all = heights(raised, way).slice(2, 40);
      expect(all.every(Number.isFinite)).toBe(true);
      const highest = Math.min(...all);
      return all.map((y) => Math.round((y - highest) * 100) / 100);
    };
    expect(edge("below")).toEqual(edge("above"));
    const [flat, middle] = [edge("above")[0]!, edge("above")[18]!];
    expect(middle > flat).toBe(way === "down");
  });

  it("reaches past the top of the strip, where WebKit would draw a row across a notch", () => {
    for (const way of ["down", "up"] as const) {
      expect(Math.min(...heights("below", way))).toBeLessThan(0);
    }
  });

  it("closes on the plate's own side, past the end of its strip", () => {
    for (const way of ["down", "up"] as const) {
      expect(heights("above", way).slice(0, 2)).toEqual([-2, -2]);
      expect(heights("below", way).slice(0, 2)).toEqual([102, 102]);
    }
  });
});
