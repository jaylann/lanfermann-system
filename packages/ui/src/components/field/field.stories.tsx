import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

import { Input } from "@/components/input/input";
import { InputGroup, InputGroupAddon } from "@/components/input-group/input-group";

import { Field, FieldDescription, FieldError, FieldLabel } from "./field";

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
