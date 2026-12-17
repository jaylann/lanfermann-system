import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useRef, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/dialog/dialog";
import { Field, FieldError, FieldLabel } from "@/components/field/field";

import { caretToEnd, Controlled, OPTIONS, PATTERN, renderToken, valueOf } from "./story-data";
import { TokenField, type TokenFieldHandle } from "./token-field";

/**
 * How a `TokenField` behaves with the page around it: a caller that refuses or rewrites a
 * change, a value from outside, `insert()` from a key, a dialog, a drop, markup that gets in,
 * validation and the server. Stories for the tests; the pictures are in `Components/TokenField`.
 */
const meta = {
  title: "Components/TokenField behaviour",
  component: TokenField,
  parameters: { layout: "padded", visual: { viewport: { width: 560, height: 260 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** Waits for the field's own `selectionchange` to have been handled. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

const joined = fn();

/**
 * Every change reaches the caller, also one after which the field draws its text anew because
 * markup got in that it does not make itself.
 */
export const EveryChangeIsTold: Story = {
  render: () => (
    <div className="w-[30rem]">
      <Controlled aria-label="Text" initial={"Hallo\nWelt"} onValueChange={joined} />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const field = canvas.getByRole("textbox", { name: "Text" });
    field.focus();
    await step("Backspace at a line's start joins the lines, and the caller hears it", async () => {
      const second = Array.from(field.childNodes).find((node) => node.textContent === "Welt");
      if (second) document.getSelection()?.collapse(second, 0);
      await keys.keyboard("{Backspace}");
      await expect(joined).toHaveBeenLastCalledWith("HalloWelt");
      await expect(valueOf(canvasElement)).toBe("HalloWelt");
    });
    await step("markup the field does not make is drawn away, and the change is told", async () => {
      caretToEnd(field);
      document.execCommand("insertHTML", false, "<b>fett</b>");
      await expect(joined).toHaveBeenLastCalledWith("HalloWeltfett");
      await expect(valueOf(canvasElement)).toBe("HalloWeltfett");
      await expect(field.querySelector("b")).toBeNull();
    });
  },
};

/** A caller that rewrites or refuses a change: the field shows what the caller keeps. */
export const RefusedAndRewritten: Story = {
  render: () => (
    <div className="flex w-[30rem] flex-col gap-3">
      <Controlled aria-label="Ohne Ziffern" keep={(next) => next.replace(/\d/g, "")} />
      <Controlled
        aria-label="Ohne Ausrufezeichen"
        placeholder="z. B. Danke"
        keep={(next, before) => (next.includes("!") ? before : next)}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const { userEvent: keys } = await import("vitest/browser");
    await step("a rewritten change is drawn as rewritten, the caret goes on", async () => {
      const field = canvas.getByRole("textbox", { name: "Ohne Ziffern" });
      field.focus();
      await keys.keyboard("a1b");
      await waitFor(() => expect(valueOf(canvasElement, 0)).toBe("ab"));
      await expect(field.textContent).toBe("ab");
      await keys.keyboard("c");
      await expect(valueOf(canvasElement, 0)).toBe("abc");
    });
    await step("a refused change is taken back, and no placeholder stands over text", async () => {
      const field = canvas.getByRole("textbox", { name: "Ohne Ausrufezeichen" });
      field.focus();
      await keys.keyboard("!");
      await waitFor(() => expect(field.textContent).toBe(""));
      await expect(valueOf(canvasElement, 1)).toBe("");
      await keys.keyboard("Hallo!");
      await waitFor(() => expect(field.textContent).toBe("Hallo"));
      await expect(valueOf(canvasElement, 1)).toBe("Hallo");
    });
  },
};

/** A value from outside while the field has the focus: drawn at once, the caret kept. */
function FromOutside() {
  const [value, setValue] = useState("");
  return (
    <div className="flex w-[30rem] flex-col items-start gap-3">
      <TokenField
        aria-label="Text"
        value={value}
        onValueChange={setValue}
        pattern={PATTERN}
        renderToken={renderToken}
        options={OPTIONS}
      />
      <Button
        size="sm"
        // The press keeps the focus in the field, as a toolbar key would.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setValue("Vorlage: {{trigger.stars}} Sterne")}
      >
        Vorlage einsetzen
      </Button>
    </div>
  );
}

export const ValueFromOutside: Story = {
  render: () => <FromOutside />,
  play: async ({ canvas, canvasElement }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const field = canvas.getByRole("textbox", { name: "Text" });
    field.focus();
    await keys.keyboard("abc");
    await keys.click(canvas.getByRole("button", { name: "Vorlage einsetzen" }));
    await expect(field).toHaveFocus();
    await waitFor(() =>
      expect(field.querySelector('[data-slot="token-field-chip"]')).toHaveTextContent(
        "Neue Bewertung › Sterne",
      ),
    );
    // The caret keeps its place in the text: after the third character.
    await keys.keyboard("!");
    await expect(valueOf(canvasElement)).toBe("Vor!lage: {{trigger.stars}} Sterne");
  },
};

/**
 * `insert()` through the `ref`: from a key outside the field, and from a picker in a dialog that
 * closes and then hands the value over in the next frame, as the hub's binding picker does.
 */
function Inserting({
  finalFocus,
}: {
  finalFocus?: ComponentProps<typeof DialogContent>["finalFocus"];
}) {
  const [value, setValue] = useState("Danke für ");
  const ref = useRef<TokenFieldHandle>(null);
  return (
    <div className="flex w-[30rem] flex-col items-start gap-3">
      <TokenField
        ref={ref}
        aria-label="Text"
        value={value}
        onValueChange={setValue}
        pattern={PATTERN}
        renderToken={renderToken}
        options={OPTIONS}
      />
      <div className="flex gap-2">
        <Button size="sm" onClick={() => ref.current?.insert("{{trigger.author}}")}>
          Am Ende einfügen
        </Button>
        <Button
          size="sm"
          onClick={() => {
            ref.current?.focus();
            ref.current?.insert("{{trigger.title}}");
          }}
        >
          Fokus und einfügen
        </Button>
        <Dialog>
          <DialogTrigger render={<Button size="sm" />}>Wert wählen</DialogTrigger>
          <DialogContent finalFocus={finalFocus}>
            <DialogHeader>
              <DialogTitle>Wert wählen</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <DialogClose
                render={<Button size="sm" />}
                onClick={() =>
                  requestAnimationFrame(() => {
                    ref.current?.focus();
                    ref.current?.insert("{{trigger.stars}}");
                  })
                }
              >
                Sterne einsetzen
              </DialogClose>
            </DialogBody>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

const insertSteps: Story["play"] = async ({ canvas, canvasElement, step }) => {
  const { userEvent: keys } = await import("vitest/browser");
  const field = canvas.getByRole("textbox", { name: "Text" });
  await step("before the field ever had the focus, the text goes in at the end", async () => {
    await keys.click(canvas.getByRole("button", { name: "Am Ende einfügen" }));
    await expect(valueOf(canvasElement)).toBe("Danke für {{trigger.author}}");
    await expect(field).toHaveFocus();
  });
  await step("from a dialog, in the next frame: where the caret last stood", async () => {
    const text = field.firstChild;
    if (text) document.getSelection()?.collapse(text, 5);
    await settle();
    await keys.click(canvas.getByRole("button", { name: "Wert wählen" }));
    const dialog = await screen.findByRole("dialog");
    await keys.click(within(dialog).getByRole("button", { name: "Sterne einsetzen" }));
    await waitFor(() =>
      expect(valueOf(canvasElement)).toBe("Danke{{trigger.stars}} für {{trigger.author}}"),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(field).toHaveFocus());
    await settle();
    await keys.keyboard("!");
    await expect(valueOf(canvasElement)).toBe("Danke{{trigger.stars}}! für {{trigger.author}}");
  });
  await step("focus() and insert() at once: where the caret last stood", async () => {
    await keys.click(canvas.getByRole("button", { name: "Fokus und einfügen" }));
    await expect(valueOf(canvasElement)).toBe(
      "Danke{{trigger.stars}}!{{trigger.title}} für {{trigger.author}}",
    );
  });
};

/** The dialog hands the focus back to its key, as a kit `Dialog` does by default. */
export const InsertThroughTheRef: Story = {
  render: () => <Inserting />,
  play: insertSteps,
};

/** The dialog hands the focus back nowhere (`finalFocus={false}`): the field takes it. */
export const InsertThroughTheRefNoFinalFocus: Story = {
  render: () => <Inserting finalFocus={false} />,
  play: insertSteps,
};

const inserted = fn();

/** Near `maxLength`, `insert()` puts in all of the text or none of it, and says which. */
function InsertingNearTheLimit() {
  const [value, setValue] = useState("Danke für die Bewertung ");
  const ref = useRef<TokenFieldHandle>(null);
  const insert = (text: string): void => {
    inserted(text, ref.current?.insert(text));
  };
  return (
    <div className="flex w-[30rem] flex-col items-start gap-3">
      <TokenField
        ref={ref}
        aria-label="Kurz"
        maxLength={30}
        value={value}
        onValueChange={setValue}
        pattern={PATTERN}
        renderToken={renderToken}
      />
      <div className="flex gap-2">
        <Button size="sm" onClick={() => insert("{{trigger.author}}")}>
          Verfasser
        </Button>
        <Button size="sm" onClick={() => insert("ab {{trigger.author}}")}>
          Text und Verfasser
        </Button>
        <Button size="sm" onClick={() => insert("Gruß")}>
          Gruß
        </Button>
      </div>
    </div>
  );
}

export const InsertWholeOrNothing: Story = {
  render: () => <InsertingNearTheLimit />,
  play: async ({ canvas, canvasElement }) => {
    const { userEvent: keys } = await import("vitest/browser");
    await keys.click(canvas.getByRole("button", { name: "Verfasser" }));
    await expect(inserted).toHaveBeenLastCalledWith("{{trigger.author}}", false);
    await expect(valueOf(canvasElement)).toBe("Danke für die Bewertung ");
    await keys.click(canvas.getByRole("button", { name: "Text und Verfasser" }));
    await expect(inserted).toHaveBeenLastCalledWith("ab {{trigger.author}}", false);
    await expect(valueOf(canvasElement)).toBe("Danke für die Bewertung ");
    await keys.click(canvas.getByRole("button", { name: "Gruß" }));
    await expect(inserted).toHaveBeenLastCalledWith("Gruß", true);
    await expect(valueOf(canvasElement)).toBe("Danke für die Bewertung Gruß");
  },
};

/** In a dialog: Escape closes the list and leaves the dialog open; a press on a row inserts. */
export const InADialog: Story = {
  render: () => (
    <Dialog defaultOpen modal={false}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Antwort bearbeiten</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Controlled aria-label="Antwort" initial="Danke," />
        </DialogBody>
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvasElement }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const page = within(canvasElement.ownerDocument.body);
    const field = await page.findByRole("textbox", { name: "Antwort" });
    field.focus();
    caretToEnd(field);
    await keys.keyboard(" /");
    await page.findByRole("listbox");
    await keys.keyboard("{Escape}");
    await waitFor(() => expect(page.queryByRole("listbox")).toBeNull());
    await expect(page.getByRole("dialog")).toBeInTheDocument();
    await keys.keyboard("ver");
    // The list opens only where the trigger is typed: once more.
    await keys.keyboard("{Backspace>4/} /ver");
    const option = await page.findByRole("option", { name: /Verfasser/ });
    await keys.click(option);
    await waitFor(() => expect(field.textContent).toContain("Neue Bewertung › Verfasser"));
    await expect(page.getByRole("dialog")).toBeInTheDocument();
  },
};

/** A drop of text from elsewhere goes in as plain text where it lands, its tokens as chips. */
export const Dropping: Story = {
  render: () => (
    <div className="w-[30rem]">
      <Controlled aria-label="Text" initial="Hallo" />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const field = canvas.getByRole("textbox", { name: "Text" });
    const box = field.getBoundingClientRect();
    const data = new DataTransfer();
    data.setData("text/plain", " {{trigger.stars}}");
    data.setData("text/html", "<b>fett</b>");
    const drop = new DragEvent("drop", {
      bubbles: true,
      cancelable: true,
      // Right of the text on its line: the end.
      clientX: box.right - 12,
      clientY: box.top + box.height / 2,
      dataTransfer: data,
    });
    field.dispatchEvent(drop);
    await expect(drop.defaultPrevented).toBe(true);
    await expect(valueOf(canvasElement)).toBe("Hallo {{trigger.stars}}");
    await expect(field.querySelector("b")).toBeNull();
  },
};

/** Pasted markup arrives as its plain text. */
export const PastingMarkup: Story = {
  render: () => (
    <div className="w-[30rem]">
      <Controlled aria-label="Text" />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const field = canvas.getByRole("textbox", { name: "Text" });
    field.focus();
    const data = new DataTransfer();
    data.setData("text/html", '<b>Fett</b> <i style="color:red">{{trigger.stars}}</i>');
    data.setData("text/plain", "Fett {{trigger.stars}}");
    await userEvent.paste(data);
    await expect(valueOf(canvasElement)).toBe("Fett {{trigger.stars}}");
    await expect(field.querySelector("b, i, [style]")).toBeNull();
  },
};

/** `maxLength` cuts a paste before a token that does not fit whole. */
export const MaxLengthPaste: Story = {
  render: () => (
    <div className="w-[30rem]">
      <Controlled aria-label="Kurz" maxLength={20} initial="Sterne: " />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const field = canvas.getByRole("textbox", { name: "Kurz" });
    field.focus();
    caretToEnd(field);
    await userEvent.paste("ab {{trigger.stars}}");
    await expect(valueOf(canvasElement)).toBe("Sterne: ab ");
  },
};

/** Inside a `Field` with `validationMode="onChange"`: the reason shows as the text changes. */
export const ValidatedOnChange: Story = {
  render: () => (
    <Field
      className="w-[30rem]"
      validationMode="onChange"
      validate={(value) =>
        typeof value === "string" && value.includes("{{steps.alt.text}}")
          ? "Bitte wählen Sie einen Wert, den es gibt."
          : null
      }
    >
      <FieldLabel nativeLabel={false} render={<div />}>
        Antwort
      </FieldLabel>
      <Controlled options={undefined} />
      <FieldError />
    </Field>
  ),
  play: async ({ canvas }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const field = canvas.getByRole("textbox", { name: "Antwort" });
    field.focus();
    await keys.keyboard("Danke ");
    await expect(field).toHaveAttribute("data-dirty");
    await expect(field).toHaveAttribute("data-filled");
    await keys.keyboard("{{{{steps.alt.text}}");
    await expect(
      await canvas.findByText("Bitte wählen Sie einen Wert, den es gibt."),
    ).toBeInTheDocument();
    await expect(field).toHaveAttribute("aria-invalid", "true");
  },
};

/** On one line, a value with line breaks is drawn as one line; it says so once changed. */
export const OneLineValueWithBreaks: Story = {
  render: () => (
    <div className="w-[30rem]">
      <Controlled aria-label="Betreff" multiline={false} initial={"Erste Zeile\nZweite Zeile"} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const field = canvas.getByRole("textbox", { name: "Betreff" });
    await waitFor(() => expect(field.textContent).toBe("Erste Zeile Zweite Zeile"));
    await expect(field.querySelectorAll("br")).toHaveLength(1);
    field.focus();
    caretToEnd(field);
    await keys.keyboard("!");
    await expect(valueOf(canvasElement)).toBe("Erste Zeile Zweite Zeile!");
  },
};

/** A value that starts with the trigger does not open the list again once it is inserted. */
export const TriggerInAValue: Story = {
  render: () => (
    <div className="w-[30rem]">
      <Controlled aria-label="Text" options={[{ value: "/heute", label: "Heute" }]} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const field = canvas.getByRole("textbox", { name: "Text" });
    field.focus();
    await keys.keyboard("Termin /heu");
    await screen.findByRole("listbox");
    await keys.keyboard("{Enter}");
    await expect(valueOf(canvasElement)).toBe("Termin /heute");
    await settle();
    await expect(screen.queryByRole("listbox")).toBeNull();
  },
};

/** The field controls the listbox itself; that nothing matches is said in a status line. */
export const ListForAssistiveTech: Story = {
  render: () => (
    <div className="w-[30rem]">
      <Controlled aria-label="Text" />
    </div>
  ),
  play: async ({ canvas }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const field = canvas.getByRole("textbox", { name: "Text" });
    field.focus();
    await keys.keyboard("/");
    const list = await screen.findByRole("listbox", { name: "Werte" });
    await expect(field.getAttribute("aria-controls")).toBe(list.id);
    await keys.keyboard("xyz");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await expect(field).not.toHaveAttribute("aria-controls");
    await expect(canvas.getByRole("status")).toHaveTextContent("Nichts gefunden.");
    await keys.keyboard("{Escape}");
    await waitFor(() => expect(canvas.getByRole("status")).toHaveTextContent(""));
  },
};

/**
 * Where the browser refuses its editing commands, what is pasted or chosen still goes in:
 * drawn directly, outside the undo history.
 */
export const CommandsRefused: Story = {
  render: () => (
    <div className="w-[30rem]">
      <Controlled aria-label="Text" initial="Danke" />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const { userEvent: keys } = await import("vitest/browser");
    const field = canvas.getByRole("textbox", { name: "Text" });
    field.focus();
    caretToEnd(field);
    Object.defineProperty(document, "execCommand", { value: () => false, configurable: true });
    try {
      await step("a paste", async () => {
        await userEvent.paste(" für {{trigger.stars}}");
        await expect(valueOf(canvasElement)).toBe("Danke für {{trigger.stars}}");
        await expect(field.querySelectorAll('[data-slot="token-field-chip"]')).toHaveLength(1);
      });
      await step("a value chosen from the list", async () => {
        await keys.keyboard(" /ver");
        await screen.findByRole("listbox");
        await keys.keyboard("{Enter}");
        await expect(valueOf(canvasElement)).toBe("Danke für {{trigger.stars}} {{trigger.author}}");
      });
      await step("typing goes on after what went in", async () => {
        await keys.keyboard("!");
        await expect(valueOf(canvasElement)).toBe(
          "Danke für {{trigger.stars}} {{trigger.author}}!",
        );
      });
    } finally {
      Reflect.deleteProperty(document, "execCommand");
    }
  },
};

/** Drawn on the server as plain text, then hydrated without a mismatch, then given its chips. */
export const ServerRender: Story = {
  render: () => <div data-testid="host" />,
  play: async ({ canvas }) => {
    const { renderToString } = await import("react-dom/server");
    const host = canvas.getByTestId("host");
    const tree = <Controlled aria-label="Vom Server" initial="Hallo {{trigger.stars}}" />;
    host.innerHTML = renderToString(tree);
    const field = within(host).getByRole("textbox", { name: "Vom Server" });
    await expect(field.textContent).toBe("Hallo {{trigger.stars}}");
    const errors: unknown[] = [];
    const root = hydrateRoot(host, tree, {
      onRecoverableError: (error) => errors.push(error),
    });
    await waitFor(() =>
      expect(
        within(host).getByRole("textbox").querySelector('[data-slot="token-field-chip"]'),
      ).toHaveTextContent("Neue Bewertung › Sterne"),
    );
    await expect(errors).toEqual([]);
    root.unmount();
    // A client render of the same tree draws the same.
    const fresh = document.createElement("div");
    host.append(fresh);
    const client = createRoot(fresh);
    client.render(tree);
    await waitFor(() =>
      expect(within(fresh).getByRole("textbox").textContent).toContain("Neue Bewertung › Sterne"),
    );
    client.unmount();
  },
};
