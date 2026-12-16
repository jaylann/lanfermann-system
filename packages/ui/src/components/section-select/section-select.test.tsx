import { Layers01Icon } from "@hugeicons/core-free-icons";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, expectTypeOf, it } from "vitest";

import { type SectionEntry, type SectionOption, SectionSelect } from "./section-select";

type View = "kommentare" | "pruefungen" | "details";

const VIEWS: readonly SectionOption<View>[] = [
  { value: "kommentare", label: "Kommentare", badge: <span data-badge="">3</span> },
  { value: "pruefungen", label: "Prüfungen" },
  { value: "details", label: "Details" },
];

const render = (props: { value?: View; corner?: "start" | "end"; disabled?: boolean } = {}) =>
  renderToStaticMarkup(
    <SectionSelect
      value={props.value ?? "pruefungen"}
      onValueChange={() => {}}
      sections={VIEWS}
      label="Bereich"
      corner={props.corner}
      disabled={props.disabled}
    />,
  );

/** Where the chevron stands in the trigger, against the label it shows. */
const order = (html: string, label: string) => {
  const chevron = html.indexOf('data-slot="section-select-chevron"');
  const text = html.indexOf(`>${label}<`);
  expect(chevron, "chevron").toBeGreaterThan(-1);
  expect(text, "label").toBeGreaterThan(-1);
  return chevron < text ? "chevron first" : "label first";
};

describe("SectionSelect", () => {
  it("shows the current section in the trigger", () => {
    const html = render();
    expect(html).toContain(">Prüfungen<");
    // The list is closed: the other sections are not drawn.
    expect(html).not.toContain(">Details<");
  });

  it("falls back to the first section when the value is none of them", () => {
    const html = renderToStaticMarkup(
      <SectionSelect
        value="kommentare"
        onValueChange={() => {}}
        sections={VIEWS.slice(1)}
        label="Bereich"
      />,
    );
    expect(html).toContain(">Prüfungen<");
    expect(html).not.toContain(">Kommentare<");
  });

  it("shows the current section's badge beside its label", () => {
    expect(render({ value: "kommentare" })).toContain('data-badge="">3<');
    expect(render({ value: "details" })).not.toContain("data-badge");
  });

  it("puts the chevron after the label at the start corner", () => {
    expect(order(render(), "Prüfungen")).toBe("label first");
    expect(render()).toContain('data-corner="start"');
  });

  it("puts the chevron before the label at the end corner", () => {
    expect(order(render({ corner: "end" }), "Prüfungen")).toBe("chevron first");
    expect(render({ corner: "end" })).toContain('data-corner="end"');
  });

  it("names the trigger with what it chooses among, then the section it shows", () => {
    // Named from its content, unseen prefix first: the badge's words stay in the name.
    const html = render({ value: "kommentare" });
    expect(html).toContain('<span class="sr-only">Bereich: </span>');
    expect(html.indexOf("sr-only")).toBeLessThan(html.indexOf(">Kommentare<"));
    expect(html).not.toMatch(/aria-label|aria-description/);
  });

  it("says the trigger is busy while busy, and keeps it usable", () => {
    const busy = renderToStaticMarkup(
      <SectionSelect
        value="details"
        onValueChange={() => {}}
        sections={VIEWS}
        label="Bereich"
        busy
      />,
    );
    expect(busy).toContain('aria-busy="true"');
    expect(busy).not.toContain('data-disabled=""');
    expect(render()).not.toContain("aria-busy");
  });

  it("leaves a section's detail out of the trigger", () => {
    const html = renderToStaticMarkup(
      <SectionSelect
        value="details"
        onValueChange={() => {}}
        sections={[{ value: "details", label: "Details", detail: "vor 2 Tagen" }]}
        label="Bereich"
      />,
    );
    expect(html).toContain(">Details<");
    expect(html).not.toContain("vor 2 Tagen");
  });

  it("disables the trigger when disabled", () => {
    expect(render({ disabled: true })).toContain('data-disabled=""');
    expect(render()).not.toContain('data-disabled=""');
  });

  it("tells the chosen value as the sections' own type", () => {
    // Checked by the type checker: a page's `View` comes back as a `View`, not a string.
    const select = (
      <SectionSelect
        value="details"
        onValueChange={(next) => expectTypeOf(next).toEqualTypeOf<View>()}
        sections={VIEWS}
        label="Bereich"
      />
    );
    expect(renderToStaticMarkup(select)).toContain(">Details<");
  });

  describe("with groups and marks", () => {
    type Service = "alle" | "claude" | "github";
    const tile = (name: string) => <svg data-tile={name} />;
    const CALLS: readonly SectionEntry<Service>[] = [
      { value: "alle", label: "Alle Aufrufe" },
      { label: "Dienste", sections: [{ value: "claude", label: "Claude", mark: tile("claude") }] },
      { label: "Integrationen", sections: [{ value: "github", label: "GitHub" }] },
    ];
    const renderCalls = (value: Service, sections: readonly SectionEntry<Service>[] = CALLS) =>
      renderToStaticMarkup(
        <SectionSelect value={value} onValueChange={() => {}} sections={sections} label="Dienst" />,
      );

    it("finds the current section inside a group, and names the group only unseen", () => {
      const html = renderCalls("github");
      expect(html).toContain(">GitHub<");
      // The group's heading is in the trigger's name, not in what it shows.
      expect(html).toContain('<span class="sr-only">Dienst (Integrationen): </span>');
      expect(html.match(/Integrationen/g)).toHaveLength(1);
    });

    it("names no group for a section that stands under none", () => {
      expect(renderCalls("alle")).toContain('<span class="sr-only">Dienst: </span>');
    });

    it("tells two sections of one name in two groups apart by their group", () => {
      type Call = "dienste-aus" | "integrationen-aus";
      const twins: readonly SectionEntry<Call>[] = [
        { label: "Dienste", sections: [{ value: "dienste-aus", label: "Anrufe aus" }] },
        { label: "Integrationen", sections: [{ value: "integrationen-aus", label: "Anrufe aus" }] },
      ];
      const name = (value: Call) =>
        /<span class="sr-only">([^<]*)<\/span>/.exec(
          renderToStaticMarkup(
            <SectionSelect
              value={value}
              onValueChange={() => {}}
              sections={twins}
              label="Quelle"
            />,
          ),
        )?.[1];
      expect(name("dienste-aus")).toBe("Quelle (Dienste): ");
      expect(name("integrationen-aus")).toBe("Quelle (Integrationen): ");
    });

    it("shows the current section's mark in the trigger, in a square of the trigger's icon size", () => {
      const html = renderCalls("claude");
      expect(html).toMatch(
        /data-slot="section-select-trigger-pictures"[^>]*>\s*<span[^>]*style="width:14px;height:14px"><svg data-tile="claude">/,
      );
    });

    it("keeps no picture column in the trigger for a section without one", () => {
      expect(renderCalls("alle")).not.toContain("section-select-trigger-pictures");
      expect(renderCalls("github")).not.toContain("section-select-trigger-pictures");
    });

    it("falls back to the first group's first section when the list opens with one", () => {
      const html = renderCalls("alle", CALLS.slice(1));
      expect(html).toContain(">Claude<");
      expect(html).toContain('data-tile="claude"');
    });

    it("refuses an entry that is half section, half group", () => {
      const mixedUp: readonly SectionEntry<Service>[] = [
        // @ts-expect-error -- a section with sections would be drawn as a heading and vanish
        { value: "claude", label: "Claude", sections: [] },
        // @ts-expect-error -- a group draws no symbol: the icon would be dropped silently
        { label: "Dienste", sections: [], icon: Layers01Icon },
        // @ts-expect-error -- a group draws no mark either
        { label: "Dienste", sections: [], mark: tile("x") },
        // @ts-expect-error -- nor a detail: that stands at a section's row
        { label: "Dienste", sections: [], detail: "neu" },
      ];
      expect(mixedUp).toHaveLength(4);
    });

    it("reads a section whose sections key is left undefined as a section", () => {
      // A record spread into a section may carry the key with nothing in it.
      const loose = { value: "github", label: "GitHub", sections: undefined } as const;
      expect(renderCalls("github", [loose])).toContain(">GitHub<");
    });

    it("tells the chosen value as the sections' own type through groups", () => {
      const select = (
        <SectionSelect
          value="claude"
          onValueChange={(next) => expectTypeOf(next).toEqualTypeOf<Service>()}
          sections={CALLS}
          label="Dienst"
        />
      );
      expect(renderToStaticMarkup(select)).toContain(">Claude<");
    });
  });
});
