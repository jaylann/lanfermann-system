import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Input } from "@/components/input/input";
import { Switch } from "@/components/switch/switch";
import { LocaleProvider } from "@/locale/locale";

import { Field, FieldDescription, FieldLabel, FieldRow } from "./field";

/** The opening tag of the element with this `data-slot`. */
const tagOf = (html: string, slot: string) =>
  new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? "";
/** The label element, opening to closing tag. */
const labelOf = (html: string) => /<label[\s\S]*?<\/label>/.exec(html)?.[0] ?? "";

describe("an optional field's label", () => {
  const optional = renderToStaticMarkup(
    <Field>
      <FieldLabel optional>Rufname</FieldLabel>
      <Input />
      <FieldDescription>So sprechen wir dich an.</FieldDescription>
    </Field>,
  );

  it("carries the quiet mark beside its text, hidden from assistive tech", () => {
    const mark = tagOf(optional, "optional-mark");
    expect(mark).toContain('aria-hidden="true"');
    // A plain word in the muted colour and regular weight, not a badge.
    expect(mark).not.toContain("data-tone");
    expect(mark).toContain("text-fg-muted");
    expect(mark).toContain("font-normal");
    // In the label, after its text: one row, the mark 8px from the words.
    expect(labelOf(optional)).toMatch(/Rufname[\s\S]*data-slot="optional-mark"[\s\S]*>Optional</);
    // 8px before it as a space of its own, where a long label may break, so the mark goes to
    // the next line whole and starts it without an indent.
    expect(labelOf(optional)).toMatch(
      /Rufname<span data-slot="optional-gap" class="[^"]*"> <\/span><span[^>]*data-slot="optional-mark"/,
    );
  });

  it("says „Optional.“ to assistive tech in a description of its own, outside the label", () => {
    const note = /<span[^>]*data-slot="field-optional-note"[^>]*>([^<]*)<\/span>/.exec(optional);
    expect(note?.[1]).toBe("Optional.");
    expect(note?.[0]).toContain("sr-only");
    expect(labelOf(optional)).not.toContain("Optional.");
    // Before the visible help, so it is read first.
    expect(optional.indexOf("field-optional-note")).toBeLessThan(
      optional.indexOf("So sprechen wir dich an."),
    );
  });

  it("says the English table's words under an English provider", () => {
    const html = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <Field>
          <FieldLabel optional>Nickname</FieldLabel>
          <Input />
        </Field>
      </LocaleProvider>,
    );
    expect(html).toContain(">Optional</span>");
    expect(html).toContain(">Optional.</span>");
  });

  it("stays a plain label when the field is required", () => {
    const html = renderToStaticMarkup(
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input />
      </Field>,
    );
    expect(html).not.toContain("optional");
    expect(labelOf(html)).toMatch(/<label[^>]*>Name<\/label>/);
  });
});

describe("a field row", () => {
  it("sets the label at the start and sizes the control that comes last", () => {
    const html = renderToStaticMarkup(
      <Field>
        <FieldRow>
          <FieldLabel optional>Kürzel</FieldLabel>
          <Input />
        </FieldRow>
      </Field>,
    );
    const row = tagOf(html, "field-row");
    expect(row).toContain("flex-wrap");
    expect(row).toContain("[--field-control:10rem]");
    expect(row).toContain("*:data-[slot=field-label]:flex-auto");
    expect(row).toContain(
      "[&amp;&gt;:not([data-slot=field-label],[data-slot=field-optional-note],[data-slot=switch],[data-slot=checkbox],[aria-hidden=true])]:w-(--field-control)",
    );
    // The hidden note stands between label and control (`sr-only`: out of the row's flow).
    expect(html).toMatch(/data-slot="field-optional-note"[\s\S]*data-slot="input"/);
  });

  it("takes the caller's classes, such as another width for its control", () => {
    const html = renderToStaticMarkup(
      <Field>
        <FieldRow className="[--field-control:14rem]">
          <FieldLabel>Kürzel</FieldLabel>
          <Input />
        </FieldRow>
      </Field>,
    );
    const row = tagOf(html, "field-row");
    expect(row).toContain("[--field-control:14rem]");
    expect(row).not.toContain("[--field-control:10rem]");
  });

  it("does not wrap beside a switch", () => {
    const html = renderToStaticMarkup(
      <Field>
        <FieldRow>
          <FieldLabel>Benachrichtigungen</FieldLabel>
          <Switch />
        </FieldRow>
      </Field>,
    );
    expect(tagOf(html, "field-row")).toContain("has-[&gt;[data-slot=switch]]:flex-nowrap");
  });
});
