import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Skeleton, SkeletonGroup } from "./skeleton";

describe("a skeleton group", () => {
  it("stands its shapes directly in the box its classes lay out", () => {
    const html = renderToStaticMarkup(
      <SkeletonGroup label="Der Bericht wird gerade geladen." className="flex flex-col gap-6">
        <Skeleton shape="block" className="h-24" />
        <Skeleton shape="block" className="h-16" />
      </SkeletonGroup>,
    );
    // The group's element holds the sentence for assistive tech, then the shapes: no box
    // between them that would keep the gap from reaching them.
    expect(html).toMatch(
      /^<div [^>]*data-slot="skeleton-group"[^>]*class="[^"]*flex flex-col gap-6[^"]*"><span class="sr-only">Der Bericht wird gerade geladen\.<\/span><span data-slot="skeleton"/,
    );
    expect(html.match(/<div/g)).toHaveLength(1);
    expect(html).not.toContain("skeleton-shapes");
  });

  it("gives its breathing to the shapes, not to itself", () => {
    const breathing = renderToStaticMarkup(
      <SkeletonGroup label="Die Angebote werden gerade geladen.">
        <Skeleton />
      </SkeletonGroup>,
    );
    expect(breathing).toContain("[&amp;_[data-slot=skeleton]]:animate-breathe");
    expect(breathing).not.toMatch(/class="[^"]*(?<![:\w-])animate-breathe/);

    for (const light of ["passing", "still"] as const) {
      const html = renderToStaticMarkup(
        <SkeletonGroup label="Die Angebote werden gerade geladen." light={light}>
          <Skeleton />
        </SkeletonGroup>,
      );
      expect(html).toContain(`data-light="${light}"`);
      expect(html).not.toContain("animate-breathe");
    }
  });

  it("is a block as a span, unless its classes lay it out otherwise", () => {
    const span = renderToStaticMarkup(
      <SkeletonGroup as="span" label="Die Beschreibung wird gerade geladen.">
        <Skeleton />
      </SkeletonGroup>,
    );
    expect(span).toMatch(/^<span [^>]*class="[^"]*\bblock\b/);

    const flex = renderToStaticMarkup(
      <SkeletonGroup as="span" label="Die Beschreibung wird gerade geladen." className="flex">
        <Skeleton />
      </SkeletonGroup>,
    );
    expect(flex).toMatch(/^<span [^>]*class="[^"]*\bflex\b/);
    expect(flex).not.toMatch(/^<span [^>]*class="[^"]*\bblock\b/);
  });
});
