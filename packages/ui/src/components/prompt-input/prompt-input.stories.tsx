import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState } from "react";
import { expect, fn, waitFor } from "storybook/test";

import { Attachment, type AttachmentStatus } from "@/components/attachment/attachment";
import { FILES, type StoryFile } from "@/components/attachment/story-files";
import { Card, CardContent } from "@/components/card/card";
import { Text } from "@/components/text/text";
import { toast, Toaster } from "@/components/toast/toast";
import { useToasterLift } from "@/components/toast/toaster-lift";

import {
  PromptInput,
  PromptInputActions,
  PromptInputAttach,
  PromptInputAttachments,
  PromptInputSubmit,
  PromptInputTextarea,
} from "./prompt-input";

const meta = {
  title: "Components/PromptInput",
  component: PromptInput,
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 720, height: 220 },
      target: '[data-slot="prompt-input-submit"]',
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const sent = fn();
const stopped = fn();
const added = fn();

type PromptFile = StoryFile & { status: AttachmentStatus };

const PLACEHOLDER = "z. B. Fasse das Angebot für die Bäckerei Kornprobst zusammen";

/** A prompt as a product holds it: its files, whether an answer runs. Nothing is sent. */
function Prompt({
  text = "",
  files: initialFiles = [],
  running: initialRunning = false,
  disabled,
  surface,
  focusHalo,
}: {
  text?: string;
  files?: PromptFile[];
  running?: boolean;
  disabled?: boolean;
  surface?: "field" | "dock";
  focusHalo?: boolean;
}) {
  const [files, setFiles] = useState(initialFiles);
  const [running, setRunning] = useState(initialRunning);
  const count = useRef(0);
  return (
    <PromptInput
      defaultValue={text}
      running={running}
      disabled={disabled}
      surface={surface}
      focusHalo={focusHalo}
      onSubmit={(message) => {
        sent(message);
        setFiles([]);
        setRunning(true);
      }}
      onStop={() => {
        stopped();
        setRunning(false);
      }}
      onFilesAdded={(chosen) => {
        added(chosen.map((file) => file.name));
        const joined = chosen.map((file) => ({
          id: `added-${++count.current}`,
          name: file.name,
          size: file.size,
          type: file.type,
          status: "uploading" as const,
        }));
        setFiles((all) => [...all, ...joined]);
        // A stand-in for the upload: the files arrive a moment later.
        window.setTimeout(
          () =>
            setFiles((all) =>
              all.map((file) =>
                joined.some(({ id }) => id === file.id) ? { ...file, status: "done" } : file,
              ),
            ),
          900,
        );
      }}
    >
      <PromptInputAttachments>
        {files.map((file) => (
          <Attachment
            key={file.id}
            {...file}
            onRemove={() => setFiles((all) => all.filter(({ id }) => id !== file.id))}
          />
        ))}
      </PromptInputAttachments>
      <PromptInputTextarea placeholder={PLACEHOLDER} />
      <PromptInputActions>
        <PromptInputAttach />
        <PromptInputSubmit />
      </PromptInputActions>
    </PromptInput>
  );
}

const TEXT =
  "Fasse das Angebot für die Bäckerei Kornprobst zusammen. Was kostet es, und bis wann gilt es?";

const WITH_FILES: PromptFile[] = [
  { ...FILES[0]!, status: "done" },
  { ...FILES[1]!, status: "done" },
  { ...FILES[2]!, status: "uploading" },
];

/**
 * An empty prompt: the example in italics, the paper clip, and the send key lying flat until
 * there is something to send.
 */
export const Default: Story = {
  render: () => <Prompt />,
};

/** With text the send key stands up. */
export const WithText: Story = {
  render: () => <Prompt text={TEXT} />,
};

/** Attached files stand above the text as chips; one is still on its way. */
export const Attachments: Story = {
  parameters: { visual: { viewport: { width: 720, height: 260 } } },
  render: () => <Prompt text={TEXT} files={WITH_FILES} />,
};

/**
 * Sent: the text leaves the field, and the send key turns into stop in the same place and size,
 * the arrow shrinking away and the square seating. The field stays open for the next prompt.
 */
export const Running: Story = {
  parameters: {
    visual: {
      motion: [{ name: "send", click: '[data-slot="prompt-input-submit"]', frames: 8 }],
    },
  },
  render: () => <Prompt text={TEXT} />,
};

/** Stopped: the square shrinks away and the arrow seats back. */
export const Stopping: Story = {
  parameters: {
    visual: {
      motion: [{ name: "stop", click: '[data-slot="prompt-input-submit"]', frames: 8 }],
    },
  },
  render: () => <Prompt running />,
};

/**
 * The field grows with its text and pushes what stands below; the line being typed is readable
 * from its first frame, only the top edge eases.
 */
export const Growing: Story = {
  parameters: {
    visual: {
      viewport: { width: 520, height: 260 },
      motion: [
        {
          name: "grow",
          click: '[data-slot="prompt-input-textarea"]',
          // Enough to need a third line.
          type: " und bis wann gilt das Angebot für alle drei Filialen?",
          frames: 8,
        },
      ],
    },
  },
  render: () => (
    <div className="w-[26rem]">
      <Prompt text="Fasse das Angebot für die Bäckerei Kornprobst zusammen. Was kostet es," />
    </div>
  ),
};

/**
 * As a test, in a small phone's window (320px), without the fixed width `Growing` is drawn at:
 * what is typed breaks into more lines and the field grows taller, never wider than the window,
 * and the send key stays inside it.
 */
export const GrowingNarrow: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  render: () => (
    <Prompt text="Fasse das Angebot für die Bäckerei Kornprobst zusammen. Was kostet es," />
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const form = canvasElement.querySelector<HTMLElement>('[data-slot="prompt-input"]');
    const send = canvasElement.querySelector<HTMLElement>('[data-slot="prompt-input-submit"]');
    if (!form || !send) throw new Error("The prompt is not drawn");
    const before = form.getBoundingClientRect().height;
    await userEvent.click(canvas.getByRole("textbox", { name: "Nachricht an die KI" }));
    await userEvent.keyboard(" und bis wann gilt das Angebot für alle drei Filialen?");
    await waitFor(async () => {
      const box = form.getBoundingClientRect();
      await expect(box.height).toBeGreaterThan(before);
      await expect(box.left).toBeGreaterThanOrEqual(0);
      await expect(box.right).toBeLessThanOrEqual(window.innerWidth + 0.5);
      await expect(send.getBoundingClientRect().right).toBeLessThanOrEqual(box.right);
    });
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

/** With many an „a“, which at 15px is wider in italics than upright. */
const LONG_PLACEHOLDER = "Was braucht das Haus noch? Lege auch passende Fotos an";

const WithPlaceholder = () => (
  <PromptInput>
    <PromptInputTextarea label="Beschreibung" placeholder={LONG_PLACEHOLDER} />
    <PromptInputActions>
      <PromptInputSubmit />
    </PromptInputActions>
  </PromptInput>
);

/** A placeholder that needs a second line has it: the field is as tall as the words in italics. */
export const PlaceholderOnTwoLines: Story = {
  parameters: { visual: { viewport: { width: 420, height: 400 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      {[384, 374, 364].map((width) => (
        <div key={width} style={{ width }}>
          <WithPlaceholder />
        </div>
      ))}
    </div>
  ),
};

/**
 * As a test, pixel by pixel past the width at which it breaks, in the type of a mouse and in the
 * larger one of a finger: the field is as high as its placeholder, neither cut nor a line too high.
 * Italics run wider than upright words or narrower, by their letters and by whether a screen sets
 * those on whole pixels. What is typed is measured upright again.
 */
export const PlaceholderBreaks: Story = {
  render: () => (
    <div data-walk>
      <WithPlaceholder />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const holder = canvasElement.querySelector<HTMLElement>("[data-walk]")!;
    const area = canvas.getByRole<HTMLTextAreaElement>("textbox");
    const copy = canvasElement.querySelector<HTMLElement>('[data-slot="prompt-input-measure"]')!;
    const { fontFamily } = getComputedStyle(area);
    for (const style of ["", "italic "])
      await document.fonts.load(`${style}1rem ${fontFamily}`, LONG_PLACEHOLDER);
    await document.fonts.ready;
    const measured = () => copy.getBoundingClientRect().height;
    for (const fontSize of ["", "1rem"]) {
      // One line high, the field says how high the browser's own drawing of the words is.
      Object.assign(area.style, { fontSize, height: "40px" });
      copy.style.fontSize = fontSize;
      const heights = new Set<number>();
      let apart = 0;
      for (let width = 480; width >= 320; width--) {
        holder.style.width = `${width}px`;
        await expect(measured(), `${fontSize} at ${width}px`).toBe(area.scrollHeight);
        heights.add(area.scrollHeight);
        copy.style.fontStyle = "normal";
        if (measured() !== area.scrollHeight) apart++;
        copy.style.fontStyle = "";
      }
      await expect([...heights]).toEqual([40, 64]);
      // Else this proves nothing.
      await expect(apart, fontSize).toBeGreaterThan(0);
    }
    await userEvent.type(area, "Werkbank");
    await expect(getComputedStyle(copy).fontStyle).toBe("normal");
  },
};

/** A file hangs over the field: it wears the halo, the sign that it takes what is let go. */
function HangingOverField() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const form = box.current?.querySelector("form");
    const transfer = new DataTransfer();
    transfer.items.add(new File(["%PDF"], "Angebot-Kornprobst.pdf", { type: "application/pdf" }));
    form?.dispatchEvent(new DragEvent("dragenter", { bubbles: true, dataTransfer: transfer }));
  }, []);
  return (
    <div ref={box}>
      <Prompt />
    </div>
  );
}

export const HangingOver: Story = {
  render: () => <HangingOverField />,
};

const DRAFTS = [
  ["Angebot Küche Huber", "Entwurf, 12 Positionen"],
  ["Mahnung Elektro Wagner", "Zweite Mahnung, freundlich"],
  ["Flyer Herbstaktion", "Text für die Rückseite"],
  ["Antwort an Frau Kornprobst", "Terminverschiebung"],
  ["Stellenanzeige Geselle", "Kurzfassung für die Zeitung"],
  ["Rechnung RE-2026-118", "Begleittext"],
  ["Angebot Ladenbau Seidl", "Entwurf, 7 Positionen"],
  ["Einladung Werkstattfest", "Für Kunden und Nachbarn"],
  ["Auftragsbestätigung Lechner", "Mit Lieferterminen"],
] as const;

/**
 * A page of drafts with the composer docked at its foot: `surface="dock"` on the prompt, and
 * the page's own box that sticks it there. The page scrolls on under it and fades into it.
 */
function Docked({
  hanging = false,
  told = false,
  ...prompt
}: Parameters<typeof Prompt>[0] & { hanging?: boolean; told?: boolean }) {
  const dock = useRef<HTMLDivElement>(null);
  // A toast stands above the composer, never on its send key.
  useToasterLift(dock);
  useEffect(() => {
    if (hanging) {
      const transfer = new DataTransfer();
      transfer.items.add(new File(["%PDF"], "Angebot-Kornprobst.pdf", { type: "application/pdf" }));
      dock.current
        ?.querySelector("form")
        ?.dispatchEvent(new DragEvent("dragenter", { bubbles: true, dataTransfer: transfer }));
    }
    if (!told) return;
    toast({
      id: "told",
      title: "Entwurf gelöscht.",
      description: "Mahnung Elektro Wagner",
      timeout: 0,
      action: { label: "Rückgängig", onClick: () => undefined },
    });
    return () => toast.dismiss();
  }, [hanging, told]);
  return (
    <div className="relative h-dvh overflow-y-auto">
      <ul className="mx-auto grid max-w-3xl grid-cols-2 gap-4 px-4 pt-6 sm:grid-cols-3">
        {DRAFTS.map(([title, detail]) => (
          <li key={title} className="flex">
            <Card className="min-h-28 flex-1">
              <CardContent className="flex flex-col gap-1">
                <Text className="font-medium text-fg">{title}</Text>
                <Text size="sm" tone="muted">
                  {detail}
                </Text>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      <div className="pointer-events-none sticky bottom-0 z-30 flex justify-center bg-linear-to-t from-ground via-ground/80 to-transparent px-3 pt-10 pb-4">
        <div ref={dock} className="pointer-events-auto w-full max-w-2xl">
          <Prompt surface="dock" {...prompt} />
        </div>
      </div>
      {told && <Toaster />}
    </div>
  );
}

const dockParameters = {
  layout: "fullscreen",
  visual: {
    viewport: { width: 860, height: 520 },
    clip: "viewport",
    target: '[data-slot="prompt-input-textarea"]',
  },
} as const;

/**
 * `surface="dock"`: the composer as one raised surface that floats at the foot of a page, cut
 * like an `ActionBar`. With the caret in it, the surface stays as it is: the caret says it.
 */
export const Dock: Story = {
  parameters: dockParameters,
  render: () => <Docked />,
};

/**
 * `focusHalo`: with the caret in it, the dock takes the accent's edge and a field's halo, as a
 * field does. The capture of states shows it under keyboard focus.
 */
export const DockFocusHalo: Story = {
  parameters: dockParameters,
  render: () => <Docked focusHalo />,
};

/** The dock with text and a file: the keys inside stay 4px from its edge, corners concentric. */
export const DockFilled: Story = {
  parameters: dockParameters,
  render: () => <Docked text={TEXT} files={WITH_FILES} />,
};

/** A file hangs over the dock: it wears the halo, as the field does. */
export const DockHangingOver: Story = {
  parameters: dockParameters,
  render: () => <Docked hanging />,
};

/** Nothing can be written now: the dock keeps its float, since the page still runs under it. */
export const DockDisabled: Story = {
  parameters: dockParameters,
  render: () => <Docked disabled />,
};

/** A toast shows over the docked composer: it stands above it, clear of the send key. */
export const DockWithToast: Story = {
  parameters: dockParameters,
  render: () => <Docked told />,
};

/** The dock on a phone: 12px off the edges, above the home indicator. */
export const DockPhone: Story = {
  parameters: {
    ...dockParameters,
    visual: { ...dockParameters.visual, viewport: { width: 390, height: 640 } },
  },
  render: () => <Docked text={TEXT} told />,
};

/** Nothing can be written now. */
export const Disabled: Story = {
  render: () => <Prompt disabled />,
};

/** On a phone: Enter breaks the line, the key sends. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 280 } } },
  render: () => <Prompt text={TEXT} files={WITH_FILES} />,
};

/**
 * From the keyboard: Shift+Enter breaks the line, Enter sends; a word being composed is not
 * sent, nor is anything while an answer runs; the stop key stops it; files come by the paper
 * clip and by paste, and Backspace in the empty field takes the last away.
 */
export const Keyboard: Story = {
  render: () => <Prompt />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    sent.mockClear();
    stopped.mockClear();
    added.mockClear();
    const field = canvas.getByRole("textbox", { name: "Nachricht an die KI" });

    await step("Shift+Enter breaks the line, Enter sends", async () => {
      await userEvent.click(field);
      await userEvent.keyboard("Was kostet es?{Shift>}{Enter}{/Shift}Bis wann?");
      await expect(field).toHaveValue("Was kostet es?\nBis wann?");
      await userEvent.keyboard("{Enter}");
      await expect(sent).toHaveBeenCalledWith("Was kostet es?\nBis wann?");
      await expect(field).toHaveValue("");
      await expect(field).toHaveFocus();
    });

    await step("while the answer runs, Enter waits and the key stops it", async () => {
      await userEvent.keyboard("Und netto?{Enter}");
      await expect(sent).toHaveBeenCalledOnce();
      await expect(field).toHaveValue("Und netto?");
      await userEvent.click(canvas.getByRole("button", { name: "Anhalten" }));
      await expect(stopped).toHaveBeenCalledOnce();
      await expect(canvas.getByRole("button", { name: "Senden" })).toBeInTheDocument();
    });

    await step("a word being composed is not sent", async () => {
      field.focus();
      field.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true }),
      );
      await expect(sent).toHaveBeenCalledOnce();
      await userEvent.clear(field);
    });

    await step("files come by the paper clip and by paste", async () => {
      const input = canvasElement.querySelector<HTMLInputElement>('input[type="file"]')!;
      await userEvent.upload(
        input,
        new File(["%PDF"], "Angebot-Kornprobst.pdf", { type: "application/pdf" }),
      );
      await expect(added).toHaveBeenLastCalledWith(["Angebot-Kornprobst.pdf"]);
      const data = new DataTransfer();
      data.items.add(new File(["png"], "Entwurf-Startseite.png", { type: "image/png" }));
      const paste = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
      // Firefox drops `clipboardData` from the constructor's options.
      Object.defineProperty(paste, "clipboardData", { value: data });
      field.dispatchEvent(paste);
      await expect(added).toHaveBeenLastCalledWith(["Entwurf-Startseite.png"]);
      await waitFor(() => expect(canvas.getAllByRole("listitem")).toHaveLength(2));
    });

    await step("Backspace in the empty field takes the last file away", async () => {
      field.focus();
      await userEvent.keyboard("{Backspace}");
      await waitFor(() =>
        expect(
          canvas.queryByRole("button", { name: /Entwurf-Startseite\.png.*entfernen/ }),
        ).toBeNull(),
      );
      await expect(
        canvas.getByRole("button", { name: /Angebot-Kornprobst\.pdf.*entfernen/ }),
      ).toBeInTheDocument();
    });
  },
};

const changed = fn();
const dropped = fn();

/** A prompt whose caller listens as well: a ref and handlers of its own on the parts. */
function Wired() {
  const [running, setRunning] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  return (
    <PromptInput
      running={running}
      onSubmit={(message) => {
        sent(message);
        setRunning(true);
      }}
      onStop={() => {
        stopped();
        setRunning(false);
      }}
      onFilesAdded={(files) => {
        added(files.map((file) => file.name));
      }}
      onDrop={dropped}
    >
      <PromptInputTextarea ref={area} onChange={changed} placeholder={PLACEHOLDER} />
      <PromptInputActions>
        <PromptInputAttach id="anhang" />
        <PromptInputSubmit />
      </PromptInputActions>
    </PromptInput>
  );
}

/**
 * What the caller puts on a part is added to what the part does itself, never in its place:
 * the field still takes what is typed and still fades where it scrolls, a drop is still taken,
 * the paper clip carries the caller's attributes. And stop only stops: it does not also send
 * what was typed while the answer ran.
 */
export const CallerHandlers: Story = {
  render: () => <Wired />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    for (const heard of [sent, stopped, added, changed, dropped]) heard.mockClear();
    const field = canvas.getByRole("textbox", { name: "Nachricht an die KI" });

    await step("the field takes what is typed, and the caller hears of it", async () => {
      await userEvent.click(field);
      await userEvent.keyboard("Was kostet es?");
      await expect(field).toHaveValue("Was kostet es?");
      await expect(changed).toHaveBeenCalled();
    });

    await step("with the caller's ref on it, the field still fades where it scrolls", async () => {
      await userEvent.keyboard(`{Shift>}${"{Enter}".repeat(12)}{/Shift}`);
      field.scrollTo({ top: field.scrollHeight });
      await waitFor(() => expect(field.dataset.overflow).toContain("start"));
      await userEvent.clear(field);
    });

    await step("a drop is taken, and the caller hears of it", async () => {
      const data = new DataTransfer();
      data.items.add(new File(["%PDF"], "Angebot-Kornprobst.pdf", { type: "application/pdf" }));
      const drop = new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: data });
      canvasElement.querySelector("form")!.dispatchEvent(drop);
      await expect(dropped).toHaveBeenCalledOnce();
      await expect(added).toHaveBeenLastCalledWith(["Angebot-Kornprobst.pdf"]);
      // Taken: the browser does not open the file instead.
      await expect(drop.defaultPrevented).toBe(true);
    });

    await step("the paper clip carries the caller's attributes", async () => {
      await expect(canvas.getByRole("button", { name: "Datei anhängen" })).toHaveAttribute(
        "id",
        "anhang",
      );
    });

    await step("stop only stops: what was typed meanwhile is not sent", async () => {
      await userEvent.click(field);
      await userEvent.keyboard("Fasse das Angebot zusammen{Enter}");
      await expect(sent).toHaveBeenCalledOnce();
      await userEvent.keyboard("Und netto?");
      // `onStop` ends `running` at once, so the key is a submit key again by the time a
      // browser acts on a real click: only a click whose default is prevented cannot send.
      let prevented: boolean | undefined;
      canvasElement.ownerDocument.addEventListener(
        "click",
        (event) => {
          prevented = event.defaultPrevented;
        },
        { once: true },
      );
      await userEvent.click(canvas.getByRole("button", { name: "Anhalten" }));
      await expect(stopped).toHaveBeenCalledOnce();
      await expect(prevented).toBe(true);
      await expect(sent).toHaveBeenCalledOnce();
      await expect(field).toHaveValue("Und netto?");
    });
  },
};

/** A prompt held by its page (`value`), whose sending can be made to fail. */
function Unsent() {
  const [text, setText] = useState("");
  const fail = useRef(() => {});
  return (
    <div className="flex flex-col items-start gap-3">
      <PromptInput
        value={text}
        onValueChange={setText}
        onSubmit={(message) => {
          sent(message);
          return new Promise<void>((_, reject) => {
            fail.current = () => reject(new Error("Keine Verbindung"));
          });
        }}
      >
        <PromptInputTextarea placeholder={PLACEHOLDER} />
        <PromptInputActions>
          <PromptInputSubmit />
        </PromptInputActions>
      </PromptInput>
      {/* What a page does without a key being typed: a suggestion that fills the field. */}
      <button type="button" onClick={() => setText("Und was kostet die Pflege?")}>
        Vorschlag übernehmen
      </button>
      <button type="button" onClick={() => fail.current()}>
        Senden scheitert
      </button>
    </div>
  );
}

/**
 * A prompt that could not be sent comes back into the field, unless something else stands
 * there by then, typed or put there by the page: that is kept.
 */
export const NotSent: Story = {
  render: () => <Unsent />,
  play: async ({ canvas, userEvent, step }) => {
    sent.mockClear();
    const field = canvas.getByRole("textbox", { name: "Nachricht an die KI" });
    const fail = canvas.getByRole("button", { name: "Senden scheitert" });

    await step("what was sent comes back when sending fails", async () => {
      await userEvent.click(field);
      await userEvent.keyboard("Was kostet es?{Enter}");
      await expect(sent).toHaveBeenCalledWith("Was kostet es?");
      await expect(field).toHaveValue("");
      await userEvent.click(fail);
      await waitFor(() => expect(field).toHaveValue("Was kostet es?"));
    });

    await step("what the page has put into the field by then is kept", async () => {
      await userEvent.click(field);
      await userEvent.keyboard("{Enter}");
      await expect(field).toHaveValue("");
      await userEvent.click(canvas.getByRole("button", { name: "Vorschlag übernehmen" }));
      await expect(field).toHaveValue("Und was kostet die Pflege?");
      await userEvent.click(fail);
      // The rejection has had its turn, and a render after it.
      await new Promise((resolve) => setTimeout(resolve, 100));
      await expect(field).toHaveValue("Und was kostet die Pflege?");
    });
  },
};
