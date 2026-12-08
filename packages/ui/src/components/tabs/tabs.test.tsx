import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Tab, Tabs, TabsList, type TabsListProps } from "./tabs";

/** The list's tag and the classes of the list and of its highlight. */
function parts(overflow?: TabsListProps["overflow"]) {
  const html = renderToStaticMarkup(
    <Tabs defaultValue="kommentare">
      <TabsList aria-label="Abschnitte" overflow={overflow}>
        <Tab value="kommentare">Kommentare</Tab>
        <Tab value="details">Details</Tab>
      </TabsList>
    </Tabs>,
  );
  const tagOf = (slot: string) =>
    new RegExp(`<[a-z]+[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? "";
  const classesOf = (tag: string) => /class="([^"]*)"/.exec(tag)?.[1]?.split(" ") ?? [];
  const list = tagOf("tabs-list");
  return {
    list,
    listClasses: classesOf(list),
    highlightClasses: classesOf(tagOf("tabs-indicator")),
  };
}

describe("a list of tabs", () => {
  it("scrolls by default: one row, faded edges, the highlight placed from the top", () => {
    const { list, listClasses, highlightClasses } = parts();
    expect(list).toContain('data-scroll-fade="x"');
    expect(listClasses).toEqual(
      expect.arrayContaining([
        "-m-1",
        "max-w-[calc(100%+0.5rem)]",
        "p-1",
        "overflow-x-auto",
        "[scrollbar-width:none]",
      ]),
    );
    expect(listClasses).not.toContain("flex-wrap");
    expect(highlightClasses).toContain("top-(--active-tab-top)");
    expect(highlightClasses).not.toContain("translate-y-(--active-tab-top)");
    expect(parts("scroll")).toEqual(parts());
  });

  it("wraps on request: no scrolling and no fade, the same box, a highlight that goes down", () => {
    const { list, listClasses, highlightClasses } = parts("wrap");
    expect(list).not.toContain("data-scroll-fade");
    expect(listClasses).toContain("flex-wrap");
    expect(listClasses).not.toContain("overflow-x-auto");
    expect(listClasses).toEqual(
      expect.arrayContaining(["-m-1", "max-w-[calc(100%+0.5rem)]", "p-1"]),
    );
    expect(highlightClasses).toEqual(
      expect.arrayContaining([
        "top-0",
        "translate-x-(--active-tab-left)",
        "translate-y-(--active-tab-top)",
      ]),
    );
    expect(highlightClasses).toContain("transition-[translate,width]");
  });
});
