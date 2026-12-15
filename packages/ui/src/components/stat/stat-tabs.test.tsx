import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Tabs } from "@/components/tabs/tabs";

import { StatTab, StatTabsList, type StatTabsListProps } from "./stat-tabs";

/** Two figures as the server writes them, the second with how it moved. */
function markup(layout?: StatTabsListProps["layout"]) {
  return renderToStaticMarkup(
    <Tabs defaultValue="besuche">
      <StatTabsList aria-label="Kennzahl" layout={layout}>
        <StatTab value="besuche" label="Besuche">
          1.284
        </StatTab>
        <StatTab value="impressionen" label="Impressionen" change={<span>+4 %</span>}>
          31.906
        </StatTab>
      </StatTabsList>
    </Tabs>,
  );
}

/** The opening tag of the first part `slot` names. */
function tagOf(html: string, slot: string) {
  return new RegExp(`<[a-z]+[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? "";
}

/** The classes of the first part `slot` names, wherever its attributes stand in the tag. */
function classesOf(html: string, slot: string) {
  return /class="([^"]*)"/.exec(tagOf(html, slot))?.[1]?.split(" ") ?? [];
}

/** The classes of the list's element. */
function listClasses(layout?: StatTabsListProps["layout"]) {
  return classesOf(markup(layout), "stat-tabs-list");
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

  it("stands two abreast where its row has no room, in either layout", () => {
    for (const layout of ["window", "container"] as const) {
      expect(listClasses(layout)).toEqual(
        expect.arrayContaining([
          "group/stat-tabs",
          "data-squeezed:grid-flow-row",
          "data-squeezed:grid-cols-2",
        ]),
      );
    }
  });

  it("is written by the server as its classes say: whether a row has room is measured later", () => {
    // The attributes, not the classes that name them.
    expect(tagOf(markup(), "stat-tabs-list")).not.toMatch(/\sdata-(squeezed|measuring)[\s=>]/);
  });

  it("gives a figure a box as wide as the figure, and a change one line while it measures", () => {
    const html = markup();
    expect(classesOf(html, "stat-tab-value")).toEqual(
      expect.arrayContaining(["justify-self-start", "whitespace-nowrap"]),
    );
    expect(classesOf(html, "stat-tab-change")).toContain("group-data-measuring/stat-tabs:w-max");
  });
});
