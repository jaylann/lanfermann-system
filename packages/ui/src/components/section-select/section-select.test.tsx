import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, expectTypeOf, it } from "vitest";

import { type SectionOption, SectionSelect } from "./section-select";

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
});
