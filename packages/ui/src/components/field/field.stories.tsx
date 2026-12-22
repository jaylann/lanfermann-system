import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

import { Card, CardBar, CardContent } from "@/components/card/card";
import { DateField } from "@/components/date-field/date-field";
import { DateRangeField } from "@/components/date-range-field/date-range-field";
import { Fieldset, FieldsetLegend } from "@/components/fieldset/fieldset";
import { Heading } from "@/components/heading/heading";
import { Input } from "@/components/input/input";
import { InputGroup, InputGroupAddon } from "@/components/input-group/input-group";
import { NumberField, NumberFieldInput } from "@/components/number-field/number-field";
import { Select, SelectContent, SelectTrigger } from "@/components/select/select";
import { SelectField } from "@/components/select-field/select-field";
import { Switch } from "@/components/switch/switch";
import { TimeField } from "@/components/time-field/time-field";

import { Field, FieldDescription, FieldError, FieldLabel, FieldRow, FieldRowGroup } from "./field";

const meta = {
  title: "Components/Field",
  component: Field,
  parameters: { visual: { viewport: { width: 400, height: 170 } } },
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A label says what goes in; one line of help may stay visible below. */
export const Default: Story = {
  render: () => (
    <Field className="w-80">
      <FieldLabel>Betrieb</FieldLabel>
      <Input placeholder="z. B. Schreinerei Huber" />
      <FieldDescription>So erscheint Ihr Name auf Angeboten.</FieldDescription>
    </Field>
  ),
};

/** The error starts with what to do. It carries an icon: colour alone never says "wrong". */
export const Invalid: Story = {
  render: () => (
    <Field invalid className="w-80">
      <FieldLabel>E-Mail-Adresse</FieldLabel>
      <Input type="email" defaultValue="max@schreinerei" />
      <FieldError match>Bitte geben Sie eine vollständige E-Mail-Adresse ein.</FieldError>
    </Field>
  ),
};

/**
 * The width of the halo around an invalid field: the spread of its last shadow layer, in px
 * (`--shadow-field-invalid` ends with the halo's layer; Tailwind puts the inset shadow first).
 */
const haloSpread = (element: Element): string =>
  getComputedStyle(element)
    .boxShadow.split(/,(?![^(]*\))/)
    .at(-1)
    ?.trim()
    .split(" ")
    .at(-1) ?? "";

/**
 * The focus in an invalid field, as a test (kit#192): at rest only the danger edge, and the
 * danger halo opens with the keyboard's focus, on a plain input and on a field built as a shell.
 */
export const InvalidFocus: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-5">
      <Field invalid>
        <FieldLabel>E-Mail-Adresse</FieldLabel>
        <Input type="email" defaultValue="max@schreinerei" />
        <FieldError match>Bitte geben Sie eine vollständige E-Mail-Adresse ein.</FieldError>
      </Field>
      <Field invalid>
        <FieldLabel>Betrag</FieldLabel>
        <InputGroup>
          <Input inputMode="decimal" defaultValue="0,00" />
          <InputGroupAddon>€</InputGroupAddon>
        </InputGroup>
        <FieldError match>Bitte geben Sie einen Betrag über 0 € ein.</FieldError>
      </Field>
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const email = canvas.getByRole("textbox", { name: "E-Mail-Adresse" });
    const amount = canvas.getByRole("textbox", { name: "Betrag" });
    const shell = amount.closest('[data-slot="input-group"]');
    if (!shell) throw new Error("The amount's input group is missing.");

    await step("at rest, neither field wears a halo", async () => {
      await expect(haloSpread(email)).toBe("0px");
      await expect(haloSpread(shell)).toBe("0px");
    });
    await step("the plain input opens its halo with the focus", async () => {
      await userEvent.tab();
      await expect(email).toHaveFocus();
      await waitFor(() => expect(haloSpread(email)).toBe("4px"));
      await expect(haloSpread(shell)).toBe("0px");
    });
    await step("the shell opens its halo with its input's focus, the first closes", async () => {
      await userEvent.tab();
      await expect(amount).toHaveFocus();
      await waitFor(() => expect(haloSpread(shell)).toBe("4px"));
      await waitFor(() => expect(haloSpread(email)).toBe("0px"));
    });
  },
};

/**
 * Type an incomplete address and tab out: the error opens below the field and pushes the help
 * text down. (A required field left empty only complains once the form is submitted, so nobody is
 * scolded for tabbing through.)
 */
export const Validation: Story = {
  parameters: {
    visual: {
      viewport: { width: 400, height: 200 },
      motion: [
        {
          // An address without its domain, then a press on the help text below: the field is
          // left, its halo turns to the error's, and the error opens.
          name: "error",
          click: '[data-slot="input"]',
          type: "max",
          then: { click: '[data-slot="field-description"]', at: 120 },
          frames: 9,
        },
      ],
    },
  },
  render: () => (
    <Field className="w-80" validationMode="onBlur">
      <FieldLabel>E-Mail-Adresse</FieldLabel>
      <Input type="email" required placeholder="z. B. max@schreinerei-huber.de" />
      <FieldError match="typeMismatch">
        Bitte geben Sie eine vollständige E-Mail-Adresse ein.
      </FieldError>
      <FieldError match="valueMissing">Bitte geben Sie Ihre E-Mail-Adresse ein.</FieldError>
      <FieldDescription>Dorthin senden wir Ihr Angebot.</FieldDescription>
    </Field>
  ),
};

export const Disabled: Story = {
  render: () => (
    <Field disabled className="w-80">
      <FieldLabel>Kundennummer</FieldLabel>
      <Input defaultValue="LF-2026-0418" />
      <FieldDescription>Wird von uns vergeben.</FieldDescription>
    </Field>
  ),
};

/**
 * An optional field in a form that is mostly required: „Optional“ beside the label, a plain word
 * in the muted colour.
 * Assistive tech hears the label alone as the name, and „Optional.“ before the help.
 */
export const Optional: Story = {
  render: () => (
    <Field className="w-80">
      <FieldLabel optional>Rufname</FieldLabel>
      <Input placeholder="z. B. Max" />
      <FieldDescription>So sprechen wir dich in Mails an.</FieldDescription>
    </Field>
  ),
};

/**
 * The settings of a step, as the hub's workflow editor lists them: one `FieldRow` per field, in
 * one `FieldRowGroup`.
 */
function StepSettings({ invalid = false }: { invalid?: boolean }) {
  return (
    <Card className="w-[26rem] max-w-[calc(100vw-2rem)]">
      <CardBar>
        <Heading level={2} size="label">
          Antwort entwerfen
        </Heading>
      </CardBar>
      <CardContent className="px-5 py-4">
        <FieldRowGroup>
          <Field invalid={invalid}>
            <FieldRow>
              <FieldLabel>Kürzel</FieldLabel>
              <Input defaultValue={invalid ? "antwort-entwurf" : "antwort"} spellCheck={false} />
            </FieldRow>
            {invalid && <FieldError match>Gib höchstens zwölf Zeichen ein.</FieldError>}
          </Field>
          <Field>
            <FieldRow>
              <FieldLabel optional>Höchstens Wörter</FieldLabel>
              <NumberField defaultValue={120} min={20} max={400}>
                <NumberFieldInput />
              </NumberField>
            </FieldRow>
            <FieldDescription>Längere Entwürfe werden gekürzt.</FieldDescription>
          </Field>
          <Field>
            <FieldRow>
              <FieldLabel nativeLabel={false} render={<div />}>
                Ton
              </FieldLabel>
              <Select
                items={{ formal: "Förmlich", friendly: "Freundlich", short: "Knapp" }}
                defaultValue="friendly"
              >
                <SelectTrigger />
                <SelectContent />
              </Select>
            </FieldRow>
          </Field>
          <Field>
            <FieldRow>
              <FieldLabel optional>
                Vor dem Senden fragen, auch bei Antworten auf fünf Sterne
              </FieldLabel>
              <Switch defaultChecked />
            </FieldRow>
          </Field>
        </FieldRowGroup>
      </CardContent>
    </Card>
  );
}

/**
 * Fields composed from `Field` and its parts, on one row each, in a `FieldRowGroup`: the labels
 * in one column at the start, the controls at the end of the other at 10rem, help and error
 * under the row. A switch stays at the end at its own size, and a long label wraps beside it.
 */
export const Row: Story = {
  parameters: { visual: { viewport: { width: 460, height: 330 } } },
  render: () => <StepSettings />,
};

/** A row's error stands under it, as wide as the field, as a stacked field's does. */
export const RowInvalid: Story = {
  name: "Row invalid",
  parameters: { visual: { viewport: { width: 460, height: 360 } } },
  render: () => <StepSettings invalid />,
};

/**
 * On a narrow phone, where the rows are less than 18rem wide, every row puts its control under
 * its label, all together; the switch stays beside its label.
 */
export const RowPhone: Story = {
  name: "Row phone",
  parameters: { visual: { viewport: { width: 320, height: 470 } } },
  render: () => <StepSettings invalid />,
};

/** The tones a reminder may take, the first friendly. */
const TONES = { friendly: "Freundlich", factual: "Sachlich", firm: "Bestimmt" };

/**
 * The card of settings from Justin's board (FD-5): a number, a switch and a choice, the last a
 * `SelectField`, so rows of either kind share the group's columns.
 */
function Dunning({ className }: { className: string }) {
  return (
    <Card className={className}>
      <CardBar>
        <Heading level={2} size="label">
          Mahnungen
        </Heading>
      </CardBar>
      <CardContent className="px-5 py-4">
        <FieldRowGroup>
          <Field>
            <FieldRow>
              <FieldLabel>Tage bis zur ersten Mahnung</FieldLabel>
              <NumberField defaultValue={14} min={1} max={90}>
                <NumberFieldInput />
              </NumberField>
            </FieldRow>
            <FieldDescription>Gezählt ab dem Tag, an dem die Rechnung fällig war.</FieldDescription>
          </Field>
          <Field>
            <FieldRow>
              <FieldLabel>Mahnungen automatisch senden</FieldLabel>
              <Switch defaultChecked />
            </FieldRow>
          </Field>
          <SelectField
            name="tone"
            label="Ton"
            items={TONES}
            defaultValue="friendly"
            layout="inline"
          />
        </FieldRowGroup>
      </CardContent>
    </Card>
  );
}

/** The widths the board draws the card at, written out for Tailwind, with the rows' layout. */
const CARD_WIDTHS = [
  { width: "w-[20rem]", rows: "stacked" },
  { width: "w-[24rem]", rows: "inline" },
  { width: "w-[28rem]", rows: "inline" },
  { width: "w-[32rem]", rows: "inline" },
  { width: "w-[40rem]", rows: "inline" },
] as const;

/** The board's card at 20, 24, 28, 32 and 40rem, one under another. */
function DunningWidths() {
  return (
    <div className="flex flex-col items-start gap-6">
      {CARD_WIDTHS.map(({ width }) => (
        <Dunning key={width} className={width} />
      ))}
    </div>
  );
}

/**
 * One card of rows at 20, 24, 28, 32 and 40rem: its rows keep one alignment at every width. As
 * the card narrows the controls narrow together, all to the same left edge; on a card too
 * narrow for a label beside its control every row puts the control under its label at once.
 * The switch stays at the end of its row throughout.
 */
export const RowWidths: Story = {
  name: "Row widths",
  parameters: { visual: { viewport: { width: 700, height: 1280 } } },
  render: () => <DunningWidths />,
};

/** The box of an element, or a failure that names what is missing. */
function boxOf(root: Element, selector: string): DOMRect {
  const element = root.querySelector(selector);
  if (!element) throw new Error(`Nothing matches ${selector}.`);
  return element.getBoundingClientRect();
}

/** The input and select rows of a card (not its switch's), each with its label and control. */
function rowsOf(card: Element) {
  return [
    ...card.querySelectorAll(
      '[data-slot="field-row"]:not(:has(>[data-slot="switch"])), [data-slot="select-field-row"]',
    ),
  ].map((row) => ({
    row: row.getBoundingClientRect(),
    label: boxOf(row, '[data-slot="field-label"]'),
    control: boxOf(row, '[data-slot="number-field"], [data-slot="select-trigger"]'),
  }));
}

/** Whether a row's control stands under its label or beside it, on its line. */
const layoutOf = ({ label, control }: { label: DOMRect; control: DOMRect }) =>
  control.top >= label.bottom - 0.5 ? "stacked" : "inline";

/**
 * Checks that the rows of a card share one layout: all inline, their controls on one left edge
 * and at the end of their rows, or all stacked, their controls at the start under their labels;
 * and that no label or control leaves the card.
 */
async function expectOneAlignment(card: Element, expected: "inline" | "stacked") {
  const edge = card.getBoundingClientRect();
  const rows = rowsOf(card);
  await expect(rows.length).toBeGreaterThanOrEqual(2);
  for (const { row, label, control } of rows) {
    await expect(layoutOf({ label, control })).toBe(expected);
    if (expected === "inline") await expect(control.right).toBeCloseTo(row.right, 0);
    else await expect(control.left).toBeCloseTo(row.left, 0);
    for (const box of [label, control]) {
      await expect(box.left).toBeGreaterThanOrEqual(edge.left);
      await expect(box.right).toBeLessThanOrEqual(edge.right);
    }
  }
  const [first, ...others] = rows;
  for (const other of others) {
    await expect(other.control.left).toBeCloseTo(first?.control.left ?? Number.NaN, 0);
  }
}

/**
 * Two cards the board leaves out, for the test: a label of one long word in a card whose rows
 * are just 18rem wide, and a field the group does not hold directly, in a `Fieldset`.
 */
function EdgeCases() {
  return (
    <div className="flex flex-col items-start gap-6">
      <Card className="w-[20.5rem]" data-testid="long-word">
        <CardContent className="px-5 py-4">
          <FieldRowGroup>
            <Field>
              <FieldRow>
                <FieldLabel>Zahlungserinnerungsintervall</FieldLabel>
                <NumberField defaultValue={7} min={1} max={30}>
                  <NumberFieldInput />
                </NumberField>
              </FieldRow>
            </Field>
            <SelectField
              name="tone"
              label="Ton"
              items={TONES}
              defaultValue="friendly"
              layout="inline"
            />
          </FieldRowGroup>
        </CardContent>
      </Card>
      <Card className="w-[28rem]" data-testid="nested">
        <CardContent className="px-5 py-4">
          <FieldRowGroup>
            <Fieldset>
              <FieldsetLegend>Erste Mahnung</FieldsetLegend>
              <Field>
                <FieldRow>
                  <FieldLabel>Tage bis zur ersten Mahnung</FieldLabel>
                  <NumberField defaultValue={14} min={1} max={90}>
                    <NumberFieldInput />
                  </NumberField>
                </FieldRow>
              </Field>
            </Fieldset>
          </FieldRowGroup>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * As a test: at every width of the board, the input and select rows of the card are either all
 * inline, their controls on one left edge and at the end of their rows, or all stacked, their
 * controls at the start under their labels; no label or control leaves the card, and the switch
 * stays at the end of its row beside its label. A label of one long word breaks inside the word
 * rather than push the controls out of the card, and a field in a `Fieldset` inside the group
 * keeps a plain row of its own.
 */
export const RowAlignment: Story = {
  name: "Row alignment",
  render: () => (
    <div className="flex flex-col items-start gap-6">
      <DunningWidths />
      <EdgeCases />
    </div>
  ),
  play: async ({ canvas, step }) => {
    const board = canvas.getAllByRole("heading", { name: "Mahnungen" }).map((heading) => {
      const card = heading.closest('[data-slot="card"]');
      if (!card) throw new Error("A card of the board is missing.");
      return card;
    });
    await expect(board).toHaveLength(CARD_WIDTHS.length);
    for (const [index, { width, rows: expected }] of CARD_WIDTHS.entries()) {
      const card = board[index];
      if (!card) throw new Error(`The card at ${width} is missing.`);
      await step(`at ${width} every row is ${expected}`, async () => {
        await expectOneAlignment(card, expected);
        const switchRow = card.querySelector('[data-slot="field-row"]:has(>[data-slot="switch"])');
        if (!switchRow) throw new Error(`The switch row at ${width} is missing.`);
        const row = switchRow.getBoundingClientRect();
        const toggle = boxOf(switchRow, '[data-slot="switch"]');
        const label = boxOf(switchRow, '[data-slot="field-label"]');
        await expect(toggle.right).toBeCloseTo(row.right, 0);
        await expect(toggle.top).toBeLessThan(label.bottom);
      });
    }

    await step("a label of one long word breaks instead of pushing the controls out", async () => {
      await expectOneAlignment(canvas.getByTestId("long-word"), "inline");
    });

    await step("a field in a fieldset inside the group keeps a plain row", async () => {
      const card = canvas.getByTestId("nested");
      const [nested] = rowsOf(card);
      if (!nested) throw new Error("The nested row is missing.");
      // Its label is as wide as its words on one line, the control beside it inside the card.
      await expect(nested.label.width).toBeGreaterThan(100);
      await expect(layoutOf(nested)).toBe("inline");
      await expect(nested.control.right).toBeCloseTo(nested.row.right, 0);
      await expect(nested.control.right).toBeLessThanOrEqual(card.getBoundingClientRect().right);
    });
  },
};

/**
 * As a test: an optional field is named by its label alone, and „Optional.“ is the first thing
 * read with its help; a required one has neither. The mark is part of the label: a press on it
 * focuses the field.
 */
export const OptionalNames: Story = {
  name: "Optional names",
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <Field>
        <FieldLabel optional>Rufname</FieldLabel>
        <Input />
        <FieldDescription>So sprechen wir dich in Mails an.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Nachname</FieldLabel>
        <Input />
      </Field>
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const optional = canvas.getByRole("textbox", { name: "Rufname" });
    await waitFor(() =>
      expect(optional).toHaveAccessibleDescription("Optional. So sprechen wir dich in Mails an."),
    );
    const required = canvas.getByRole("textbox", { name: "Nachname" });
    await expect(required).not.toHaveAttribute("aria-describedby");
    await userEvent.click(canvas.getByText("Optional"));
    await expect(optional).toHaveFocus();
  },
};

const HANDOVER = "Die Übergabe ist erst nach dem Umzug möglich, ab dem 14.12.2026.";
const SPAN = "Abgerechnet wird nur das laufende Jahr.";
const CALL = "Wir rufen zwischen 8 und 18 Uhr zurück.";

/**
 * As a test: a date, a range of months and a time outside their limits are told of in the
 * caller's words too (`outOfRangeMessage`). Text that is none of them still gets the field's own
 * sentence, with its example.
 */
export const OutOfRangeWords: Story = {
  name: "Out of range words",
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <Field>
        <FieldLabel>Rückruf</FieldLabel>
        <TimeField min="08:00" max="18:00" />
        <FieldError outOfRangeMessage={CALL} />
      </Field>
      <Field>
        <FieldLabel>Übergabe</FieldLabel>
        <DateField min="2026-12-14" today="2026-12-01" />
        <FieldError outOfRangeMessage={HANDOVER} />
      </Field>
      <Field>
        <FieldLabel>Abrechnung</FieldLabel>
        <DateRangeField granularity="month" min="2026-01-01" max="2026-12-31" today="2026-12-01" />
        <FieldError outOfRangeMessage={SPAN} />
      </Field>
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    for (const { label, outside, words, own, right } of [
      {
        label: "Rückruf",
        outside: "20:00",
        words: CALL,
        own: "Gib eine Uhrzeit ein, zum Beispiel 09:30.",
        right: "09:30",
      },
      {
        label: "Übergabe",
        outside: "01.12.2026",
        words: HANDOVER,
        own: "Gib ein Datum ein, zum Beispiel 30.11.2026.",
        right: "14.12.2026",
      },
      {
        label: "Abrechnung",
        outside: "Nov. 2024",
        words: SPAN,
        own: /^Gib .+ zum Beispiel/,
        right: "Nov. 2026",
      },
    ]) {
      const input = canvas.getByLabelText(label);
      const type = async (text: string) => {
        await userEvent.clear(input);
        await userEvent.type(input, text);
        await userEvent.tab();
      };
      await step(`${label}: outside the limits, the caller's words`, async () => {
        await type(outside);
        await waitFor(() => expect(input).toHaveAccessibleDescription(words));
      });
      await step(`${label}: unreadable, the field's own`, async () => {
        await type("bald");
        await waitFor(() => expect(input).toHaveAccessibleDescription(own));
      });
      await step(`${label}: within them, none`, async () => {
        await type(right);
        await waitFor(() => expect(input).not.toBeInvalid());
      });
    }
  },
};
