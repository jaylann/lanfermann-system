import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Input } from "@/components/input/input";
import { SelectField } from "@/components/select-field/select-field";
import { Switch } from "@/components/switch/switch";
import { TextField } from "@/components/text-field/text-field";
import { LocaleProvider } from "@/locale/locale";

import { Field, FieldDescription, FieldLabel, FieldRow, FieldRowGroup } from "./field";

/** The opening tag of the element with this `data-slot`. */
const tagOf = (html: string, slot: string) =>
  new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? "";
/** The classes of the element with this `data-slot`, one by one, as the markup escapes them. */
const classesOf = (html: string, slot: string) =>
  (/class="([^"]*)"/.exec(tagOf(html, slot))?.[1] ?? "").split(" ");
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

describe("a group of field rows", () => {
  const html = renderToStaticMarkup(
    <FieldRowGroup>
      <Field>
        <FieldRow>
          <FieldLabel>Tage bis zur ersten Mahnung</FieldLabel>
          <Input />
        </FieldRow>
        <FieldDescription>Gezählt ab dem Tag, an dem die Rechnung fällig war.</FieldDescription>
      </Field>
      <Field>
        <FieldRow>
          <FieldLabel>Mahnungen automatisch senden</FieldLabel>
          <Switch />
        </FieldRow>
      </Field>
    </FieldRowGroup>,
  );
  const group = classesOf(html, "field-row-group");
  /** The variant a row takes the group's columns under: only as the row of a field it holds. */
  const direct = "@2xs/field-rows:[[data-slot=field-row-group]&gt;[data-slot=field]&gt;&amp;]";

  it("is the container its rows go by, and a grid of two columns they share", () => {
    expect(group).toContain("@container/field-rows");
    expect(group).toContain("grid");
    // The labels on one line first; the controls narrow to their floor before a label wraps.
    expect(group).toContain(
      "grid-cols-[minmax(min-content,max-content)_minmax(var(--field-control-min),1fr)]",
    );
    expect(group).toContain("[--field-control-min:7.5rem]");
    // The rows 8px apart, as cards of settings have them.
    expect(group).toContain("gap-y-2");
    // It wraps the fields it lines up.
    expect(html.indexOf('data-slot="field-row-group"')).toBeLessThan(
      html.indexOf('data-slot="field"'),
    );
  });

  it("makes each field a subgrid of its columns, its parts spanning both", () => {
    expect(group).toContain("*:col-span-full");
    expect(group).toContain("[&amp;&gt;[data-slot=field]]:grid-cols-subgrid");
    expect(group).toContain("[&amp;&gt;[data-slot=field]&gt;*]:col-span-full");
  });

  it("keeps a field's parts 6px apart, and lets its error bring its own space", () => {
    // A grid keeps the gap of an empty track, so the space is each later part's top margin.
    expect(group).toContain("[&amp;&gt;[data-slot=field]]:gap-y-0");
    expect(group).toContain(
      "[&amp;&gt;[data-slot=field]&gt;*+*:not([data-slot=field-error])]:mt-1.5",
    );
    expect(group).toContain("[&amp;&gt;[data-slot=field]&gt;[data-slot=field-error]]:mt-0");
  });

  it("takes another floor for the controls from the caller", () => {
    const wider = renderToStaticMarkup(<FieldRowGroup className="[--field-control-min:9rem]" />);
    const classes = classesOf(wider, "field-row-group");
    expect(classes).toContain("[--field-control-min:9rem]");
    expect(classes).not.toContain("[--field-control-min:7.5rem]");
  });

  it("sets a row's label and control into the group's columns, or under each other", () => {
    const row = classesOf(html, "field-row");
    expect(row).toContain(`${direct}:grid`);
    expect(row).toContain(`${direct}:grid-cols-subgrid`);
    expect(row).toContain("@2xs/field-rows:*:data-[slot=field-label]:col-start-1");
    const control =
      "[&amp;&gt;:not([data-slot=field-label],[data-slot=field-optional-note],[data-slot=switch],[data-slot=checkbox],[aria-hidden=true])]";
    expect(row).toContain(`@2xs/field-rows:${control}:col-start-2`);
    expect(row).toContain(`@2xs/field-rows:${control}:justify-self-end`);
    // Below 18rem the label takes the whole line, in every row of the group at once.
    expect(row).toContain("@max-2xs/field-rows:*:data-[slot=field-label]:basis-full");
  });

  it("keeps a switch's row a row in the group", () => {
    // The last row that opens before the switch is the switch's.
    const beforeSwitch = html.slice(0, html.indexOf('data-slot="switch"'));
    const switchRow = [...beforeSwitch.matchAll(/<div[^>]*data-slot="field-row"[^>]*>/g)].at(
      -1,
    )?.[0];
    expect(switchRow).toContain(`${direct}:has-[&gt;[data-slot=switch]]:flex`);
    expect(switchRow).toContain("has-[&gt;[data-slot=switch]]:flex-nowrap");
  });

  it("makes a subgrid only of the row of a field it holds directly", () => {
    // A subgrid under a box that is no grid (a `Fieldset`) would squeeze its label to nothing.
    const row = classesOf(html, "field-row");
    const grids = row.filter((name) => /:(grid|grid-cols-subgrid)$/.test(name));
    expect(grids).toHaveLength(2);
    for (const name of grids) expect(name.startsWith(`${direct}:`)).toBe(true);
  });

  it("lets a label break a word too long for its column, in either width of the group", () => {
    const row = classesOf(html, "field-row");
    expect(row).toContain("@2xs/field-rows:*:data-[slot=field-label]:wrap-anywhere");
    expect(row).toContain("@max-2xs/field-rows:*:data-[slot=field-label]:wrap-anywhere");
  });

  it("changes nothing for a row outside a group: what it does in one is a container variant", () => {
    const row = classesOf(html, "field-row");
    const inGroup = row.filter((name) => /col-start|subgrid|justify-self|basis-full|^@/.test(name));
    expect(inGroup.length).toBeGreaterThan(0);
    for (const name of inGroup) expect(name).toMatch(/^@(max-)?2xs\/field-rows:/);
    // Alone it is the wrapping row it always was.
    expect(row).toContain("flex");
    expect(row).toContain("flex-wrap");
  });

  it("sets the inline rows of TextField and SelectField into the same columns", () => {
    const fields = renderToStaticMarkup(
      <FieldRowGroup>
        <TextField name="slug" label="Kürzel" layout="inline" />
        <SelectField
          name="tone"
          label="Ton"
          items={{ friendly: "Freundlich", factual: "Sachlich", firm: "Bestimmt" }}
          layout="inline"
        />
      </FieldRowGroup>,
    );
    for (const slot of ["text-field-row", "select-field-row"]) {
      expect(classesOf(fields, slot)).toContain(`${direct}:grid-cols-subgrid`);
    }
    for (const control of ["input", "select-trigger"]) {
      expect(classesOf(fields, control)).toContain("@2xs/field-rows:col-start-2");
      expect(classesOf(fields, control)).toContain("@2xs/field-rows:justify-self-end");
    }
    const labels = fields.match(/<(?:label|div)[^>]*data-slot="field-label"[^>]*>/g) ?? [];
    expect(labels).toHaveLength(2);
    for (const label of labels) {
      expect(label).toContain("@2xs/field-rows:col-start-1");
      expect(label).toContain("@max-2xs/field-rows:basis-full");
      expect(label).toContain("@2xs/field-rows:wrap-anywhere");
      expect(label).toContain("@max-2xs/field-rows:wrap-anywhere");
    }
  });
});
