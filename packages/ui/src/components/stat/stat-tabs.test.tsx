import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Tabs } from "@/components/tabs/tabs";

import { StatTab, StatTabsList, type StatTabsListProps } from "./stat-tabs";

/** The classes of the list's element, wherever its attributes stand in the tag. */
function listClasses(layout?: StatTabsListProps["layout"]) {
  const html = renderToStaticMarkup(
    <Tabs defaultValue="besuche">
      <StatTabsList aria-label="Kennzahl" layout={layout}>
        <StatTab value="besuche" label="Besuche">
          1.284
        </StatTab>
        <StatTab value="impressionen" label="Impressionen">
          31.906
        </StatTab>
      </StatTabsList>
    </Tabs>,
  );
  const tag = /<div[^>]*data-slot="stat-tabs-list"[^>]*>/.exec(html)?.[0] ?? "";
  return /class="([^"]*)"/.exec(tag)?.[1]?.split(" ") ?? [];
}

describe("a list of stat tabs", () => {
  it("goes by the window unless told otherwise: two abreast, one row from sm", () => {
    const classes = listClasses();
    expect(classes).toEqual(
      expect.arrayContaining([
        "grid-cols-2",
        "sm:auto-cols-fr",
        "sm:grid-flow-col",
        "sm:grid-cols-none",
      ]),
    );
    expect(classes.some((each) => each.startsWith("@"))).toBe(false);
    expect(listClasses("window")).toEqual(classes);
  });

  it("goes by the nearest container with `container`: one row from @lg", () => {
    const classes = listClasses("container");
    expect(classes).toEqual(
      expect.arrayContaining([
        "grid-cols-2",
        "@lg:auto-cols-fr",
        "@lg:grid-flow-col",
        "@lg:grid-cols-none",
      ]),
    );
    expect(classes.some((each) => each.startsWith("sm:"))).toBe(false);
    // The list does not measure itself: it keeps taking its figures' width.
    expect(classes).not.toContain("@container");
  });
});
