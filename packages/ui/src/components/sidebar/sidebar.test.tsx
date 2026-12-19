import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Logomark } from "@/components/logo/logomark";
import { Wordmark } from "@/components/logo/wordmark";

import {
  Sidebar,
  SidebarBack,
  SidebarBrand,
  SidebarButton,
  SidebarContent,
  SidebarGroup,
  SidebarItem,
} from "./sidebar";

/** The opening tag of the part with this `data-slot`, or "" without one. */
const tag = (html: string, slot: string) =>
  new RegExp(`<[a-z]+[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? "";
/** The classes of a tag, one by one. */
const classesOf = (open: string) => (/class="([^"]*)"/.exec(open)?.[1] ?? "").split(" ");

const brandRow = renderToStaticMarkup(
  <SidebarButton
    menu
    wordmark={<Wordmark variant="short" size={20} />}
    mark={<Logomark size={20} />}
  >
    Lanfermann
  </SidebarButton>,
);

describe("SidebarButton with a wordmark", () => {
  it("shows the word and the mark, and reads neither", () => {
    for (const slot of ["sidebar-brand-wordmark", "sidebar-brand-mark"]) {
      expect(tag(brandRow, slot)).toContain('aria-hidden="true"');
    }
    expect(brandRow).toContain('data-slot="wordmark"');
    expect(brandRow).toContain('data-slot="logomark"');
  });

  it("keeps its name in the row, read but not shown", () => {
    expect(classesOf(tag(brandRow, "sidebar-label"))).toEqual(["sr-only"]);
    expect(brandRow).toMatch(/data-slot="sidebar-label"[^>]*>Lanfermann</);
  });

  it("keeps the row's chevrons, and marks itself as the brand's row", () => {
    expect(tag(brandRow, "sidebar-detail")).not.toBe("");
    expect(tag(brandRow, "sidebar-button")).toContain('data-brand=""');
  });

  it("crossfades as a SidebarBrand does, with the same classes", () => {
    const link = renderToStaticMarkup(<SidebarBrand href="/" />);
    expect(classesOf(tag(brandRow, "sidebar-brand-mark"))).toEqual(
      classesOf(tag(link, "sidebar-brand-mark")),
    );
    expect(classesOf(tag(brandRow, "sidebar-brand-wordmark"))).toEqual(
      expect.arrayContaining(classesOf(tag(link, "sidebar-brand-wordmark"))),
    );
  });
});

describe("SidebarButton without a wordmark", () => {
  it("is the plain row: its name shown, no brand parts", () => {
    const html = renderToStaticMarkup(
      <SidebarButton menu mark={<Logomark size={20} />}>
        Maria Huber
      </SidebarButton>,
    );
    expect(classesOf(tag(html, "sidebar-label"))).not.toContain("sr-only");
    expect(html).not.toContain("sidebar-brand");
    expect(tag(html, "sidebar-button")).not.toContain("data-brand");
  });
});

describe("SidebarContent with a level", () => {
  const html = renderToStaticMarkup(
    <Sidebar aria-label="Hauptnavigation">
      <SidebarContent level={1}>
        <SidebarGroup>
          <SidebarBack href="/" />
        </SidebarGroup>
        <SidebarGroup title="Einstellungen">
          <SidebarItem href="/team" current>
            Team
          </SidebarItem>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>,
  );

  it("shows the level a page loads on without an entrance", () => {
    const list = tag(html, "sidebar-list");
    expect(list).not.toBe("");
    expect(list).not.toContain("data-from");
    expect(classesOf(list).some((name) => name.includes("starting:"))).toBe(false);
  });

  it("has the way back as an entry, with the library's word", () => {
    expect(html).toMatch(/data-back=""/);
    expect(html).toMatch(/data-slot="sidebar-label"[^>]*>Zurück</);
  });
});
