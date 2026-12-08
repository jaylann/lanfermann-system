import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SideNavTree, SideNavTreeItem } from "./side-nav-tree";

type ItemProps = Partial<ComponentProps<typeof SideNavTreeItem>>;

/** A folder with one subfolder, as a server draws it. */
const folder = (props: ItemProps) =>
  renderToStaticMarkup(
    <SideNavTree aria-label="Ordner">
      <SideNavTreeItem
        href="#kunden"
        sub={<SideNavTreeItem href="#kunden/huber">Schreinerei Huber</SideNavTreeItem>}
        {...props}
      >
        Kunden
      </SideNavTreeItem>
    </SideNavTree>,
  );

/** The opening tags of the parts with this `data-slot`, in the order they stand. */
const tags = (html: string, slot: string) =>
  html.match(new RegExp(`<[a-z]+[^>]*data-slot="${slot}"[^>]*>`, "g")) ?? [];
/** The classes of a tag, one by one. */
const classesOf = (tag: string) => (/class="([^"]*)"/.exec(tag)?.[1] ?? "").split(" ");
const positioned = ["relative", "absolute", "fixed", "sticky"];

describe("SideNavTreeItem with openLocked", () => {
  it("keeps its subplaces shown, whatever `open` says", () => {
    const html = folder({ open: false, openLocked: true });
    expect(html).toContain("Schreinerei Huber");
    expect(tags(html, "side-nav-tree-toggle")[0]).toContain('aria-expanded="true"');
  });

  it("rests its chevron, which stays a stop for Tab and says it cannot be used", () => {
    const [toggle = ""] = tags(folder({ openLocked: true }), "side-nav-tree-toggle");
    expect(toggle).toContain('aria-disabled="true"');
    // The disabled look comes with `data-disabled` (`disclosureChevron`).
    expect(toggle).toContain('data-disabled=""');
    // Not the native attribute, which would take the chevron out of the tab order.
    expect(toggle).not.toMatch(/\sdisabled[=\s>]/);
  });

  it("has a live chevron without the lock, and follows `open` and `defaultOpen`", () => {
    const [toggle = ""] = tags(folder({ open: false }), "side-nav-tree-toggle");
    expect(toggle).not.toContain("aria-disabled");
    expect(toggle).not.toContain("data-disabled");
    expect(folder({ open: false })).not.toContain("Schreinerei Huber");
    expect(folder({ open: true })).toContain("Schreinerei Huber");
    expect(folder({ defaultOpen: true })).toContain("Schreinerei Huber");
    expect(folder({})).not.toContain("Schreinerei Huber");
  });
});

describe("the rows of a SideNavTree", () => {
  const html = folder({ defaultOpen: true });

  it("reach over their whole item: the item is positioned, the link and its line are not", () => {
    const items = tags(html, "side-nav-tree-item");
    expect(items).toHaveLength(2);
    for (const item of items) expect(classesOf(item)).toContain("relative");
    for (const tag of [...tags(html, "side-nav-tree-link"), ...tags(html, "side-nav-tree-row")]) {
      expect(classesOf(tag).filter((name) => positioned.includes(name))).toEqual([]);
    }
    for (const link of tags(html, "side-nav-tree-link")) {
      expect(classesOf(link)).toEqual(
        expect.arrayContaining(["before:absolute", "before:inset-0"]),
      );
    }
  });

  it("touch: no list keeps a gap or a padding below its rows", () => {
    const lists = html.match(/<ul[^>]*>/g) ?? [];
    expect(lists).toHaveLength(2);
    for (const list of lists) {
      expect(classesOf(list).filter((name) => /^(gap|pb|py)-/.test(name))).toEqual([]);
    }
  });
});
