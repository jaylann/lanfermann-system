import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { Rating } from "./rating";

/** What stands on the page as text: all that assistive tech hears, since the drawing is hidden. */
const said = (node: ReactNode) => renderToStaticMarkup(node).replaceAll(/<[^>]*>/g, "");
const english = (node: ReactNode) => said(<LocaleProvider locale="en">{node}</LocaleProvider>);

describe("a rating's words", () => {
  it("are one sentence, in the page's language", () => {
    expect(said(<Rating value={4.6} />)).toBe("4,6 von 5 Sternen");
    expect(english(<Rating value={4.6} />)).toBe("4.6 out of 5 stars");
    expect(said(<Rating value={1} />)).toBe("1 von 5 Sternen");
    expect(said(<Rating value={3} max={10} />)).toBe("3 von 10 Sternen");
  });

  it("have one star where there is only one", () => {
    expect(said(<Rating value={1} max={1} />)).toBe("1 von 1 Stern");
    expect(english(<Rating value={1} max={1} />)).toBe("1 out of 1 star");
  });

  it("say the stars that are drawn, not the number that was given", () => {
    expect(said(<Rating value={9} />)).toBe("5 von 5 Sternen");
    expect(said(<Rating value={4.386} />)).toBe("4,39 von 5 Sternen");
  });

  it("say that there is no rating", () => {
    expect(said(<Rating value={null} />)).toBe("Keine Bewertung");
    expect(english(<Rating value={null} />)).toBe("No rating");
    expect(said(<Rating value={0} />)).toBe("0 von 5 Sternen");
  });

  it("are the caller's own where it has some", () => {
    expect(said(<Rating value={4} label="Four of five, by the jury" />)).toBe(
      "Four of five, by the jury",
    );
  });
});

describe("a rating's drawing", () => {
  it("is hidden from assistive tech, as one drawing", () => {
    const html = renderToStaticMarkup(<Rating value={4.6} />);
    expect(html.match(/data-slot="star-row"/g)).toHaveLength(1);
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"[^>]*data-slot="star-row"/);
    expect(html).not.toContain("aria-label");
  });

  it("is as wide as its stars, whatever is given", () => {
    const width = (node: ReactNode) =>
      /<svg[^>]*\swidth="(\d+)"/.exec(renderToStaticMarkup(node))?.[1];
    expect(width(<Rating value={0} />)).toBe(width(<Rating value={5} />));
    expect(width(<Rating value={null} />)).toBe(width(<Rating value={4.6} />));
    expect(Number(width(<Rating value={3} max={10} />))).toBeGreaterThan(
      Number(width(<Rating value={3} />)),
    );
  });
});
