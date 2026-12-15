import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { Input } from "@/components/input/input";
import { InputGroup, InputGroupAddon } from "@/components/input-group/input-group";
import { NumberField, NumberFieldInput } from "@/components/number-field/number-field";
import { Select, SelectContent, SelectTrigger } from "@/components/select/select";
import { Switch } from "@/components/switch/switch";

import { Field, FieldDescription, FieldError, FieldLabel, FieldRow } from "./field";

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

/** The settings of a step, as the hub's workflow editor lists them: one `FieldRow` per field. */
function StepSettings({ invalid = false }: { invalid?: boolean }) {
  return (
    <Card className="w-[26rem] max-w-[calc(100vw-2rem)]">
      <CardBar>
        <Heading level={2} size="label">
          Antwort entwerfen
        </Heading>
      </CardBar>
      <CardContent className="flex flex-col gap-2 px-5 py-4">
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
      </CardContent>
    </Card>
  );
}

/**
 * A field composed from `Field` and its parts, on one row: the label at the start, the control
 * at the end at 10rem, help and error under the row. A switch stays at the end at its own size,
 * and a long label wraps beside it.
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

/** On a phone a row too narrow for the label beside its control puts the control under it. */
export const RowPhone: Story = {
  name: "Row phone",
  parameters: { visual: { viewport: { width: 320, height: 420 } } },
  render: () => <StepSettings invalid />,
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
