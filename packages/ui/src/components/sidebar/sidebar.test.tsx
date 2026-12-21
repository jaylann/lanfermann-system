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
  type SidebarGroupProps,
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

describe("SidebarGroup that folds", () => {
  /** A sidebar with one group that folds, holding the page being read. */
  const sidebar = (group: Partial<SidebarGroupProps>, rail = false) =>
    renderToStaticMarkup(
      <Sidebar aria-label="Hauptnavigation" inline collapsed={rail}>
        <SidebarContent>
          <SidebarGroup title="Verwaltung" collapsible {...group}>
            <SidebarItem href="/auswertung" current>
              Auswertung
            </SidebarItem>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>,
    );

  it("keeps a folded group's entries in the page, hidden", () => {
    const html = sidebar({ defaultOpen: false });
    expect(tag(html, "sidebar-group-panel")).toMatch(/\shidden=""/);
    expect(html).toMatch(/data-slot="sidebar-item"[^>]*aria-current="page"/);
    expect(tag(html, "sidebar-group-title")).toContain('aria-expanded="false"');
  });

  it("stays folded while its app says so", () => {
    expect(tag(sidebar({ open: false, defaultOpen: true }), "sidebar-group-panel")).toMatch(
      /\shidden=""/,
    );
  });

  it("shows its symbols on the rail, where there is no name to fold under", () => {
    const html = sidebar({ defaultOpen: false }, true);
    expect(tag(html, "sidebar-group-panel")).not.toMatch(/\shidden=""/);
    expect(tag(html, "sidebar-group-title")).toContain('aria-expanded="true"');
    expect(tag(html, "sidebar-group-title")).toContain("data-disabled");
  });

  it("keeps the name in the text colour while it folds over the page being read", () => {
    expect(classesOf(tag(sidebar({}), "sidebar-group-title"))).toContain(
      "not-data-panel-open:group-has-[[aria-current]]/section:text-fg",
    );
  });

  it("brings the chevron out under the pointer, and always shows it on touch", () => {
    const chevron = classesOf(tag(sidebar({}), "sidebar-group-chevron"));
    expect(chevron).toEqual(
      expect.arrayContaining([
        "opacity-0",
        "group-hover:opacity-100",
        "pointer-coarse:opacity-100",
      ]),
    );
    const overGroup = classesOf(tag(sidebar({ reveal: "group" }), "sidebar-group-chevron"));
    expect(overGroup).toContain("group-hover/section:opacity-100");
    expect(overGroup).not.toContain("group-hover:opacity-100");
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
