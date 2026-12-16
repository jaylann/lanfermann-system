import {
  Archive02Icon,
  Building03Icon,
  Coins01Icon,
  DatabaseSyncIcon,
  HourglassIcon,
  PauseCircleIcon,
  Pulse01Icon,
  TaskRemove01Icon,
  UserIcon,
  UserMultipleIcon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { RadioGroup, type RadioGroupProps } from "@/components/radio/radio";

import { RadioCard, type RadioCardProps } from "./radio-card";

const meta = {
  title: "Components/RadioCard",
  component: RadioCard,
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 860, height: 220 },
      target: '[data-slot="radio-card"]:nth-of-type(3)',
      motion: [
        { name: "choose", click: '[data-slot="radio-card"]:nth-of-type(3)', frames: 8 },
        { name: "press", press: '[data-slot="radio-card"]:nth-of-type(3)', frames: 6 },
      ],
    },
  },
} satisfies Meta;

export default meta;
// A card needs a group around it, which each story gives in its own markup: no shared `args`.
type Story = StoryObj;

type Options = Pick<RadioCardProps, "chosen"> & Pick<RadioGroupProps, "disabled" | "onValueChange">;

function Plans({ chosen, ...props }: Options) {
  return (
    <RadioGroup
      aria-label="Tarif"
      defaultValue="team"
      className="grid gap-3 sm:grid-cols-3"
      {...props}
    >
      <RadioCard
        value="solo"
        chosen={chosen}
        title="Solo"
        detail="12 € im Monat"
        description="Für eine Person. Angebote, Rechnungen und ein Postfach."
      />
      <RadioCard
        value="team"
        chosen={chosen}
        title="Team"
        detail="29 € im Monat"
        description="Bis zu zehn Personen, gemeinsame Vorlagen und Freigaben."
      />
      <RadioCard
        value="betrieb"
        chosen={chosen}
        title="Betrieb"
        detail="79 € im Monat"
        description="Beliebig viele Personen, mehrere Standorte und DATEV-Export."
      />
    </RadioGroup>
  );
}

/**
 * Three plans, one chosen: it wears the accent as its edge and its mark is closed. Press
 * another: its shadow tightens and its mark dips, then the accent edge eases over to it and
 * the mark closes.
 */
export const Default: Story = {
  render: () => <Plans />,
};

/** `chosen="mark"`: the mark alone says which one is chosen. */
export const MarkOnly: Story = {
  render: () => <Plans chosen="mark" />,
};

/** With a symbol before each title, one under the other: answers in a set-up. */
export const WithIcons: Story = {
  parameters: {
    visual: {
      viewport: { width: 520, height: 330 },
      target: '[data-slot="radio-card"]:nth-of-type(3)',
    },
  },
  render: () => (
    <RadioGroup aria-label="Wer arbeitet hier?" defaultValue="allein" className="gap-3">
      <RadioCard
        value="allein"
        icon={UserIcon}
        title="Ich allein"
        description="Ein Arbeitsbereich für mich. Andere kann ich später einladen."
      />
      <RadioCard
        value="team"
        icon={UserMultipleIcon}
        title="Ein kleines Team"
        description="Zwei bis zehn Personen, die an denselben Angeboten arbeiten."
      />
      <RadioCard
        value="betrieb"
        icon={Building03Icon}
        title="Ein Betrieb mit Abteilungen"
        description="Mehrere Teams mit eigenen Vorlagen und eigener Freigabe."
      />
    </RadioGroup>
  ),
};

/** None of them can be chosen right now: the cards lie flat. */
export const Disabled: Story = {
  parameters: { visual: { motion: [] } },
  render: () => <Plans disabled />,
};

/** On a phone the cards stand one under the other, each as wide as the page. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 400 } } },
  render: () => <Plans />,
};

/** The kinds of an alert rule, as the hub offers them: what a watermark card is for. */
const kinds = [
  {
    value: "budget",
    icon: Wallet01Icon,
    title: "Budget",
    description: "Meldet, wenn ein Dienst sein Monatsbudget erreicht.",
  },
  {
    value: "reservierungen",
    icon: HourglassIcon,
    title: "Offene Reservierungen",
    description: "Meldet Beträge, die länger als einen Tag reserviert sind.",
  },
  {
    value: "jobs",
    icon: TaskRemove01Icon,
    title: "Fehlgeschlagene Jobs",
    description: "Meldet, wenn ein Job dreimal in Folge abbricht.",
  },
  {
    value: "schreiben",
    icon: DatabaseSyncIcon,
    title: "Fehlgeschlagenes Schreiben",
    description: "Meldet Einträge, die nicht gespeichert werden konnten.",
  },
  {
    value: "erreichbarkeit",
    icon: Pulse01Icon,
    title: "Erreichbarkeit",
    description: "Meldet, wenn ein Dienst nicht mehr antwortet.",
  },
  {
    value: "backups",
    icon: Archive02Icon,
    title: "Backup-Berichte",
    description: "Meldet, wenn der Bericht einer Nacht ausbleibt.",
  },
  {
    value: "freibetrag",
    icon: Coins01Icon,
    title: "Freibetrag und Obergrenze",
    description: "Meldet, wenn der freie Betrag verbraucht ist.",
  },
  {
    value: "pool",
    icon: PauseCircleIcon,
    title: "Angehaltener Pool",
    description: "Meldet, wenn ein Pool keine Aufträge mehr annimmt.",
  },
];

type KindsProps = Pick<RadioGroupProps, "disabled" | "onValueChange" | "className"> & {
  /** The group's name: two groups on one page need different ones. */
  label?: string;
  /** How many of the kinds to show. */
  count?: number;
};

function Kinds({
  label = "Art der Regel",
  count = kinds.length,
  className = "grid gap-3 sm:grid-cols-2 lg:grid-cols-4",
  ...props
}: KindsProps) {
  return (
    <RadioGroup aria-label={label} defaultValue="jobs" className={className} {...props}>
      {kinds.slice(0, count).map((kind) => (
        <RadioCard key={kind.value} variant="watermark" {...kind} />
      ))}
    </RadioGroup>
  );
}

const watermarkVisual = {
  viewport: { width: 1100, height: 260 },
  target: '[data-slot="radio-card"]:nth-of-type(6)',
  motion: [
    { name: "choose", click: '[data-slot="radio-card"]:nth-of-type(6)', frames: 8 },
    { name: "hover", hover: '[data-slot="radio-card"]:nth-of-type(6)', frames: 6 },
  ],
};

/**
 * `variant="watermark"`: no radio. Each card's symbol stands before its title and lies large
 * and faint in its corner, and the chosen one takes the accent as its edge, a wash of it and a
 * heavier title. Under the pointer the large symbol gains a little strength and moves a little.
 */
export const Watermark: Story = {
  parameters: { visual: watermarkVisual },
  render: () => <Kinds />,
};

/** In two and in three columns: the title keeps the card's whole width. */
export const WatermarkColumns: Story = {
  parameters: {
    visual: { viewport: { width: 860, height: 520 }, motion: [] },
  },
  render: () => (
    <div className="flex flex-col gap-8">
      <Kinds count={4} label="Art der Regel, zwei Spalten" className="grid grid-cols-2 gap-3" />
      <Kinds count={6} label="Art der Regel, drei Spalten" className="grid grid-cols-3 gap-3" />
    </div>
  ),
};

/** None of them can be chosen right now: flat, and the symbol as quiet as the words. */
export const WatermarkDisabled: Story = {
  parameters: { visual: { ...watermarkVisual, motion: [] } },
  render: () => <Kinds disabled />,
};

/** On a phone the cards stand one under the other. */
export const WatermarkPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 900 }, motion: [] } },
  render: () => <Kinds />,
};

/** What the group reports in the tests below. */
const changed = fn();

/**
 * A watermark card draws no radio and is one all the same: named by its title, described by
 * its sentence, reached by Tab and moved by the arrow keys.
 */
export const WatermarkKeyboard: Story = {
  render: () => <Kinds onValueChange={changed} />,
  play: async ({ canvas, userEvent, step }) => {
    changed.mockClear();
    const card = (name: string) => canvas.getByRole("radio", { name });

    await step("each card is a radio with its title and its sentence", async () => {
      await expect(canvas.getAllByRole("radio")).toHaveLength(8);
      await expect(card("Fehlgeschlagene Jobs")).toBeChecked();
      await expect(card("Freibetrag und Obergrenze")).toHaveAccessibleDescription(
        "Meldet, wenn der freie Betrag verbraucht ist.",
      );
    });

    await step("Tab reaches the chosen card, the arrows move the choice", async () => {
      await userEvent.tab();
      await expect(card("Fehlgeschlagene Jobs")).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(card("Fehlgeschlagenes Schreiben")).toBeChecked();
      await expect(changed).toHaveBeenLastCalledWith("schreiben", expect.anything());
    });

    await step("a press anywhere on a card chooses it", async () => {
      await userEvent.click(canvas.getByText("Meldet, wenn ein Dienst nicht mehr antwortet."));
      await expect(card("Erreichbarkeit")).toBeChecked();
      await expect(card("Fehlgeschlagenes Schreiben")).not.toBeChecked();
    });
  },
};

/**
 * The keyboard path, as a test: Tab reaches the chosen card, the arrow keys move the choice
 * from card to card, and each card is named by its title and described by its sentence.
 */
export const Keyboard: Story = {
  render: () => <Plans onValueChange={changed} />,
  play: async ({ canvas, userEvent, step }) => {
    changed.mockClear();
    const card = (name: string) => canvas.getByRole("radio", { name });

    await step("each card is named by its title and described by its sentence", async () => {
      await expect(canvas.getAllByRole("radio")).toHaveLength(3);
      await expect(card("Team")).toBeChecked();
      await expect(card("Team")).toHaveAccessibleDescription(
        "Bis zu zehn Personen, gemeinsame Vorlagen und Freigaben.",
      );
    });

    await step("Tab reaches the chosen card, the arrows move the choice", async () => {
      await userEvent.tab();
      await expect(card("Team")).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(card("Betrieb")).toHaveFocus();
      await expect(card("Betrieb")).toBeChecked();
      await expect(changed).toHaveBeenLastCalledWith("betrieb", expect.anything());
    });

    await step("a press anywhere on a card chooses it", async () => {
      await userEvent.click(
        canvas.getByText("Für eine Person. Angebote, Rechnungen und ein Postfach."),
      );
      await expect(card("Solo")).toBeChecked();
      await expect(card("Betrieb")).not.toBeChecked();
    });
  },
};
