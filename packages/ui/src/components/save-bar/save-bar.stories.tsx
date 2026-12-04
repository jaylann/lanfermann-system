import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect, fn, waitFor } from "storybook/test";

import { Card, CardBar } from "@/components/card/card";
import { Form } from "@/components/form/form";
import { Heading } from "@/components/heading/heading";
import { Switch } from "@/components/switch/switch";
import { TextField } from "@/components/text-field/text-field";
import { cn } from "@/lib/cn";

import { SaveBar, type SaveBarProps } from "./save-bar";

const meta = {
  title: "Components/SaveBar",
  component: SaveBar,
  parameters: {
    visual: {
      viewport: { width: 600, height: 460 },
      target: '[data-slot="save-bar-save"]',
    },
  },
} satisfies Meta;

export default meta;
// The bar is driven by the form each story keeps: no shared `args`.
type Story = StoryObj;

type Profile = {
  name: string;
  email: string;
  phone: string;
  street: string;
  town: string;
  notify: boolean;
};

/** What the server has stored. */
const STORED: Profile = {
  name: "Bäckerei Kornprobst",
  email: "anfragen@kornprobst.de",
  phone: "089 4521 380",
  street: "Lindwurmstraße 12",
  town: "80337 München",
  notify: true,
};

const changed: Profile = { ...STORED, email: "bestellung@kornprobst.de" };

const FIELDS: readonly (keyof Profile)[] = ["name", "email", "phone", "street", "town", "notify"];

const same = (a: Profile, b: Profile) => FIELDS.every((key) => a[key] === b[key]);

type ProfileCardProps = {
  /** The form as it stands when the story opens. */
  start?: Profile;
  /** Saving has begun and does not end: the bar as it stands while the server is asked. */
  saving?: boolean;
  /** All the fields, more than the card has room for: they scroll under the bar. */
  long?: boolean;
  variant?: SaveBarProps["variant"];
  description?: ReactNode;
  /** Told what was saved, once the stand-in server has taken it. */
  onSaved?: (profile: Profile) => void;
  className?: string;
};

/**
 * The profile of a business on one card, changed in place. The page keeps what is stored and
 * what is typed; the bar shows while they differ, and Save submits the form.
 */
function ProfileCard({
  start = STORED,
  saving = false,
  long = false,
  variant,
  description,
  onSaved,
  className,
}: ProfileCardProps) {
  const [stored, setStored] = useState(STORED);
  const [draft, setDraft] = useState(start);
  const [pending, setPending] = useState(saving);
  const set = (key: keyof Profile) => (value: string | boolean) =>
    setDraft((now) => ({ ...now, [key]: value }));
  const save = () => {
    setPending(true);
    // Stands in for the server.
    setTimeout(() => {
      setStored(draft);
      setPending(false);
      onSaved?.(draft);
    }, 600);
  };

  return (
    <Card className={cn("w-[30rem] max-w-full", className)}>
      <CardBar>
        <Heading level={2} size="label">
          Profil des Betriebs
        </Heading>
      </CardBar>
      {/* The box that scrolls when the card is short; the bar stands at its foot. */}
      <div className={cn("overflow-y-auto rounded-b-xl", long && "max-h-80")}>
        {/* Not named: two forms of the same name in one story would be two landmarks alike. */}
        <Form onFormSubmit={save} className="px-5 pt-5 pb-1">
          <TextField
            name="name"
            label="Name des Betriebs"
            value={draft.name}
            onValueChange={set("name")}
          />
          <TextField
            name="email"
            type="email"
            label="E-Mail für Anfragen"
            value={draft.email}
            onValueChange={set("email")}
          />
          {long && (
            <>
              <TextField
                name="phone"
                type="tel"
                label="Telefon"
                value={draft.phone}
                onValueChange={set("phone")}
              />
              <TextField
                name="street"
                label="Straße und Hausnummer"
                value={draft.street}
                onValueChange={set("street")}
              />
              <TextField
                name="town"
                label="Postleitzahl und Ort"
                value={draft.town}
                onValueChange={set("town")}
              />
            </>
          )}
          <label className="flex items-center gap-2.5 text-control text-fg-body">
            <Switch checked={draft.notify} onCheckedChange={set("notify")} />
            Neue Anfragen per E-Mail melden
          </label>
          <SaveBar
            dirty={!same(draft, stored)}
            pending={pending}
            onDiscard={() => setDraft(stored)}
            variant={variant}
            description={description}
            className={variant === "band" ? "-mx-5 px-5" : undefined}
          />
        </Form>
      </div>
    </Card>
  );
}

/**
 * The address for requests was changed and not saved yet: the bar stands at the foot of the
 * card, cut like the `ActionBar`. Discard puts the old address back and the bar fades out.
 */
export const Dirty: Story = {
  parameters: {
    visual: {
      motion: [{ name: "leave", click: '[data-slot="save-bar-discard"]', frames: 6 }],
    },
  },
  render: () => <ProfileCard start={changed} />,
};

/** Nothing has changed: there is no bar. Turn the switch and it rises at the card's foot. */
export const Clean: Story = {
  parameters: {
    visual: {
      clip: "viewport",
      target: '[data-slot="switch"]',
      motion: [{ name: "rise", click: '[data-slot="switch"]', frames: 8 }],
    },
  },
  render: () => <ProfileCard />,
};

/** Saving: Save turns to a spinner and keeps its width, and Discard waits until it is over. */
export const Pending: Story = {
  render: () => <ProfileCard start={changed} saving />,
};

/** With a line for what saving does beyond saving. */
export const WithDescription: Story = {
  render: () => (
    <ProfileCard start={changed} description="Neue Anfragen gehen ab dann an die neue Adresse." />
  ),
};

/**
 * The two cuts side by side (pending Justin): `dock` (the default), the `ActionBar`'s floating
 * key as wide as the form, and `band`, a flat strip across the card's foot under a hairline.
 */
export const Variants: Story = {
  parameters: { visual: { viewport: { width: 1060, height: 460 } } },
  render: () => (
    <div className="grid gap-6 md:grid-cols-2">
      <ProfileCard start={changed} />
      <ProfileCard start={changed} variant="band" />
    </div>
  ),
};

/**
 * In a pane whose fields are longer than it is tall: the bar stays at the foot of the box that
 * scrolls, and the fields pass under it. Scrolled to the end, it stands under the last one.
 */
export const InAPane: Story = {
  parameters: { visual: { viewport: { width: 760, height: 520 } } },
  render: () => <ProfileCard start={changed} long />,
};

/** The same on a phone: where the words and the keys do not fit on one line, the keys wrap. */
export const InAPanePhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 560 } } },
  render: () => <ProfileCard start={changed} long className="w-[calc(100vw-2rem)]" />,
};

/** The band in a pane on a phone. */
export const BandPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 560 } } },
  render: () => (
    <ProfileCard start={changed} long variant="band" className="w-[calc(100vw-2rem)]" />
  ),
};

/** What the test below hears from the stand-in server. */
const saved = fn();

/**
 * The keyboard path, as a test: while nothing has changed the bar's keys are out of reach; a
 * change brings the bar and says so without taking the focus; Tab reaches Discard and then
 * Save; Enter on Save submits the form, Discard waits while it saves, and once saved the bar
 * leaves and the focus goes back to the field it came from. Discard puts the form back.
 */
export const Keyboard: Story = {
  render: () => <ProfileCard onSaved={saved} />,
  play: async ({ canvas, userEvent, step }) => {
    saved.mockClear();
    const email = canvas.getByLabelText("E-Mail für Anfragen");
    const notify = canvas.getByRole("switch", { name: "Neue Anfragen per E-Mail melden" });
    const bar = () => document.querySelector<HTMLElement>('[data-slot="save-bar"]');

    await step("while nothing has changed, Tab passes the bar by", async () => {
      await expect(canvas.queryByRole("button", { name: "Speichern" })).not.toBeInTheDocument();
      notify.focus();
      await userEvent.tab();
      await expect(bar()?.contains(document.activeElement)).toBe(false);
    });

    await step("a change brings the bar, says so, and leaves the focus in the field", async () => {
      await userEvent.clear(email);
      await userEvent.type(email, "bestellung@kornprobst.de");
      await waitFor(() =>
        expect(canvas.getByRole("status")).toHaveTextContent("Ungespeicherte Änderungen"),
      );
      await expect(
        canvas.getByRole("group", { name: "Ungespeicherte Änderungen" }),
      ).toBeInTheDocument();
      await expect(email).toHaveFocus();
    });

    await step("Tab reaches Discard, then Save", async () => {
      notify.focus();
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Verwerfen" })).toHaveFocus();
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Speichern" })).toHaveFocus();
    });

    await step("Enter on Save submits the form, and Discard waits meanwhile", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() =>
        expect(canvas.getByRole("button", { name: "Speichern" })).toHaveAttribute(
          "aria-busy",
          "true",
        ),
      );
      await expect(canvas.getByRole("button", { name: "Verwerfen" })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    });

    await step("saved, the bar leaves and the focus goes back to the switch", async () => {
      await waitFor(
        () =>
          expect(saved).toHaveBeenCalledWith(
            expect.objectContaining({ email: "bestellung@kornprobst.de" }),
          ),
        { timeout: 2000 },
      );
      await waitFor(() => expect(notify).toHaveFocus());
      await expect(bar()).toHaveAttribute("inert");
      await expect(canvas.getByRole("status").textContent).toBe("");
    });

    await step("Discard puts the form back to what is stored", async () => {
      await userEvent.click(notify);
      await expect(notify).not.toBeChecked();
      const discard = await canvas.findByRole("button", { name: "Verwerfen" });
      await userEvent.click(discard);
      await expect(notify).toBeChecked();
      await expect(email).toHaveValue("bestellung@kornprobst.de");
      await waitFor(() => expect(bar()).toHaveAttribute("inert"));
    });
  },
};
