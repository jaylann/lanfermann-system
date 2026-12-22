import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/field/field";
import { Form } from "@/components/form/form";

import { Textarea } from "./textarea";

const meta = {
  title: "Components/Textarea",
  component: Textarea,
  args: { placeholder: "z. B. Wir brauchen die Website bis zur Messe im März.", className: "w-80" },
  parameters: { visual: { viewport: { width: 400, height: 170 } } },
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: {
    visual: { motion: [{ name: "focus", click: '[data-slot="textarea"]', frames: 6 }] },
  },
};

/** With `autoGrow` it grows with the text instead of scrolling. */
export const Filled: Story = {
  args: {
    autoGrow: true,
    defaultValue:
      "Wir sind eine Schreinerei mit acht Leuten in Rosenheim. Die alte Website ist von 2014 und auf dem Handy kaum zu lesen. Wichtig sind uns Anfragen für Küchen und Einbauschränke.",
  },
  parameters: { visual: { viewport: { width: 400, height: 220 } } },
};

/** In a field it takes the label, the description and the error like an input. */
export const InField: Story = {
  parameters: { visual: { viewport: { width: 400, height: 260 } } },
  render: (args) => (
    <Field invalid className="w-80">
      <FieldLabel>Ihr Anliegen</FieldLabel>
      <Textarea {...args} className={undefined} defaultValue="Website" />
      <FieldError match>Bitte beschreiben Sie Ihr Anliegen in ein, zwei Sätzen.</FieldError>
      <FieldDescription>Je genauer, desto passender unser Angebot.</FieldDescription>
    </Field>
  ),
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: "Wird von uns ausgefüllt." },
};

const MISSING = "Bitte beschreiben Sie Ihr Anliegen in ein, zwei Sätzen.";

/** As a test: a required one left empty is refused in the form's own words, and only those. */
export const Required: Story = {
  render: (args) => (
    <Form className="w-80">
      <Field name="request">
        <FieldLabel>Ihr Anliegen</FieldLabel>
        <Textarea {...args} className={undefined} required />
        <FieldError requiredMessage={MISSING} />
      </Field>
      <Button type="submit" variant="primary" className="self-start">
        Anfrage senden
      </Button>
    </Form>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const input = canvas.getByLabelText("Ihr Anliegen");
    const lines = () => canvasElement.querySelectorAll('[data-slot="field-error"]');
    await userEvent.click(canvas.getByRole("button", { name: "Anfrage senden" }));
    await waitFor(() => expect(canvas.getByText(MISSING)).toBeVisible());
    await expect(lines()).toHaveLength(1);
    await expect(lines()[0]).toHaveTextContent(MISSING);
    await expect(input).toHaveFocus();
    await expect(input).toHaveAccessibleDescription(MISSING);
    await userEvent.type(input, "Neue Website bis März");
    await waitFor(() => expect(lines()).toHaveLength(0));
  },
};
