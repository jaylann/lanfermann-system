import { readFileSync } from "node:fs";

import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { STROKE_SHARE } from "@/components/icon/icon";

import { Star } from "./star";
import { StarRow } from "./star-row";
import { GRID } from "./star-shape";

const html = (node: ReactNode) => renderToStaticMarkup(node);
const size = (node: ReactNode) => {
  const [, width, height] = /<svg[^>]*\swidth="([\d.]+)" height="([\d.]+)"/.exec(html(node)) ?? [];
  return [Number(width), Number(height)];
};
/** What is drawn at each place, in the order of the page. A begun star is both kinds at one place. */
const drawn = (node: ReactNode) => {
  const kinds = new Map<string, Set<string>>();
  for (const [, line, kind] of html(node).matchAll(
    /<path d="M([^"]+)h0" marker-start="url\(#[^)]*?(given|socket)\)"/g,
  )) {
    for (const place of line!.split("L")) {
      kinds.set(place, (kinds.get(place) ?? new Set()).add(kind!));
    }
  }
  return [...kinds.values()].map((kind) =>
    kind.size === 2 ? "begun" : kind.has("given") ? "given" : "empty",
  );
};

describe("a star", () => {
  it("is given unless said otherwise", () => {
    expect(drawn(<Star />)).toEqual(["given"]);
    expect(drawn(<Star fill={0} />)).toEqual(["empty"]);
    expect(drawn(<Star fill={0.4} />)).toEqual(["begun"]);
    expect(drawn(<Star fill={7} />)).toEqual(["given"]);
    expect(drawn(<Star fill={-1} />)).toEqual(["empty"]);
  });

  it("is hidden from assistive tech, or a picture with a name", () => {
    expect(html(<Star />)).toMatch(/<svg[^>]*aria-hidden="true"/);
    const named = html(<Star label="Gemerkt" />);
    expect(named).toMatch(/<svg[^>]*role="img"/);
    expect(named).toMatch(/<svg[^>]*aria-label="Gemerkt"/);
    expect(named).not.toContain("aria-hidden");
  });

  it("takes its name from aria-label and aria-labelledby too", () => {
    for (const named of [
      html(<Star aria-label="Gemerkt" />),
      html(<Star aria-labelledby="gemerkt" />),
      html(<StarRow value={2} aria-label="2 von 5" />),
      html(<StarRow value={2} aria-labelledby="schwierigkeit" />),
    ]) {
      expect(named).toMatch(/<svg[^>]*role="img"/);
      expect(named).toMatch(/<svg[^>]*aria-label(ledby)?="[^"]+"/);
      expect(named).not.toContain("aria-hidden");
    }
    // One that is not there takes neither the label's words nor the hiding away.
    expect(html(<Star label="Gemerkt" aria-label={undefined} />)).toContain('aria-label="Gemerkt"');
    expect(html(<Star aria-label={undefined} />)).toContain('aria-hidden="true"');
  });

  it("has an icon's line in forced colours", () => {
    const line = `forced-colors:[stroke-width:${GRID * STROKE_SHARE}]`;
    expect(html(<Star />)).toContain(line);
    expect(html(<Star fill={0} />)).toContain(line);
  });

  // Two requests count a Server Component's ids from the same number, and a page keeps its layout.
  it("takes its ids on the client", () => {
    const file = readFileSync(new URL("star-drawing.tsx", import.meta.url), "utf8");
    expect(file.startsWith('"use client";')).toBe(true);
  });

  it("is as large as it is told", () => {
    expect(size(<Star />)).toEqual([14, 14]);
    expect(size(<Star size={32} fill={0.5} />)).toEqual([32, 32]);
  });

  it("is the usual size where it is told none that can be drawn", () => {
    for (const none of [0, -3, Number.NaN, Infinity]) {
      expect(size(<Star size={none} fill={0.5} />)).toEqual([14, 14]);
      expect(html(<StarRow value={2.5} size={none} gap={none} />)).not.toMatch(/NaN|Infinity/);
    }
    expect(size(<StarRow value={3} gap={0} />)).toEqual([70, 14]);
    expect(size(<StarRow value={3} gap={Number.NaN} />)).toEqual([78, 14]);
  });

  it("takes its tone, and a colour of the caller's in its place", () => {
    expect(html(<Star tone="accent" />)).toContain("text-accent");
    const own = html(<Star className="text-info" />);
    expect(own).toContain("text-info");
    expect(own).not.toContain("text-fg-body");
  });
});

describe("a row of stars", () => {
  it("draws every star, the given ones first", () => {
    expect(drawn(<StarRow value={2.5} />)).toEqual(["given", "given", "begun", "empty", "empty"]);
    expect(drawn(<StarRow value={3} count={3} />)).toEqual(["given", "given", "given"]);
    expect(drawn(<StarRow value={0} count={2} />)).toEqual(["empty", "empty"]);
    expect(drawn(<StarRow value={9} count={2} />)).toEqual(["given", "given"]);
  });

  it("is as wide and as high as its stars and their gaps", () => {
    expect(size(<StarRow value={3} />)).toEqual([78, 14]);
    expect(size(<StarRow value={3} count={10} columns={5} size={20} gap={10} />)).toEqual([
      140, 50,
    ]);
    expect(size(<StarRow value={3} count={7} rows={3} />)).toEqual([46, 46]);
  });

  it("is one drawing, whose parts no other on the page shares", () => {
    const ids = [
      ...html(
        <>
          <StarRow value={2.5} />
          <StarRow value={2.5} size={20} />
          <Star fill={0.5} />
        </>,
      ).matchAll(/\sid="([^"]+)"/g),
    ].map(([, id]) => id);
    expect(ids).toHaveLength(9);
    expect(new Set(ids).size).toBe(9);
  });

  // A list draws hundreds of ratings: every element here is one for each of them.
  it("is the same few elements, however many stars there are", () => {
    const elements = (node: ReactNode) => html(node).match(/<[a-z]/gi)!.length;
    expect(elements(<StarRow value={3} />)).toBeLessThan(20);
    expect(elements(<StarRow value={30} count={50} />)).toBe(elements(<StarRow value={3} />));
    expect(html(<StarRow value={3} />)).not.toContain("<use");
  });
});
