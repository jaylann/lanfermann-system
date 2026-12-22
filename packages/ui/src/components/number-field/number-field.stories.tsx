import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/field/field";
import { Form } from "@/components/form/form";
import { InputGroupAddon } from "@/components/input-group/input-group";

import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
} from "./number-field";

const meta = {
  title: "Components/NumberField",
  component: NumberField,
  parameters: {
    visual: { viewport: { width: 320, height: 150 }, target: '[data-slot="number-field-group"]' },
  },
} satisfies Meta<typeof NumberField>;

export default meta;
type Story = StoryObj<typeof meta>;

const EURO = { style: "currency", currency: "EUR" } as const;

/**
 * An amount of money. The currency comes from `format`, so the field reads "2.780,00 €" at rest
 * and takes "2780", "2.780" or "2780,5" while typing.
 */
export const Amount: Story = {
  render: () => (
    <Field className="w-48">
      <FieldLabel>Betrag</FieldLabel>
      <NumberField defaultValue={2780} locale="de-DE" format={EURO}>
        <NumberFieldInput />
      </NumberField>
    </Field>
  ),
};

/**
 * A small count is stepped more often than typed: minus stands before the value, plus after it,
 * far enough apart that a thumb does not hit the wrong one. The value is centred between them.
 */
export const Quantity: Story = {
  parameters: {
    visual: {
      target: '[data-slot="number-field-increment"]',
      // Held down, the step repeats after a moment: the count runs on while the glyph is down.
      motion: [{ name: "press", press: '[data-slot="number-field-increment"]', frames: 6 }],
    },
  },
  render: () => (
    <Field className="w-36">
      <FieldLabel>Anzahl</FieldLabel>
      <NumberField defaultValue={3} min={1} max={99} locale="de-DE">
        <NumberFieldDecrement />
        <NumberFieldInput />
        <NumberFieldIncrement />
      </NumberField>
    </Field>
  ),
};

/** A share. The value is the fraction (0.19); `format` shows it as "19 %". */
export const Percentage: Story = {
  render: () => (
    <Field className="w-36">
      <FieldLabel>Umsatzsteuer</FieldLabel>
      <NumberField
        defaultValue={0.19}
        min={0}
        max={1}
        step={0.01}
        locale="de-DE"
        format={{ style: "percent", maximumFractionDigits: 1 }}
      >
        <NumberFieldInput />
      </NumberField>
    </Field>
  ),
};

/** A unit that is not a currency stands behind the value as an adornment. */
export const Unit: Story = {
  render: () => (
    <Field className="w-40">
      <FieldLabel>Aufwand</FieldLabel>
      <NumberField
        defaultValue={7.5}
        min={0}
        step={0.5}
        locale="de-DE"
        format={{ minimumFractionDigits: 1 }}
      >
        <NumberFieldInput />
        <InputGroupAddon>Std.</InputGroupAddon>
      </NumberField>
    </Field>
  ),
};

/** The field wears the error; the words say what is allowed. */
export const Invalid: Story = {
  parameters: { visual: { viewport: { width: 320, height: 180 } } },
  render: () => (
    <Field invalid className="w-64">
      <FieldLabel>Rabatt</FieldLabel>
      <NumberField
        defaultValue={1.2}
        locale="de-DE"
        format={{ style: "percent", maximumFractionDigits: 1 }}
      >
        <NumberFieldInput />
      </NumberField>
      <FieldError match>Bitte geben Sie höchstens 100 % ein.</FieldError>
    </Field>
  ),
};

export const Disabled: Story = {
  parameters: { visual: { viewport: { width: 320, height: 180 } } },
  render: () => (
    <Field disabled className="w-48">
      <FieldLabel>Stundensatz</FieldLabel>
      <NumberField defaultValue={95} locale="de-DE" format={EURO}>
        <NumberFieldDecrement />
        <NumberFieldInput />
        <NumberFieldIncrement />
      </NumberField>
      <FieldDescription>Ist im Tarif Werkstatt festgelegt.</FieldDescription>
    </Field>
  ),
};

export const Sizes: Story = {
  parameters: { visual: { viewport: { width: 320, height: 230 } } },
  render: () => (
    <div className="flex w-44 flex-col gap-4">
      {(["sm", "md", "lg"] as const).map((size) => (
        <NumberField key={size} size={size} defaultValue={12} locale="de-DE">
          <NumberFieldDecrement />
          <NumberFieldInput aria-label="Anzahl" />
          <NumberFieldIncrement />
        </NumberField>
      ))}
    </div>
  ),
};

/**
 * The keyboard path, as a test: the arrows step (Shift for ten), a German decimal comma is
 * understood, the value is formatted again when the field is left, and the limits hold.
 */
export const Keyboard: Story = {
  render: () => (
    <Field className="w-48">
      <FieldLabel>Betrag</FieldLabel>
      <NumberField
        defaultValue={100}
        min={0}
        max={500}
        locale="de-DE"
        format={{ minimumFractionDigits: 2 }}
      >
        <NumberFieldInput />
      </NumberField>
    </Field>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Betrag");

    await step("Tab reaches the field, formatted the German way", async () => {
      await userEvent.tab();
      await expect(input).toHaveFocus();
      await expect(input).toHaveValue("100,00");
    });

    await step("A screen reader hears what it is in German", async () => {
      await expect(input).toHaveAttribute("aria-roledescription", "Zahlenfeld");
    });

    await step("ArrowUp steps by one, Shift+ArrowUp by ten, ArrowDown back", async () => {
      await userEvent.keyboard("{ArrowUp}");
      await expect(input).toHaveValue("101,00");
      await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
      await expect(input).toHaveValue("111,00");
      await userEvent.keyboard("{ArrowDown}");
      await expect(input).toHaveValue("110,00");
    });

    await step("A typed decimal comma is taken as one, and formatted on leaving", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "12,5");
      await userEvent.tab();
      await waitFor(() => expect(input).toHaveValue("12,50"));
    });

    await step("The arrows stop at the limits", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "495");
      await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
      await expect(input).toHaveValue("500,00");
      await userEvent.keyboard("{Home}{ArrowDown}");
      await expect(input).toHaveValue("0,00");
    });
  },
};

const sent = fn();

const DAYS = "Bitte geben Sie eine Frist von 1 bis 90 Tagen ein.";
const DAYS_MISSING = "Bitte geben Sie an, nach wie vielen Tagen gemahnt wird.";

/**
 * A number outside the limits stays as it was typed, and the field says what it takes in the
 * caller's words (`outOfRangeMessage`), as it does for an empty one (`requiredMessage`).
 */
export const OutOfRange: Story = {
  name: "Out of range",
  render: () => (
    <Form className="w-72" onFormSubmit={sent}>
      <Field name="days">
        <FieldLabel>Erste Mahnung nach</FieldLabel>
        <NumberField required min={1} max={90} locale="de-DE">
          <NumberFieldInput />
          <InputGroupAddon>Tagen</InputGroupAddon>
        </NumberField>
        <FieldError requiredMessage={DAYS_MISSING} outOfRangeMessage={DAYS} />
      </Field>
      <Button type="submit" variant="primary" className="self-start">
        Frist speichern
      </Button>
    </Form>
  ),
  beforeEach: () => {
    sent.mockClear();
  },
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const input = canvas.getByLabelText("Erste Mahnung nach");
    const submit = canvas.getByRole("button", { name: "Frist speichern" });
    const lines = () => canvasElement.querySelectorAll('[data-slot="field-error"]');

    await step("Left empty, it says the caller's words and only those", async () => {
      await userEvent.click(submit);
      await waitFor(() => expect(canvas.getByText(DAYS_MISSING)).toBeVisible());
      await expect(lines()).toHaveLength(1);
      await expect(lines()[0]).toHaveTextContent(DAYS_MISSING);
      await expect(input).toHaveAccessibleDescription(DAYS_MISSING);
    });

    await step("A number above the maximum stays, and is refused when it is left", async () => {
      await userEvent.type(input, "2000");
      await userEvent.tab();
      await waitFor(() => expect(canvas.getByText(DAYS)).toBeVisible());
      await expect(input).toHaveValue("2.000");
      await expect(lines()).toHaveLength(1);
      await userEvent.click(submit);
      await expect(input).toHaveValue("2.000");
      await expect(sent).not.toHaveBeenCalled();
    });

    await step("So does one below the minimum, with its sign", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "-4");
      await userEvent.tab();
      await expect(input).toHaveValue("-4");
      await waitFor(() => expect(canvas.getByText(DAYS)).toBeVisible());
    });

    await step("A number within them is taken", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "14");
      await waitFor(() => expect(lines()).toHaveLength(0));
      await userEvent.click(submit);
      await waitFor(() => expect(sent).toHaveBeenCalledOnce());
      await expect(sent.mock.calls[0]?.[0]).toEqual({ days: 14 });
    });
  },
};

/**
 * Without words of the caller's, the field names its limits itself, the way it writes its own
 * numbers. A number between two steps is told of them once the form is sent.
 */
export const LimitsInWords: Story = {
  name: "Limits in words",
  render: () => (
    <Form className="w-72">
      <Field name="share">
        <FieldLabel>Anteil</FieldLabel>
        <NumberField
          min={0.01}
          max={1}
          step={0.01}
          locale="de-DE"
          format={{ style: "percent", maximumFractionDigits: 1 }}
        >
          <NumberFieldInput />
        </NumberField>
        <FieldError />
      </Field>
      <Field name="budget">
        <FieldLabel>Budget im Monat</FieldLabel>
        <NumberField min={500} step="any" locale="de-DE" format={EURO}>
          <NumberFieldInput />
        </NumberField>
        <FieldError />
      </Field>
      <Field name="seats">
        <FieldLabel>Plätze</FieldLabel>
        <NumberField min={1} locale="de-DE">
          <NumberFieldInput />
        </NumberField>
        <FieldError />
      </Field>
      <Field name="price">
        <FieldLabel>Preis je Kopie</FieldLabel>
        <NumberField
          min={0.05}
          locale="de-CH"
          format={{
            style: "currency",
            currency: "CHF",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
            roundingIncrement: 5,
          }}
        >
          <NumberFieldInput />
        </NumberField>
        <FieldError />
      </Field>
      <Button type="submit" variant="primary" className="self-start">
        Tarif speichern
      </Button>
    </Form>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const share = canvas.getByLabelText("Anteil");
    const budget = canvas.getByLabelText("Budget im Monat");
    const seats = canvas.getByLabelText("Plätze");

    await step("A share above the maximum names both limits", async () => {
      await userEvent.type(share, "120");
      await userEvent.tab();
      await waitFor(() =>
        expect(share).toHaveAccessibleDescription(
          "Gib eine Zahl zwischen 1\u00a0% und 100\u00a0% ein.",
        ),
      );
      await expect(share).toHaveValue("120\u00a0%");
    });

    await step("An amount under a lone minimum names that one", async () => {
      await userEvent.type(budget, "49,90");
      await userEvent.tab();
      await waitFor(() =>
        expect(budget).toHaveAccessibleDescription("Gib eine Zahl ab 500\u00a0€ ein."),
      );
      await expect(budget).toHaveValue("49,90\u00a0€");
    });

    await step("A price rounded to five centimes names its limit too", async () => {
      const price = canvas.getByLabelText("Preis je Kopie");
      await userEvent.type(price, "0");
      await userEvent.tab();
      await waitFor(() =>
        expect(price).toHaveAccessibleDescription("Gib eine Zahl ab CHF\u00a00.05 ein."),
      );
    });

    await step("Half a seat is refused on submit", async () => {
      await userEvent.type(seats, "1.5");
      await userEvent.tab();
      await expect(seats).toHaveValue("1,5");
      await userEvent.click(canvas.getByRole("button", { name: "Tarif speichern" }));
      await waitFor(() => expect(seats).toHaveAccessibleDescription("Gib eine ganze Zahl ein."));
    });
  },
};

const PACKS = "Im Tarif Start gibt es Plätze nur in Zehnerpaketen.";

/**
 * As a test: what the field's own `validate` answers is the page's word, and the kit's general
 * sentence about the same number never replaces it.
 */
export const ValidateIsHeard: Story = {
  name: "Validate is heard",
  render: () => (
    <Form className="w-72" onFormSubmit={sent}>
      <Field name="seats" validate={(value) => (Number(value) % 10 === 0 ? null : PACKS)}>
        <FieldLabel>Plätze</FieldLabel>
        <NumberField min={10} locale="de-DE">
          <NumberFieldInput />
        </NumberField>
        <FieldError />
      </Field>
      <Button type="submit" variant="primary" className="self-start">
        Tarif speichern
      </Button>
    </Form>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const seats = canvas.getByLabelText("Plätze");
    const submit = canvas.getByRole("button", { name: "Tarif speichern" });

    for (const [what, typed] of [
      ["Between two steps", "12,5"],
      ["Under the minimum", "5"],
    ] as const) {
      await step(what, async () => {
        await userEvent.clear(seats);
        await userEvent.type(seats, typed);
        await userEvent.click(submit);
        await waitFor(() => expect(seats).toHaveAccessibleDescription(PACKS));
      });
    }
  },
};

const committed = fn();
const held = fn();

/**
 * As a test: with no `Field` around it nothing could say that a number is refused, so a typed one
 * is set to the nearest limit.
 */
export const WithoutField: Story = {
  name: "Without a field",
  render: () => (
    <NumberField
      defaultValue={3}
      min={1}
      max={99}
      locale="de-DE"
      className="w-36"
      inputRef={held}
      onValueCommitted={committed}
    >
      <NumberFieldInput aria-label="Anzahl" />
    </NumberField>
  ),
  beforeEach: () => {
    committed.mockClear();
    held.mockClear();
  },
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByRole("textbox", { name: "Anzahl" });
    for (const [typed, kept] of [
      ["0", 1],
      ["200", 99],
    ] as const) {
      await step(`${typed} is set to ${kept}`, async () => {
        await userEvent.clear(input);
        await userEvent.type(input, typed);
        await userEvent.tab();
        await expect(input).toHaveValue(String(kept));
        await expect(committed.mock.lastCall?.[0]).toBe(kept);
      });
    }
    await step("The caller's ref is handed its input once, not with every render", async () => {
      await expect(held.mock.calls.filter(([node]) => node !== null)).toHaveLength(1);
    });
  },
};

const reported = fn();

/**
 * As a test: a point typed in a German field is the decimal mark, unless three digits after it
 * make it one of the thousands. The field shows what was typed until it is left.
 */
export const PointAndComma: Story = {
  name: "Point and comma",
  render: () => (
    <div className="flex w-48 flex-col gap-4">
      <Field>
        <FieldLabel>Strecke</FieldLabel>
        <NumberField defaultValue={1500} locale="de-DE" onValueChange={reported}>
          <NumberFieldInput />
        </NumberField>
      </Field>
      <Field>
        <FieldLabel>Strecke, englisch</FieldLabel>
        <NumberField locale="en-US">
          <NumberFieldInput />
        </NumberField>
      </Field>
    </div>
  ),
  beforeEach: () => {
    reported.mockClear();
  },
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText<HTMLInputElement>("Strecke");
    const english = canvas.getByLabelText("Strecke, englisch");
    const last = () => reported.mock.lastCall?.[0] as unknown;
    const type = async (text: string) => {
      await userEvent.clear(input);
      await userEvent.type(input, text);
    };

    await step("One digit off a grouped number leaves a tenth of it", async () => {
      await userEvent.type(input, "{Backspace}");
      await expect(input).toHaveValue("150");
      await expect(last()).toBe(150);
      await expect(input.selectionStart).toBe(3);
      await userEvent.type(input, "00");
      await userEvent.tab();
      await expect(input).toHaveValue("15.000");
    });

    await step("1.5 is one and a half, while typing and after", async () => {
      await type("1.5");
      await expect(input).toHaveValue("1.5");
      await expect(last()).toBe(1.5);
      await userEvent.tab();
      await expect(input).toHaveValue("1,5");
      await expect(last()).toBe(1.5);
    });

    await step("Two more digits make it thousands", async () => {
      await type("1.500");
      await expect(last()).toBe(1500);
      await userEvent.tab();
      await expect(input).toHaveValue("1.500");
    });

    await step("A second point after it is not taken", async () => {
      await type("1.5.0");
      await expect(input).toHaveValue("1.50");
      await expect(last()).toBe(1.5);
    });

    await step("Pasted, it is read the same; a date is not taken", async () => {
      await userEvent.clear(input);
      await userEvent.click(input);
      await userEvent.paste("1.5");
      await expect(input).toHaveValue("1.5");
      await expect(last()).toBe(1.5);
      await userEvent.clear(input);
      await userEvent.paste("1,234.56");
      await expect(last()).toBe(1234.56);
      await userEvent.tab();
      await expect(input).toHaveValue("1.234,56");
      await userEvent.clear(input);
      await userEvent.paste("01.02.2026");
      await expect(input).toHaveValue("");
    });

    await step("The comma of an English field, mirrored", async () => {
      await userEvent.type(english, "1,5");
      await userEvent.tab();
      await expect(english).toHaveValue("1.5");
      await userEvent.clear(english);
      await userEvent.type(english, "1,500");
      await userEvent.tab();
      await expect(english).toHaveValue("1,500");
    });

    await step("The arrows step from what was typed", async () => {
      await type("1.5");
      await userEvent.keyboard("{ArrowUp}");
      await expect(input).toHaveValue("2,5");
    });

    await step("Stepped back to it, the number is the field's and in its marks", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await expect(input).toHaveValue("1,5");
      await type("1.500");
      await userEvent.keyboard("{ArrowUp}{ArrowDown}{Backspace}");
      await expect(input).toHaveValue("150");
      await expect(last()).toBe(150);
    });
  },
};
