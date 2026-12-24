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

/** Three figures on cards of their own, the first chosen, as the server writes them. */
function cards(layout?: StatTabsListProps["layout"]) {
  return renderToStaticMarkup(
    <Tabs defaultValue="lcp">
      <StatTabsList variant="cards" aria-label="Messwert" layout={layout}>
        <StatTab value="lcp" label="LCP" description="Größtes Element sichtbar" change="Gut">
          2,1 s
        </StatTab>
        <StatTab value="cls" label="CLS" change={false}>
          0,04
        </StatTab>
        <StatTab
          value="inp"
          label="INP"
          nativeButton={false}
          render={<a href="?messwert=inp">INP</a>}
        >
          240 ms
        </StatTab>
      </StatTabsList>
    </Tabs>,
  );
}

describe("stat tabs on cards of their own", () => {
  it("stand one under the other until there is room, in either layout", () => {
    for (const [layout, from] of [
      ["window", "sm"],
      ["container", "@lg"],
    ] as const) {
      const classes = classesOf(cards(layout), "stat-tabs-list");
      expect(classes).toContain("grid-cols-[minmax(min(8rem,40%),1fr)_auto_auto]");
      expect(classes).toContain(`${from}:not-data-squeezed:grid-flow-col`);
      expect(classes).not.toContain("grid-cols-2");
      const tab = classesOf(cards(layout), "stat-tab");
      expect(tab).toContain("grid-cols-subgrid");
      expect(tab).toContain(`${from}:group-not-data-squeezed/stat-tabs:grid-rows-subgrid`);
    }
  });

  it("have no mark before the label, and the second line under it", () => {
    const html = cards();
    expect(html).not.toContain('data-slot="stat-tab-mark"');
    expect(html).toMatch(/LCP<\/span><span data-slot="stat-tab-description"[^>]*>Größtes Element/);
    expect(html.match(/data-slot="stat-tab-description"/g)).toHaveLength(1);
  });

  it("leave no box for a change that draws nothing", () => {
    expect(cards().match(/data-slot="stat-tab-change"/g)).toHaveLength(1);
  });

  it("show the chosen one on the server too: the outline that glides has no place there yet", () => {
    const html = cards();
    expect(tagOf(html, "stat-tabs-indicator")).toMatch(/\shidden=/);
    expect(tagOf(html, "stat-tab")).toMatch(/\sdata-active=/);
    expect(classesOf(html, "stat-tab")).toContain(
      "group-has-[&gt;[data-slot=stat-tabs-indicator][hidden]]/stat-tabs:data-active:after:block",
    );
  });

  it("may be links", () => {
    expect(cards()).toMatch(
      /<a [^>]*href="\?messwert=inp"[^>]*role="tab"|<a [^>]*role="tab"[^>]*href="\?messwert=inp"/,
    );
  });

  it("change nothing about a list without the variant", () => {
    const html = markup();
    expect(tagOf(html, "stat-tabs-list")).not.toContain("data-variant");
    expect(html).toContain('data-slot="stat-tab-mark"');
    expect(html).not.toContain("subgrid");
  });
});
