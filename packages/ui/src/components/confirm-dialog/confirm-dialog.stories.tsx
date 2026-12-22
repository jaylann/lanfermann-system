import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { expect, fireEvent, screen, waitFor, within } from "storybook/test";

import { Alert, AlertDescription, AlertTitle } from "@/components/alert/alert";
import { Button } from "@/components/button/button";
import { Text } from "@/components/text/text";

import { ConfirmDialog } from "./confirm-dialog";

const meta = {
  title: "Components/ConfirmDialog",
  component: ConfirmDialog,
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 640, height: 480 }, clip: "viewport" },
  },
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
// The dialog is driven by the page each story keeps: no shared `args`.
type Story = StoryObj;

const words = {
  title: "Datei endgültig löschen?",
  action: "Endgültig löschen",
  gone: "Die Datei ist gelöscht.",
  kept: "Nichts geändert.",
} as const;

/** How the page's store answers a write. */
type Write = () => Promise<void>;

/** The store in the stories one clicks through: a moment, then done. */
const slowWrite: Write = () => new Promise((resolve) => setTimeout(resolve, 1200));

/** A store that answers each write only when told to, so the `Keyboard` test decides when. */
function heldStore() {
  let answer: ((done: boolean) => void) | undefined;
  return {
    write: () =>
      new Promise<void>((resolve, reject) => {
        answer = (done) => {
          if (done) resolve();
          else reject(new Error("Der Speicher hat nicht geantwortet."));
        };
      }),
    answer: (done: boolean) => answer?.(done),
  };
}

const held = heldStore();

/**
 * A trash that asks before a file goes for good, keeps the question open while the store
 * deletes it, says in the question why it could not, and says on the page what happened.
 */
function PurgeFile({
  defaultOpen = false,
  pending: startPending = false,
  failed: startFailed = false,
  write = slowWrite,
}: {
  defaultOpen?: boolean;
  pending?: boolean;
  failed?: boolean;
  write?: Write;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [pending, setPending] = useState(startPending);
  const [failed, setFailed] = useState(startFailed);
  const [heard, setHeard] = useState("");
  return (
    <div className="flex min-h-[480px] flex-col items-center justify-center gap-3">
      <Button variant="danger" onClick={() => setOpen(true)}>
        {words.action}
      </Button>
      <Text size="sm" tone="muted" role="status">
        {heard}
      </Text>
      <ConfirmDialog
        open={open}
        title={words.title}
        description="„Angebot Kranz 2026.pdf“ liegt seit zwölf Tagen im Papierkorb. Endgültig gelöscht, lässt sich die Datei nicht wiederherstellen."
        action={words.action}
        pending={pending}
        onAction={() => {
          setPending(true);
          setFailed(false);
          void write()
            .then(
              () => {
                setOpen(false);
                setHeard(words.gone);
              },
              // The failure stands in the dialog, which stays open for another try.
              () => setFailed(true),
            )
            .finally(() => setPending(false));
        }}
        onCancel={() => {
          setOpen(false);
          setHeard(words.kept);
        }}
      >
        {failed ? (
          <Alert tone="danger" role="alert">
            <AlertTitle>Die Datei wurde nicht gelöscht.</AlertTitle>
            <AlertDescription>
              Der Speicher hat nicht geantwortet. Versuche es gleich noch einmal.
            </AlertDescription>
          </Alert>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

/** The question, the way back and the action side by side, the action last as a danger key. */
export const Open: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "close", click: '[data-slot="alert-dialog-close"]', frames: 6 },
        // The action key turns to its spinner; the store answers 1.2s later and the dialog closes.
        {
          name: "pending",
          click: '[data-slot="alert-dialog-footer"] > [data-slot="button"]:last-child',
          frames: 8,
        },
      ],
    },
  },
  render: () => <PurgeFile defaultOpen />,
};

/**
 * The action under way: its key shows the spinner at its width, the way back is off, and
 * neither moves.
 */
export const Pending: Story = { render: () => <PurgeFile defaultOpen pending /> };

/** The action failed: why stands between the text and the keys, and it can be tried again. */
export const WithError: Story = { render: () => <PurgeFile defaultOpen failed /> };

/**
 * The keyboard path, as a test: it opens on the way back, Escape is the cancel, Enter on the
 * action takes it, and while the action runs neither Escape nor the way back closes it. A
 * failure stands in the dialog; tried again and done, the dialog closes. Either way the focus
 * goes back to the key that opened it.
 */
export const Keyboard: Story = {
  render: () => <PurgeFile write={held.write} />,
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: words.action });
    const dialog = () => screen.getByRole("alertdialog");
    const key = (name: string) => within(dialog()).getByRole("button", { name });
    const open = async () => {
      await userEvent.click(trigger);
      await screen.findByRole("alertdialog", { name: words.title });
      // Past its first frame, which is drawn see-through before it fades in.
      await waitFor(() => expect(dialog()).not.toHaveAttribute("data-starting-style"));
    };
    /** Open, and not on its way out. */
    const staysOpen = async () => {
      await expect(dialog()).toHaveAttribute("data-open");
      await expect(dialog()).not.toHaveAttribute("data-ending-style");
    };

    await step("It opens with the focus on the way back", async () => {
      await open();
      await waitFor(() => expect(key("Abbrechen")).toHaveFocus());
    });

    await step("A click beside it leaves it open", async () => {
      await userEvent.click(document.body);
      await staysOpen();
    });

    await step("Escape is the cancel, and the focus goes back to the trigger", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      await expect(canvas.getByRole("status")).toHaveTextContent(words.kept);
      await waitFor(() => expect(trigger).toHaveFocus());
    });

    await step("Enter on the action takes it, and its key shows the wait", async () => {
      await open();
      await userEvent.tab();
      await waitFor(() => expect(key(words.action)).toHaveFocus());
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(key(words.action)).toHaveAttribute("aria-busy", "true"));
      await expect(key("Abbrechen")).toHaveAttribute("aria-disabled", "true");
    });

    await step("While it runs, Escape and the way back are refused", async () => {
      await userEvent.keyboard("{Escape}");
      await fireEvent.click(key("Abbrechen"));
      await staysOpen();
      await expect(key(words.action)).toHaveFocus();
      await expect(key(words.action)).toHaveAttribute("aria-busy", "true");
    });

    await step("A failure stands in the dialog, which stays open", async () => {
      held.answer(false);
      await expect(await within(dialog()).findByRole("alert")).toHaveTextContent(
        "Die Datei wurde nicht gelöscht.",
      );
      await waitFor(() => expect(key(words.action)).not.toHaveAttribute("aria-busy"));
      await expect(key("Abbrechen")).toHaveAttribute("aria-disabled", "false");
      await expect(key(words.action)).toHaveFocus();
    });

    await step("Enter tries again; done, the dialog closes and the focus is back", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(key(words.action)).toHaveAttribute("aria-busy", "true"));
      await expect(within(dialog()).queryByRole("alert")).not.toBeInTheDocument();
      held.answer(true);
      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      await expect(canvas.getByRole("status")).toHaveTextContent(words.gone);
      await waitFor(() => expect(trigger).toHaveFocus());
    });
  },
};

/**
 * A trash with a key in every row: the row goes with the deletion, and its key with it, so the
 * list says where the focus goes. To the row that took its place, or to the list once it is
 * empty; and back to the key itself where nothing was deleted.
 */
function Trash() {
  const [files, setFiles] = useState(["Angebot Kranz.pdf", "Logo alt.svg", "Notizen.txt"]);
  const [asked, setAsked] = useState<string>();
  // Kept while the dialog fades, so its text does not change under the reader.
  const [last, setLast] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const place = useRef(0);
  return (
    <div className="mx-auto min-h-[480px] max-w-md p-8">
      <ul ref={list} tabIndex={-1} aria-label="Papierkorb" className="flex flex-col">
        {files.map((file, index) => (
          <li
            key={file}
            className="flex items-center justify-between gap-4 border-b border-hairline py-2 text-control text-fg"
          >
            {file}
            <Button
              size="sm"
              aria-label={`${file} löschen`}
              onClick={() => {
                place.current = index;
                setLast(file);
                setAsked(file);
              }}
            >
              Löschen
            </Button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={asked !== undefined}
        title={words.title}
        description={`„${last}“ lässt sich danach nicht wiederherstellen.`}
        action={words.action}
        onAction={() => {
          setFiles((all) => all.filter((file) => file !== asked));
          setAsked(undefined);
        }}
        onCancel={() => setAsked(undefined)}
        finalFocus={() => {
          if (files.includes(last)) return true;
          const keys = list.current?.querySelectorAll<HTMLElement>("button") ?? [];
          return keys[Math.min(place.current, keys.length - 1)] ?? list.current;
        }}
      />
    </div>
  );
}

/** Where the focus goes when the row that asked goes with the deletion, as a test. */
export const RowGoes: Story = {
  render: () => <Trash />,
  play: async ({ canvas, userEvent, step }) => {
    const key = (file: string) => canvas.getByRole("button", { name: `${file} löschen` });
    const answer = async (file: string, name: string) => {
      await userEvent.click(key(file));
      const dialog = await screen.findByRole("alertdialog", { name: words.title });
      await userEvent.click(within(dialog).getByRole("button", { name }));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    };

    await step("cancelled, the row is still there and has the focus again", async () => {
      await answer("Angebot Kranz.pdf", "Abbrechen");
      await waitFor(() => expect(key("Angebot Kranz.pdf")).toHaveFocus());
    });

    await step("deleted, the row that took its place has it", async () => {
      await answer("Angebot Kranz.pdf", words.action);
      await waitFor(() => expect(key("Logo alt.svg")).toHaveFocus());
    });

    await step("the last row gone, the row above has it, and then the empty list", async () => {
      await answer("Notizen.txt", words.action);
      await waitFor(() => expect(key("Logo alt.svg")).toHaveFocus());
      await answer("Logo alt.svg", words.action);
      await waitFor(() => expect(canvas.getByRole("list", { name: "Papierkorb" })).toHaveFocus());
    });
  },
};
