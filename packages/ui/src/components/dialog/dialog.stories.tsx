import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { Field, FieldDescription, FieldLabel } from "@/components/field/field";
import { Input } from "@/components/input/input";
import { Textarea } from "@/components/textarea/textarea";

import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  type DialogContentProps,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

const meta = {
  title: "Components/Dialog",
  component: Dialog,
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 720, height: 560 }, clip: "viewport" },
  },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

function SendDialog(props: { defaultOpen?: boolean }) {
  return (
    <div className="flex min-h-[560px] items-center justify-center">
      <Dialog {...props}>
        <DialogTrigger render={<Button variant="primary" />}>Angebot senden</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Angebot senden.</DialogTitle>
            <DialogDescription>
              Die Schreinerei Mustermann erhält das Angebot als PDF und einen Link zum Annehmen.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            <Field>
              <FieldLabel>E-Mail-Adresse</FieldLabel>
              <Input type="email" defaultValue="max@schreinerei-mustermann.de" />
            </Field>
            <Field>
              <FieldLabel>Nachricht</FieldLabel>
              <Textarea defaultValue="Guten Tag Herr Mustermann, anbei unser Angebot für Ihre neue Website." />
              <FieldDescription>Steht über dem Angebot in der E-Mail.</FieldDescription>
            </Field>
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="quiet" />}>Abbrechen</DialogClose>
            <DialogClose render={<Button variant="primary" />}>Jetzt senden</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** The sheet rises into place over a dimmed page; it leaves by fading. */
export const Default: Story = {
  parameters: {
    visual: { motion: [{ name: "open", click: '[data-slot="dialog-trigger"]', frames: 8 }] },
  },
  render: () => <SendDialog />,
};

export const Open: Story = { render: () => <SendDialog defaultOpen /> };

/** A form taller than the window: the fields scroll between the title and the keys. */
function TermsDialog() {
  return (
    <div className="flex min-h-[420px] items-center justify-center">
      <Dialog defaultOpen modal={false}>
        <DialogTrigger render={<Button />}>Kunde anlegen</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Kunde anlegen.</DialogTitle>
            <DialogDescription>Steht danach in jedem Angebot zur Auswahl.</DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            {["Betrieb", "Ansprechperson", "E-Mail-Adresse", "Telefon", "Straße", "Ort"].map(
              (label) => (
                <Field key={label}>
                  <FieldLabel>{label}</FieldLabel>
                  <Input />
                </Field>
              ),
            )}
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="quiet" />}>Abbrechen</DialogClose>
            <DialogClose render={<Button variant="primary" />}>Anlegen</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * In a low window the body scrolls and fades at the edge where more fields wait, instead of
 * cutting one in half above the keys.
 */
export const Scrolling: Story = {
  parameters: { visual: { viewport: { width: 720, height: 420 }, clip: "viewport" } },
  render: () => <TermsDialog />,
};

/** A form that brings its own keys: they are the last row of the body, not a foot of the dialog. */
function FormDialog({ fields, ...props }: { fields: readonly string[] } & DialogContentProps) {
  return (
    <Dialog defaultOpen modal={false}>
      <DialogContent {...props}>
        <DialogHeader>
          <DialogTitle>Betrieb bearbeiten.</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form className="flex flex-col gap-4" onSubmit={(event) => event.preventDefault()}>
            {fields.map((label) => (
              <Field key={label}>
                <FieldLabel>{label}</FieldLabel>
                <Input />
              </Field>
            ))}
            <div className="flex justify-end gap-2">
              <DialogClose render={<Button variant="quiet" />}>Abbrechen</DialogClose>
              <Button type="submit" variant="primary">
                Speichern
              </Button>
            </div>
          </form>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

const shortForm = ["Betrieb", "Ort"];
const longForm = Array.from({ length: 24 }, (_, index) => `Ansprechperson ${index + 1}`);

/** A form that fits, its keys in the body: they stand whole, on a touch screen as well. */
export const FormInBody: Story = {
  parameters: { visual: { viewport: { width: 390, height: 480 }, clip: "viewport" } },
  render: () => <FormDialog fields={shortForm} />,
};

/**
 * On a touch screen (forced here with `data-pointer="coarse"`), as a test: the 44px target of the
 * last key reaches past the body, and a form that fits still fades nothing.
 */
export const TouchFormFits: Story = {
  render: () => <FormDialog fields={shortForm} data-pointer="coarse" />,
  play: async () => {
    const save = await screen.findByRole("button", { name: "Speichern" });
    const body = save.closest<HTMLElement>('[data-slot="dialog-body"]')!;
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    await waitFor(() => expect(body).toHaveAttribute("data-scroll-live"));
    await expect(body).not.toHaveAttribute("data-overflow");
    await expect(getComputedStyle(body).maskImage).toBe("none");
  },
};

/** The same with a form longer than the window, as a test: the edge with more behind it fades. */
export const TouchFormScrolls: Story = {
  render: () => <FormDialog fields={longForm} data-pointer="coarse" />,
  play: async () => {
    const save = await screen.findByRole("button", { name: "Speichern" });
    const body = save.closest<HTMLElement>('[data-slot="dialog-body"]')!;
    await waitFor(() => expect(body).toHaveAttribute("data-overflow", "end"));
    await expect(getComputedStyle(body).maskImage).toContain("linear-gradient");
    body.scrollTop = body.scrollHeight;
    await waitFor(() => expect(body).toHaveAttribute("data-overflow", "start"));
  },
};

/** A body of a set height, filled by a form whose list of contacts loads later. */
function ContactsDialog() {
  const [contacts, setContacts] = useState<readonly string[]>([]);
  return (
    <Dialog defaultOpen modal={false}>
      <DialogContent data-pointer="coarse">
        <DialogHeader>
          <DialogTitle>Ansprechperson wählen.</DialogTitle>
        </DialogHeader>
        <DialogBody className="h-72">
          <form className="flex h-full flex-col" onSubmit={(event) => event.preventDefault()}>
            <ul className="grow">
              {contacts.map((contact) => (
                <li key={contact} className="py-2">
                  {contact}
                </li>
              ))}
            </ul>
            <Button size="sm" className="shrink-0 self-end" onClick={() => setContacts(longForm)}>
              Alle laden
            </Button>
          </form>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

/**
 * On a touch screen, as a test: the list grows inside a form that keeps its height, which the
 * body is not told of. It can be scrolled to all the same, and the first scroll brings the fade.
 */
export const TouchListLoads: Story = {
  render: () => <ContactsDialog />,
  play: async ({ userEvent }) => {
    const load = await screen.findByRole("button", { name: "Alle laden" });
    const body = load.closest<HTMLElement>('[data-slot="dialog-body"]')!;
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight + 1);
    await expect(body).not.toHaveAttribute("data-overflow");
    await userEvent.click(load);
    await waitFor(() => expect(body.scrollHeight).toBeGreaterThan(body.clientHeight + 200));
    body.scrollTop = 40;
    await waitFor(() => expect(body).toHaveAttribute("data-overflow", "start end"));
    body.scrollTop = body.scrollHeight;
    await waitFor(() => expect(body).toHaveAttribute("data-overflow", "start"));
  },
};

/**
 * The keyboard path, as a test: opening moves the focus to the first field, Tab stays inside the
 * dialog in both directions, and Escape closes it and returns the focus to the trigger.
 */
export const Keyboard: Story = {
  render: () => <SendDialog />,
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: "Angebot senden" });

    await step("Enter opens the dialog with the focus in its first field", async () => {
      await userEvent.tab();
      await expect(trigger).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      const dialog = await screen.findByRole("dialog", { name: "Angebot senden." });
      await waitFor(() =>
        expect(within(dialog).getByRole("textbox", { name: "E-Mail-Adresse" })).toHaveFocus(),
      );
    });

    await step("Tab and Shift+Tab never leave the dialog", async () => {
      const dialog = screen.getByRole("dialog");
      // At either end a focus guard catches the focus and hands it back in, a moment later.
      const staysInside = () =>
        waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
      // More presses than the dialog has stops: the focus has to wrap around inside it.
      for (let press = 0; press < 7; press++) {
        await userEvent.tab();
        await staysInside();
      }
      for (let press = 0; press < 7; press++) {
        await userEvent.tab({ shift: true });
        await staysInside();
      }
    });

    await step("Escape closes the dialog and returns the focus", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(trigger).toHaveFocus();
    });
  },
};

/** A dialog that asks before it lets a written message go: the question stands on the dialog. */
function DiscardDialog(props: { nestedOpen?: boolean }) {
  return (
    <div className="flex min-h-[560px] items-center justify-center">
      <Dialog defaultOpen>
        <DialogTrigger render={<Button variant="primary" />}>Angebot senden</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Angebot senden.</DialogTitle>
            <DialogDescription>
              Die Schreinerei Mustermann erhält das Angebot als PDF und einen Link zum Annehmen.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Field>
              <FieldLabel>Nachricht</FieldLabel>
              <Textarea defaultValue="Guten Tag Herr Mustermann, anbei unser Angebot für Ihre neue Website." />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Dialog defaultOpen={props.nestedOpen}>
              <DialogTrigger render={<Button variant="quiet" />}>Abbrechen</DialogTrigger>
              <DialogContent hideClose className="max-w-sm">
                <DialogHeader>
                  <DialogTitle>Nachricht verwerfen?</DialogTitle>
                  <DialogDescription>
                    Was Sie an Herrn Mustermann geschrieben haben, geht verloren.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose render={<Button variant="quiet" />}>Weiter schreiben</DialogClose>
                  <DialogClose render={<Button variant="primary" />}>Verwerfen</DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <DialogClose render={<Button variant="primary" />}>Jetzt senden</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * A dialog opened on a dialog: the one below steps back a little, up and smaller. Under reduced
 * motion it stays in place and darkens.
 */
export const Nested: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "open-nested", click: '[data-slot="dialog-content"] [data-slot="dialog-trigger"]' },
      ],
    },
  },
  render: () => <DiscardDialog />,
};

/** The question open on the dialog, as it stands. */
export const NestedOpen: Story = {
  name: "Nested open",
  render: () => <DiscardDialog nestedOpen />,
};
