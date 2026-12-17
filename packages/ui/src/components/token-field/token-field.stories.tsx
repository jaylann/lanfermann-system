import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/field/field";

import {
  caretAfter,
  caretToEnd,
  Controlled,
  MANY_OPTIONS,
  PROMPT,
  Typed,
  valueOf,
} from "./story-data";
import { TokenField } from "./token-field";

const meta = {
  title: "Components/TokenField",
  component: TokenField,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 560, height: 260 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** A prompt that reads values of earlier steps: each is one chip in the line. */
export const Default: Story = {
  render: () => (
    <Field className="w-[30rem]">
      <FieldLabel nativeLabel={false} render={<div />}>
        Anweisung an die KI
      </FieldLabel>
      <Controlled initial={PROMPT} />
      <FieldDescription>
        Mit / fügen Sie einen Wert aus einem früheren Schritt ein.
      </FieldDescription>
    </Field>
  ),
};

/** One line, as a subject: Enter adds nothing, pasted lines become one. */
export const OneLine: Story = {
  parameters: { visual: { viewport: { width: 560, height: 140 } } },
  render: () => (
    <Field className="w-[30rem]">
      <FieldLabel nativeLabel={false} render={<div />}>
        Betreff
      </FieldLabel>
      <Controlled
        multiline={false}
        initial="Neue Bewertung mit {{trigger.stars}} Sternen von {{trigger.author}}"
      />
    </Field>
  ),
};

/** Empty, it shows an example. */
export const Placeholder: Story = {
  parameters: { visual: { viewport: { width: 560, height: 120 } } },
  render: () => (
    <div className="w-[30rem]">
      <Controlled placeholder="z. B. Danke für Ihre Bewertung, {{trigger.author}}!" />
    </div>
  ),
};

/** In a field with an error: the danger edge and the reason in words. */
export const Invalid: Story = {
  parameters: { visual: { viewport: { width: 560, height: 200 } } },
  render: () => (
    <Field invalid className="w-[30rem]">
      <FieldLabel nativeLabel={false} render={<div />}>
        Antwort
      </FieldLabel>
      <Controlled initial="Danke, {{steps.alt.text}}!" />
      <FieldError match>Bitte wählen Sie einen Wert, den es gibt.</FieldError>
      <FieldDescription>Die Antwort geht so an den Kunden.</FieldDescription>
    </Field>
  ),
};

export const Disabled: Story = {
  parameters: { visual: { viewport: { width: 560, height: 160 } } },
  render: () => (
    <Field disabled className="w-[30rem]">
      <FieldLabel nativeLabel={false} render={<div />}>
        Anweisung an die KI
      </FieldLabel>
      <Controlled initial="Fasse {{trigger.text}} in einem Satz zusammen." />
    </Field>
  ),
};

/** Read only: it can be selected and copied, not changed. */
export const ReadOnly: Story = {
  parameters: { visual: { viewport: { width: 560, height: 160 } } },
  render: () => (
    <Field className="w-[30rem]">
      <FieldLabel nativeLabel={false} render={<div />}>
        Anweisung an die KI
      </FieldLabel>
      <Controlled readOnly initial="Fasse {{trigger.text}} in einem Satz zusammen." />
    </Field>
  ),
};

/** A long text grows the field up to about twelve lines; then it scrolls. */
export const Scrolling: Story = {
  parameters: { visual: { viewport: { width: 560, height: 420 } } },
  render: () => (
    <div className="w-[30rem]">
      <Controlled initial={`${PROMPT}\n\n${PROMPT}\n\n${PROMPT}`} />
    </div>
  ),
};

/** Typing „/st“ opens the list at the caret, filtered: the best match first, highlighted. */
export const ListOpen: Story = {
  parameters: { visual: { viewport: { width: 560, height: 360 } } },
  render: () => (
    <Typed text=" /st">
      <div className="w-[30rem]">
        <Controlled initial="Bewertung mit" />
      </div>
    </Typed>
  ),
};

/** Every value of a workflow of several steps, under their steps: the list scrolls. */
export const LongList: Story = {
  parameters: { visual: { viewport: { width: 560, height: 480 } } },
  render: () => (
    <Typed text="/">
      <div className="w-[30rem]">
        <Controlled options={MANY_OPTIONS} />
      </div>
    </Typed>
  ),
};

/** Nothing matches what was typed: a quiet line says so. */
export const NothingFound: Story = {
  parameters: { visual: { viewport: { width: 560, height: 200 } } },
  render: () => (
    <Typed text="Hallo /xyz">
      <div className="w-[30rem]">
        <Controlled />
      </div>
    </Typed>
  ),
};

/**
 * The look of the chips, to choose from: `flat` (the default, like a `Badge`, quiet in the text)
 * and `plug` (raised, like a `Chip` on its own). A value that reads nothing is drawn in the
 * warning's colours either way.
 */
export const ChipLooks: Story = {
  parameters: { visual: { viewport: { width: 560, height: 300 } } },
  render: () => (
    <div className="flex w-[30rem] flex-col gap-4">
      {(["flat", "plug"] as const).map((variant) => (
        <Field key={variant}>
          <FieldLabel nativeLabel={false} render={<div />}>
            {variant === "flat" ? "Flach (flat)" : "Erhaben (plug)"}
          </FieldLabel>
          <Controlled
            chipVariant={variant}
            initial="Sprich {{trigger.author}} an und nenne {{trigger.stars}} Sterne. Fehlt: {{steps.alt.text}}"
          />
        </Field>
      ))}
    </div>
  ),
};

const onValueChange = fn();

/**
 * The keyboard path: the trigger opens the list, typing filters it, the arrows and Enter insert
 * a value as a chip; Backspace takes a chip whole, and undo brings it back.
 */
export const Keyboard: Story = {
  args: { onValueChange },
  render: (args: Partial<ComponentProps<typeof Controlled>>) => (
    <div className="w-[30rem]">
      <Controlled initial="Danke für" onValueChange={args.onValueChange} />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const field = canvas.getByRole("textbox", { name: "Anweisung" });
    field.focus();
    caretToEnd(field);

    await step("the trigger opens the list, and the focus stays in the field", async () => {
      await keys.keyboard(" /");
      const list = await screen.findByRole("listbox", { name: "Werte" });
      await waitFor(() => expect(list).toBeVisible());
      await expect(field).toHaveFocus();
      await expect(field).toHaveAttribute("aria-controls");
      await expect(field.getAttribute("aria-activedescendant")).toBeTruthy();
    });

    await step("typing filters the list, the best match highlighted", async () => {
      await keys.keyboard("ver");
      const options = await screen.findAllByRole("option");
      await expect(options[0]).toHaveTextContent("Verfasser");
      await expect(options[0]).toHaveAttribute("aria-selected", "true");
    });

    await step("Enter inserts the value as a chip, in place of what was typed", async () => {
      await keys.keyboard("{Enter}");
      await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
      await expect(valueOf(canvasElement)).toBe("Danke für {{trigger.author}}");
      await expect(field.querySelector('[data-slot="token-field-chip"]')).toHaveTextContent(
        "Neue Bewertung › Verfasser",
      );
      await expect(field).toHaveFocus();
    });

    await step("typing goes on after the chip", async () => {
      await keys.keyboard("!");
      await expect(valueOf(canvasElement)).toBe("Danke für {{trigger.author}}!");
    });

    await step("the arrow steps over the chip, Backspace there takes the space", async () => {
      await keys.keyboard("{ArrowLeft}{ArrowLeft}{Backspace}");
      await expect(valueOf(canvasElement)).toBe("Danke für{{trigger.author}}!");
    });

    await step("Backspace after the chip takes it whole", async () => {
      await keys.keyboard("{ArrowRight}{Backspace}");
      await expect(valueOf(canvasElement)).toBe("Danke für!");
      await expect(field.querySelector('[data-slot="token-field-chip"]')).toBeNull();
    });

    await step("Escape closes the list and keeps what was typed", async () => {
      caretToEnd(field);
      await keys.keyboard(" /da");
      await screen.findByRole("listbox");
      await keys.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
      await expect(valueOf(canvasElement)).toBe("Danke für! /da");
    });

    await step("the caller heard every change, and only changes", async () => {
      const calls = onValueChange.mock.calls.map(([next]) => String(next));
      for (let i = 1; i < calls.length; i++) {
        await expect(calls[i]).not.toBe(calls[i - 1]);
      }
    });
  },
};

/** Undo and redo are the browser's own: a chip taken away comes back, and goes again. */
export const Undo: Story = {
  render: () => (
    <div className="w-[30rem]">
      <Controlled aria-label="Text" initial="Danke für {{trigger.author}}!" />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const field = canvas.getByRole("textbox", { name: "Text" });
    const chip = () => field.querySelector('[data-slot="token-field-chip"]');
    await waitFor(() => expect(chip()).not.toBeNull());
    field.focus();
    await step("Backspace takes the chip, undo brings it back, redo takes it again", async () => {
      const found = chip();
      if (found) caretAfter(found);
      await keys.keyboard("{Backspace}");
      await expect(valueOf(canvasElement)).toBe("Danke für !");
      document.execCommand("undo");
      await waitFor(() => expect(valueOf(canvasElement)).toBe("Danke für {{trigger.author}}!"));
      await waitFor(() => expect(chip()).toHaveTextContent("Neue Bewertung › Verfasser"));
      document.execCommand("redo");
      await waitFor(() => expect(valueOf(canvasElement)).toBe("Danke für !"));
    });
    await step("typing is undone too", async () => {
      caretToEnd(field);
      // Plain letters: when a test types „ß“, Firefox takes it back as an undo step of its own.
      await keys.keyboard(" Bis bald");
      await expect(valueOf(canvasElement)).toBe("Danke für ! Bis bald");
      document.execCommand("undo");
      await waitFor(() => expect(valueOf(canvasElement)).toBe("Danke für !"));
    });
  },
};

/** Pasted text goes in as plain text: a token in it becomes a chip, line breaks stay breaks. */
export const Pasting: Story = {
  render: () => (
    <div className="flex w-[30rem] flex-col gap-3">
      <Controlled aria-label="Text" />
      <Controlled aria-label="Betreff" multiline={false} />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const [text, subject] = canvas.getAllByRole("textbox");
    const values = () =>
      Array.from(
        canvasElement.querySelectorAll<HTMLInputElement>('input[type="hidden"]'),
        (input) => input.value,
      );
    await step("a token in pasted text becomes a chip", async () => {
      text?.focus();
      await userEvent.paste("Sterne: {{trigger.stars}} von 5\nDanke!");
      await expect(values()[0]).toBe("Sterne: {{trigger.stars}} von 5\nDanke!");
      await expect(text?.querySelectorAll('[data-slot="token-field-chip"]')).toHaveLength(1);
    });
    await step("one step of undo takes the whole paste back", async () => {
      document.execCommand("undo");
      await waitFor(() => expect(values()[0]).toBe(""));
    });
    await step("on one line, pasted breaks become spaces", async () => {
      subject?.focus();
      await userEvent.paste("Neue Bewertung\r\nvon {{trigger.author}}");
      await expect(values()[1]).toBe("Neue Bewertung von {{trigger.author}}");
    });
  },
};

/** Typing that completes a token makes it a chip at once; copying gives the raw text. */
export const TypingAToken: Story = {
  render: () => (
    <div className="w-[30rem]">
      <Controlled aria-label="Text" options={undefined} />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const field = canvas.getByRole("textbox", { name: "Text" });
    field.focus();
    await step("the closing braces make the chip", async () => {
      await keys.keyboard("Hallo {{{{trigger.author}} und");
      await expect(valueOf(canvasElement)).toBe("Hallo {{trigger.author}} und");
      await expect(field.querySelectorAll('[data-slot="token-field-chip"]')).toHaveLength(1);
    });
    await step("a copy of the whole text holds the token's raw text", async () => {
      let copied: string | undefined;
      // After the field's own handler: what it put on the clipboard.
      const listen = (event: ClipboardEvent) => {
        copied = event.clipboardData?.getData("text/plain");
      };
      document.addEventListener("copy", listen);
      document.getSelection()?.selectAllChildren(field);
      await keys.copy();
      document.removeEventListener("copy", listen);
      await expect(copied).toBe("Hallo {{trigger.author}} und");
    });
  },
};

/** A chip is as tall as a line of text: a line with chips stands as high as one without. */
export const LineHeight: Story = {
  render: () => (
    <div className="flex w-[30rem] flex-col gap-3">
      <Controlled aria-label="Ohne" initial="Hallo Welt" />
      <Controlled aria-label="Mit" initial="Hallo {{trigger.author}}" />
      <Controlled aria-label="Zeilen" initial={"Hallo\n{{trigger.author}}\n{{trigger.stars}}"} />
    </div>
  ),
  play: async ({ canvas }) => {
    const height = (name: string) =>
      canvas.getByRole("textbox", { name }).getBoundingClientRect().height;
    await waitFor(() => expect(height("Mit")).toBe(height("Ohne")));
    const line = parseFloat(
      getComputedStyle(canvas.getByRole("textbox", { name: "Ohne" })).lineHeight,
    );
    await expect(height("Zeilen")).toBeCloseTo(height("Ohne") + 2 * line, 0);
  },
};

/** Enter breaks the line; an empty last line holds the caret, and the value says it once. */
export const LineBreaks: Story = {
  render: () => (
    <div className="flex w-[30rem] flex-col gap-3">
      <Controlled aria-label="Text" />
      <Controlled aria-label="Betreff" multiline={false} />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const values = () =>
      Array.from(
        canvasElement.querySelectorAll<HTMLInputElement>('input[type="hidden"]'),
        (input) => input.value,
      );
    await step("Enter at the end makes one break", async () => {
      canvas.getByRole("textbox", { name: "Text" }).focus();
      await keys.keyboard("Hallo{Enter}");
      await expect(values()[0]).toBe("Hallo\n");
      await keys.keyboard("Welt");
      await expect(values()[0]).toBe("Hallo\nWelt");
    });
    await step("on one line, Enter adds nothing", async () => {
      canvas.getByRole("textbox", { name: "Betreff" }).focus();
      await keys.keyboard("Hallo{Enter}Welt");
      await expect(values()[1]).toBe("HalloWelt");
    });
  },
};

/** `maxLength` counts a token by its raw text, and refuses what goes beyond. */
export const MaxLength: Story = {
  render: () => (
    <div className="w-[30rem]">
      <Controlled aria-label="Kurz" maxLength={12} initial="Hallo" />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const field = canvas.getByRole("textbox", { name: "Kurz" });
    field.focus();
    caretToEnd(field);
    await keys.keyboard(" Welt und mehr");
    await expect(valueOf(canvasElement)).toBe("Hallo Welt u");
  },
};

/**
 * The caret stands before a chip that starts a line, and after one that ends it: the arrows
 * reach both places, typing goes there, and Backspace at the line's start joins the lines.
 */
export const LineStarts: Story = {
  render: () => (
    <div className="w-[30rem]">
      <Controlled aria-label="Text" initial={"Hallo\n{{trigger.author}} schreibt"} />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const field = canvas.getByRole("textbox", { name: "Text" });
    const chip = () => field.querySelector('[data-slot="token-field-chip"]');
    await waitFor(() => expect(chip()).not.toBeNull());
    field.focus();

    await step(
      "the arrow goes from after the chip to before it, and typing lands there",
      async () => {
        const found = chip();
        if (found) caretAfter(found);
        await keys.keyboard("{ArrowLeft}x");
        await expect(valueOf(canvasElement)).toBe("Hallo\nx{{trigger.author}} schreibt");
      },
    );

    await step("Backspace at the line's start joins the lines in one press", async () => {
      await keys.keyboard("{Backspace}");
      await expect(valueOf(canvasElement)).toBe("Hallo\n{{trigger.author}} schreibt");
      await keys.keyboard("{Backspace}");
      await expect(valueOf(canvasElement)).toBe("Hallo{{trigger.author}} schreibt");
    });

    await step("undo splits them again", async () => {
      document.execCommand("undo");
      await waitFor(() =>
        expect(valueOf(canvasElement)).toBe("Hallo\n{{trigger.author}} schreibt"),
      );
    });

    await step("from the end of the line above, the arrow reaches the line's start", async () => {
      const first = field.firstChild;
      if (first) document.getSelection()?.collapse(first, 5);
      await keys.keyboard("{ArrowRight}y");
      await expect(valueOf(canvasElement)).toBe("Hallo\ny{{trigger.author}} schreibt");
    });

    await step("after a chip that ends the text, typing goes on after it", async () => {
      caretToEnd(field);
      await keys.keyboard("{Backspace>9/}");
      await expect(valueOf(canvasElement)).toBe("Hallo\ny{{trigger.author}}");
      await keys.keyboard("!");
      await expect(valueOf(canvasElement)).toBe("Hallo\ny{{trigger.author}}!");
    });
  },
};
