import { Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Masked } from "@/components/masked/masked";
import { SkeletonGroup } from "@/components/skeleton/skeleton";
import { LocaleProvider } from "@/locale/locale";

import { Stat, StatGroup, StatLabel, StatValue } from "./stat";
import { isWords } from "./stat-words";

describe("a figure that is still on its way", () => {
  it("draws a placeholder in place of its children and says that it loads", () => {
    const html = renderToStaticMarkup(<StatValue loading>12.480,00 €</StatValue>);
    expect(html).not.toContain("12.480,00 €");
    expect(html).toContain('data-slot="stat-value-placeholder"');
    expect(html).toContain('data-slot="skeleton"');
    expect(html).toContain(">Wird geladen<");
  });

  it("leaves saying it to a skeleton group around it", () => {
    const html = renderToStaticMarkup(
      <SkeletonGroup label="Die Messwerte werden geladen.">
        <StatValue loading />
      </SkeletonGroup>,
    );
    // The group's sentence is read once; each figure's own word is hidden inside one.
    expect(html).toMatch(
      /data-slot="stat-value-loading" class="[^"]*in-data-\[slot=skeleton-group\]:hidden/,
    );
  });

  it("says it in the reader's language", () => {
    const html = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <StatValue loading />
      </LocaleProvider>,
    );
    expect(html).toContain(">Loading<");
  });

  it("keeps the total it is a part of", () => {
    const html = renderToStaticMarkup(
      <StatValue loading total="von 7">
        2
      </StatValue>,
    );
    expect(html).toContain(">von 7<");
    expect(html).not.toMatch(/>2</);
  });

  it("draws the figure and nothing else once it has come", () => {
    const html = renderToStaticMarkup(<StatValue>12.480,00 €</StatValue>);
    expect(html).toContain(">12.480,00 €</p>");
    expect(html).not.toContain("data-loading");
    expect(html).not.toContain("Wird geladen");
  });
});

describe("the mark before a figure's label", () => {
  it("stands before the words", () => {
    const html = renderToStaticMarkup(
      <StatLabel mark={<svg aria-hidden />}>Position bei Google</StatLabel>,
    );
    expect(html).toContain('data-slot="stat-label-mark"');
    expect(html.indexOf("<svg")).toBeLessThan(html.indexOf("Position bei Google"));
  });

  it("keeps no room for a mark that draws nothing", () => {
    for (const mark of [undefined, null, false, []]) {
      const html = renderToStaticMarkup(<StatLabel mark={mark}>Verfügbarkeit</StatLabel>);
      expect(html).not.toContain("stat-label-mark");
      expect(html).toContain(">Verfügbarkeit</p>");
    }
  });
});

describe("a group of figures to assistive tech", () => {
  const roles = (html: string) => [...html.matchAll(/ role="([^"]+)"/g)].map(([, role]) => role);

  it("is a list, and each figure an entry of it", () => {
    const html = renderToStaticMarkup(
      <StatGroup aria-label="Zahlen des Abends">
        <Stat>
          <StatLabel>Besucher</StatLabel>
          <StatValue>318</StatValue>
        </Stat>
        <Stat>
          <StatLabel>Auslastung</StatLabel>
          <StatValue>82 %</StatValue>
        </Stat>
      </StatGroup>,
    );
    expect(roles(html)).toEqual(["list", "listitem", "listitem"]);
  });

  it("stays the same where the caller had given the roles", () => {
    const given = renderToStaticMarkup(
      <StatGroup role="list">
        <Stat role="listitem">
          <StatLabel>Besucher</StatLabel>
        </Stat>
      </StatGroup>,
    );
    const own = renderToStaticMarkup(
      <StatGroup>
        <Stat>
          <StatLabel>Besucher</StatLabel>
        </Stat>
      </StatGroup>,
    );
    expect(given).toBe(own);
  });

  it("gives an entry no role without a list around it", () => {
    const figure = (
      <Stat>
        <StatLabel>Besucher</StatLabel>
      </Stat>
    );
    expect(roles(renderToStaticMarkup(figure))).toEqual([]);
    expect(roles(renderToStaticMarkup(<StatGroup role="group">{figure}</StatGroup>))).toEqual([
      "group",
    ]);
    // Nor a figure that stands in another one, in its tooltip for example.
    expect(
      roles(
        renderToStaticMarkup(
          <StatGroup>
            <Stat>{figure}</Stat>
          </StatGroup>,
        ),
      ),
    ).toEqual(["list", "listitem"]);
  });
});

describe("a group whose entries are not its own to name", () => {
  const roles = (html: string) => [...html.matchAll(/ role="([^"]+)"/g)].map(([, role]) => role);
  const figure = (
    <Stat>
      <StatLabel>Besucher</StatLabel>
      <StatValue>318</StatValue>
    </Stat>
  );

  it("leaves the entries to a caller who said the role", () => {
    const html = renderToStaticMarkup(
      <StatGroup role="list">
        <div role="listitem">{figure}</div>
      </StatGroup>,
    );
    expect(roles(html)).toEqual(["list", "listitem"]);
  });

  it("is no list around a plain element, which a list may not hold", () => {
    const link = <a href="#besucher">{figure}</a>;
    for (const children of [
      link,
      [figure, link].map((each, at) => <Fragment key={at}>{each}</Fragment>),
      <>
        {figure}
        <>
          {null}
          {link}
        </>
      </>,
    ]) {
      expect(roles(renderToStaticMarkup(<StatGroup>{children}</StatGroup>))).toEqual([]);
    }
  });

  it("stays a list around fragments and components that draw a figure", () => {
    const Visitors = () => figure;
    const html = renderToStaticMarkup(
      <StatGroup>
        <>
          {figure}
          {false}
        </>
        <Visitors />
      </StatGroup>,
    );
    expect(roles(html)).toEqual(["list", "listitem", "listitem"]);
  });
});

describe("the box a page may reach for", () => {
  it("still has the class it is reached by", () => {
    const html = renderToStaticMarkup(<StatGroup />);
    expect(html).toMatch(/data-slot="stat-group-figures" class="grid[ "]/);
  });
});

describe("the most in a row", () => {
  it("is as if left out where it is less than one", () => {
    for (const variant of ["ruled", "compact"] as const) {
      const none = renderToStaticMarkup(<StatGroup variant={variant} />);
      for (const max of [0, -2, Number.NaN]) {
        expect(renderToStaticMarkup(<StatGroup variant={variant} max={max} />)).toBe(none);
      }
    }
  });
});

describe("the least width of a tile", () => {
  it("is a length that grows with the letters", () => {
    const html = renderToStaticMarkup(<StatGroup variant="compact" minTileWidth={168} />);
    expect(html).toContain('data-min-tile="168"');
    expect(html).toContain('style="--stat-tile:10.5rem"');
    const both = renderToStaticMarkup(<StatGroup max={3} minTileWidth={208} />);
    expect(both).toContain('style="--stat-most:3;--stat-tile:13rem"');
  });

  it("is as if left out where it is no width", () => {
    for (const variant of ["ruled", "compact"] as const) {
      const none = renderToStaticMarkup(<StatGroup variant={variant} />);
      for (const least of [0, -40, Number.NaN, undefined]) {
        expect(renderToStaticMarkup(<StatGroup variant={variant} minTileWidth={least} />)).toBe(
          none,
        );
      }
    }
  });
});

describe("the label's row", () => {
  const boxes = (html: string) => html.split("self-stretch").length - 1;

  it("holds the label, and the figure's row all the rest", () => {
    const html = renderToStaticMarkup(
      <StatGroup>
        <Stat>
          <StatLabel>Besucher</StatLabel>
          <StatValue>318</StatValue>
          <p>am Samstag</p>
        </Stat>
      </StatGroup>,
    );
    expect(boxes(html)).toBe(2);
    expect(html).toMatch(/Besucher<\/p><\/div><div[^>]*><p[^>]*>318<\/p><p>am Samstag<\/p><\/div>/);
  });

  it("is left out where a figure has no label", () => {
    const html = renderToStaticMarkup(
      <StatGroup>
        <Stat>
          <StatValue>318</StatValue>
        </Stat>
      </StatGroup>,
    );
    expect(boxes(html)).toBe(1);
  });

  it("is not there alone, nor in a compact group that keeps to its columns", () => {
    const figure = (
      <Stat>
        <StatLabel>Besucher</StatLabel>
        <StatValue>318</StatValue>
      </Stat>
    );
    expect(boxes(renderToStaticMarkup(figure))).toBe(0);
    expect(boxes(renderToStaticMarkup(<StatGroup variant="compact">{figure}</StatGroup>))).toBe(0);
    expect(
      boxes(
        renderToStaticMarkup(
          <StatGroup variant="compact" max={3}>
            {figure}
          </StatGroup>,
        ),
      ),
    ).toBe(2);
  });
});

describe("words in a figure's place", () => {
  it("are a text without a digit", () => {
    expect(isWords("Noch nichts gezählt")).toBe(true);
    expect(isWords(["Noch ", <b key="b">nichts</b>, " gezählt"])).toBe(true);
    expect(isWords(<>keine Messwerte</>)).toBe(true);
    expect(isWords(<Masked>Elektro Wagner</Masked>)).toBe(true);
  });

  it("are no figure, no sign and nothing that cannot be read", () => {
    const Total = () => "keine";
    for (const value of [
      "1.284 €",
      12,
      ["heute um ", 14, " Uhr"],
      "–",
      "",
      null,
      <Total key="t" />,
    ]) {
      expect(isWords(value)).toBe(false);
    }
  });

  it("are marked on the value, which may then wrap", () => {
    expect(renderToStaticMarkup(<StatValue>Noch nichts gezählt</StatValue>)).toContain(
      "data-words",
    );
    expect(renderToStaticMarkup(<StatValue>1.284 €</StatValue>)).not.toContain("data-words");
  });
});
