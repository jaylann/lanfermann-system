import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar, CardContent } from "@/components/card/card";
import { FieldRowGroup } from "@/components/field/field";
import { Form } from "@/components/form/form";
import { Heading } from "@/components/heading/heading";
import { SelectField } from "@/components/select-field/select-field";
import { Toggle } from "@/components/toggle/toggle";

import { TextField } from "./text-field";

const meta = {
  title: "Components/TextField",
  component: TextField,
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 380, height: 150 },
      target: '[data-slot="input"]',
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** A project's name: the label above, the input as wide as the field. */
export const Default: Story = {
  render: () => (
    <TextField
      className="w-72"
      name="name"
      label="Name des Projekts"
      defaultValue="Website Bäckerei Kornprobst"
    />
  ),
};

/** Empty, with an example in italics and a line that says what the text is for. */
export const WithDescription: Story = {
  name: "With description",
  parameters: { visual: { viewport: { width: 380, height: 170 } } },
  render: () => (
    <TextField
      className="w-72"
      name="domain"
      label="Domain"
      placeholder="z. B. kornprobst.de"
      description="Ohne https://, so wie sie im Browser steht."
      inputMode="url"
      spellCheck={false}
    />
  ),
};

function ProjectForm(props: {
  errors?: Record<string, string>;
  defaultValue?: string;
  className?: string;
}) {
  return (
    <Form className={props.className ?? "w-72"} errors={props.errors}>
      <TextField
        name="name"
        label="Name des Projekts"
        description="So steht es in der Übersicht."
        defaultValue={props.defaultValue}
        required
        requiredMessage="Bitte geben Sie einen Namen ein."
        maxLength={80}
      />
      <TextField
        name="domain"
        label="Domain"
        placeholder="z. B. kornprobst.de"
        inputMode="url"
        spellCheck={false}
      />
      <Button type="submit" variant="primary" className="self-start">
        Projekt anlegen
      </Button>
    </Form>
  );
}

/**
 * Required, and silent until the form is sent: then the field says what to do, the error grows
 * in under the help and the input takes the focus. Spaces alone count as empty.
 */
export const Required: Story = {
  parameters: {
    visual: {
      viewport: { width: 380, height: 300 },
      motion: [{ name: "submit-empty", click: 'button[type="submit"]', frames: 8 }],
    },
  },
  render: () => <ProjectForm />,
};

/** What the server rejected arrives through the form's `errors` and stands in the same line. */
export const Rejected: Story = {
  parameters: { visual: { viewport: { width: 380, height: 300 } } },
  render: () => (
    <ProjectForm
      defaultValue="Website Bäckerei Kornprobst"
      errors={{ name: "Ein Projekt mit diesem Namen gibt es schon." }}
    />
  ),
};

/** Disabled: label and input step back together, and the text is not submitted. */
export const Disabled: Story = {
  render: () => (
    <TextField
      className="w-72"
      name="name"
      label="Name des Projekts"
      defaultValue="Website Bäckerei Kornprobst"
      disabled
    />
  ),
};

/** In each size, beside a `SelectField` of the same size: one height, one inset, one baseline. */
export const BesideASelect: Story = {
  name: "Beside a select",
  parameters: { visual: { viewport: { width: 620, height: 400 } } },
  render: () => (
    <div className="flex w-[34rem] max-w-full flex-col gap-6">
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size} className="grid grid-cols-2 items-start gap-4">
          <TextField
            name={`name-${size}`}
            label="Name"
            defaultValue="Website Bäckerei Kornprobst"
            description="So steht es in der Übersicht."
            size={size}
          />
          <SelectField
            name={`status-${size}`}
            label="Status"
            description="Pausierte Projekte fehlen dort."
            items={{ building: "In Arbeit", live: "Live", paused: "Pausiert" }}
            defaultValue="building"
            size={size}
          />
        </div>
      ))}
    </div>
  ),
};

/**
 * Inline, as the rows of a card of settings in a `FieldRowGroup`: the labels at the start, the
 * inputs at the end at a width of their own on one left edge, the help under its row.
 */
export const Inline: Story = {
  parameters: { visual: { viewport: { width: 460, height: 260 } } },
  render: () => (
    <Card className="w-[26rem] max-w-full">
      <CardBar>
        <Heading level={2} size="label">
          Adresse
        </Heading>
      </CardBar>
      <CardContent className="px-5 py-4">
        <FieldRowGroup>
          <TextField
            name="slug"
            label="Kürzel"
            defaultValue="kornprobst"
            spellCheck={false}
            layout="inline"
            description="Steht in der Adresse des Projekts."
          />
          <TextField
            name="domain"
            label="Domain"
            defaultValue="kornprobst.de"
            inputMode="url"
            spellCheck={false}
            layout="inline"
          />
        </FieldRowGroup>
      </CardContent>
    </Card>
  ),
};

/** On a phone the field takes the width of the form; its text is 16px, so iOS does not zoom. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 320 }, motion: [] } },
  render: () => <ProjectForm className="w-full" defaultValue="Website Bäckerei Kornprobst" />,
};

/**
 * As a test: the label and the help belong to the input, a blank required field stops the form
 * and says what to do (spaces alone too), the message goes as soon as there is a name, and the
 * form carries the text under the field's name.
 */
export const Keyboard: Story = {
  render: () => <ProjectForm />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const input = canvas.getByRole("textbox", { name: "Name des Projekts" });
    const submit = canvas.getByRole("button", { name: "Projekt anlegen" });
    const form = canvasElement.querySelector("form");
    if (!form) throw new Error("The story has no form.");
    const message = "Bitte geben Sie einen Namen ein.";

    await step("The label names the input, the help describes it, it is required", async () => {
      await expect(input).toHaveAccessibleName("Name des Projekts");
      await expect(input).toHaveAccessibleDescription("So steht es in der Übersicht.");
      await expect(input).toBeRequired();
      await expect(input).toHaveAttribute("autocomplete", "off");
    });

    await step("Sent blank, the form stops and the field says what to do", async () => {
      await userEvent.click(submit);
      const error = await canvas.findByText(message);
      await waitFor(() => expect(error).toBeVisible());
      // One line, not the browser's sentence beside it.
      await expect(canvasElement.querySelectorAll('[data-slot="field-error"]')).toHaveLength(1);
      await expect(input).toHaveAttribute("aria-invalid", "true");
      await expect(input).toHaveAccessibleDescription(/Bitte geben Sie einen Namen ein\./);
      await waitFor(() => expect(input).toHaveFocus());
    });

    await step("A name takes the message away", async () => {
      await userEvent.type(input, "Website Kornprobst");
      await waitFor(() => expect(canvas.queryByText(message)).not.toBeInTheDocument());
      await expect(input).not.toHaveAttribute("aria-invalid");
    });

    await step("Spaces alone are refused as blank, in the same words", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "   ");
      await userEvent.click(submit);
      // One line: the empty field's line has gone once its leaving ends.
      await waitFor(() => expect(canvas.getAllByText(message)).toHaveLength(1));
      await waitFor(() => expect(canvas.getByText(message)).toBeVisible());
      await expect(input).toHaveAttribute("aria-invalid", "true");
    });

    await step("The form carries the text under the field's name", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "Website Kornprobst");
      await expect(new FormData(form).get("name")).toBe("Website Kornprobst");
      await expect(new FormData(form).get("domain")).toBe("");
    });
  },
};

function AddressForm() {
  return (
    <Form className="w-72">
      <TextField name="city" label="Ort" required />
      {/* An empty message counts as none: the browser's sentence shows, not an empty line. */}
      <TextField name="street" label="Straße" required requiredMessage="" />
      <Button type="submit" variant="primary" className="self-start">
        Adresse speichern
      </Button>
    </Form>
  );
}

/**
 * As a test: a required field without words of its own says it in the browser's sentence, for
 * spaces alone too; an empty `requiredMessage` counts as none.
 */
export const BrowserSentence: Story = {
  name: "Browser sentence",
  render: () => <AddressForm />,
  play: async ({ canvas, userEvent, step }) => {
    const city = canvas.getByRole("textbox", { name: "Ort" });
    const street = canvas.getByRole("textbox", { name: "Straße" });
    const submit = canvas.getByRole("button", { name: "Adresse speichern" });
    const errorOf = (input: HTMLElement) =>
      input.closest('[data-slot="field"]')?.querySelector('[data-slot="field-error"]');

    await step("Sent empty, both say it in the browser's sentence", async () => {
      await userEvent.click(submit);
      for (const input of [city, street]) {
        await waitFor(() => expect(input).toHaveAttribute("aria-invalid", "true"));
        await waitFor(() => expect(errorOf(input)?.textContent?.trim()).toBeTruthy());
      }
    });

    await step("Spaces alone are refused, and the line still says why", async () => {
      await userEvent.type(city, "   ");
      await userEvent.click(submit);
      await expect(city).toHaveValue("   ");
      await expect(city).toHaveAttribute("aria-invalid", "true");
      await waitFor(() => expect(errorOf(city)?.textContent?.trim()).toBeTruthy());
    });

    await step("A place takes the error away", async () => {
      await userEvent.clear(city);
      await userEvent.type(city, "Rosenheim");
      await waitFor(() => expect(city).not.toHaveAttribute("aria-invalid"));
    });
  },
};

/**
 * A message the page holds, without a kit `Form`: a form inside another's pane checks its values
 * itself and hands the field its `error`. The field is invalid and says what to do.
 */
export const WithError: Story = {
  name: "With error",
  parameters: { visual: { viewport: { width: 380, height: 170 } } },
  render: () => (
    <TextField
      className="w-72"
      name="slug"
      label="Kürzel"
      defaultValue="kornprobst-website"
      spellCheck={false}
      error="Gib höchstens zwölf Zeichen ein."
    />
  ),
};

/**
 * A pane that checks the slug itself and hands the field its `error`: the key „Kürzel prüfen“
 * sets the message while it is on and clears it when it goes off. The line grows in as every
 * error does and closes as it came, the field below gliding up with it.
 */
function SlugPane() {
  const [checked, setChecked] = useState(false);
  return (
    <div className="flex w-72 flex-col gap-4">
      <TextField
        name="slug"
        label="Kürzel"
        defaultValue="kornprobst-website"
        spellCheck={false}
        error={checked ? "Gib höchstens zwölf Zeichen ein." : undefined}
      />
      <TextField name="domain" label="Domain" defaultValue="kornprobst.de" spellCheck={false} />
      <div className="self-start">
        <Toggle pressed={checked} onPressedChange={setChecked}>
          Kürzel prüfen
        </Toggle>
      </div>
    </div>
  );
}

/**
 * The page sets the error and clears it again: the line grows in, and closes as it came, with
 * its words, while the field below glides up.
 */
export const ErrorFromPage: Story = {
  name: "Error from page",
  parameters: {
    visual: {
      viewport: { width: 380, height: 260 },
      motion: [
        { name: "set", click: '[data-slot="toggle"]', frames: 8 },
        {
          // Set, then cleared as soon as it stands: the close is the grow played back.
          name: "set-and-clear",
          click: '[data-slot="toggle"]',
          then: { click: '[data-slot="toggle"]', at: 1000 },
          frames: 10,
        },
      ],
    },
  },
  render: () => <SlugPane />,
};

/**
 * As a test: an error the page clears closes over its own words and then goes, and the field is
 * valid again.
 */
export const ErrorFromPageClears: Story = {
  name: "Error from page clears",
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const slug = canvas.getByRole("textbox", { name: "Kürzel" });
    const line = () => canvasElement.querySelector<HTMLElement>('[data-slot="field-error"]');

    await step("The page sets the error: the line grows in", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Kürzel prüfen" }));
      await expect(slug).toHaveAttribute("aria-invalid", "true");
      await waitFor(() => expect(line()).toHaveTextContent("Gib höchstens zwölf Zeichen ein."));
    });

    await step("Cleared, it closes with its words, then goes", async () => {
      await waitFor(() => expect(line()).not.toHaveAttribute("data-starting-style"));
      // The closing frames are recorded as they happen: a fast runner can be past them by the
      // time an assertion after the click looks.
      const closing: string[] = [];
      const watch = new MutationObserver(() => {
        const current = line();
        if (current?.hasAttribute("data-ending-style")) closing.push(current.textContent ?? "");
      });
      watch.observe(canvasElement, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["data-ending-style"],
      });
      await userEvent.click(canvas.getByRole("button", { name: "Kürzel prüfen" }));
      await expect(slug).not.toHaveAttribute("aria-invalid");
      await waitFor(() => expect(line()).toBeNull());
      watch.disconnect();
      await expect(closing.length).toBeGreaterThan(0);
      for (const words of closing)
        await expect(words).toContain("Gib höchstens zwölf Zeichen ein.");
    });
  },
  render: () => <SlugPane />,
};

/**
 * Optional fields among required ones, inline in a `FieldRowGroup`: a quiet „Optional“ beside
 * the label, „Optional.“ for assistive tech before the help. An error stands under its row.
 */
export const Optional: Story = {
  parameters: { visual: { viewport: { width: 460, height: 300 } } },
  render: () => (
    <Card className="w-[26rem] max-w-full">
      <CardBar>
        <Heading level={2} size="label">
          Adresse
        </Heading>
      </CardBar>
      <CardContent className="px-5 py-4">
        <FieldRowGroup>
          <TextField
            name="slug"
            label="Kürzel"
            defaultValue="kornprobst-website"
            spellCheck={false}
            layout="inline"
            error="Gib höchstens zwölf Zeichen ein."
          />
          <TextField
            name="domain"
            label="Domain"
            placeholder="z. B. kornprobst.de"
            inputMode="url"
            spellCheck={false}
            layout="inline"
            optional
            description="Ohne sie bleibt die Adresse bei uns."
          />
          <TextField name="note" label="Notiz" layout="inline" optional />
        </FieldRowGroup>
      </CardContent>
    </Card>
  ),
};
