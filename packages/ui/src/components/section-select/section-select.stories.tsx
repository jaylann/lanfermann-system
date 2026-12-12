import { GridViewIcon, ListViewIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import { Badge } from "@/components/badge/badge";
import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";

import { type SectionOption, SectionSelect, type SectionSelectProps } from "./section-select";

const meta = {
  title: "Components/SectionSelect",
  component: SectionSelect,
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 460, height: 340 },
      clip: "viewport",
      target: '[data-slot="section-select-trigger"]',
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type Review = "kommentare" | "pruefungen" | "aenderungen" | "details";

const REVIEW: readonly SectionOption<Review>[] = [
  { value: "kommentare", label: "Kommentare", badge: <Badge>3</Badge> },
  { value: "pruefungen", label: "Prüfungen", badge: <Badge tone="warning">1 offen</Badge> },
  { value: "aenderungen", label: "Änderungen" },
  { value: "details", label: "Details" },
];

const REVIEW_BODY: Record<Review, string> = {
  kommentare: "Drei Anmerkungen zu Folie 4: Zahlen aus dem Vorjahr, Quelle fehlt.",
  pruefungen: "Eine Prüfung ist offen: der Kontrast der Fußzeile auf Folie 7.",
  aenderungen: "Seit gestern 12 Änderungen an fünf Folien.",
  details: "Angelegt am 3. Dezember, zuletzt geändert heute um 9:40.",
};

type ReviewCardProps = Partial<Omit<SectionSelectProps<Review>, "value" | "sections" | "label">>;

/** The inspector beside a deck: the select is the card's heading. */
function ReviewCard({ onValueChange, ...props }: ReviewCardProps) {
  const [value, setValue] = useState<Review>("kommentare");
  return (
    <Card className="w-full max-w-96">
      <CardBar>
        <SectionSelect
          value={value}
          onValueChange={(next) => {
            setValue(next);
            onValueChange?.(next);
          }}
          sections={REVIEW}
          label="Bereich"
          {...props}
        />
      </CardBar>
      <CardContent className="px-5 py-4 text-fg-body">{REVIEW_BODY[value]}</CardContent>
    </Card>
  );
}

/**
 * At the start of the bar, in place of its heading. The label stands where the bar's padding
 * ends, and the chevron follows it; the list opens under it and grows into the card.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [{ name: "open", click: '[data-slot="section-select-trigger"]', frames: 8 }],
    },
  },
  render: () => <ReviewCard />,
};

/** The same, held open for the screenshots. */
export const Open: Story = {
  render: () => <ReviewCard defaultOpen modal={false} />,
};

type Connection = "dienste" | "integrationen";

const CONNECTIONS: readonly SectionOption<Connection>[] = [
  { value: "dienste", label: "Dienste", badge: <Badge>4</Badge> },
  { value: "integrationen", label: "Integrationen", badge: <Badge>7</Badge> },
];

/** A card named by its heading, with the select at the end of the bar. */
function ConnectionsCard(props: Partial<SectionSelectProps<Connection>>) {
  const [value, setValue] = useState<Connection>("dienste");
  return (
    <Card className="w-full max-w-96">
      <CardBar>
        <Heading level={3} size="label">
          Anbindungen
        </Heading>
        <SectionSelect
          value={value}
          onValueChange={setValue}
          sections={CONNECTIONS}
          label="Art"
          corner="end"
          {...props}
        />
      </CardBar>
      <CardContent className="px-5 py-4 text-fg-body">
        {value === "dienste"
          ? "Pocket ID, Postgres, S3 und der Mailversand."
          : "Search Console, Umami, GitHub und vier weitere."}
      </CardContent>
    </Card>
  );
}

/**
 * At the end of the bar, beside its heading. The chevron stands before the label, the label's
 * end lines up with the bar's padding, and the list opens aligned to that edge.
 */
export const AtEnd: Story = {
  render: () => <ConnectionsCard />,
};

/** At the end, held open: the list grows to the left, into the card. */
export const OpenAtEnd: Story = {
  render: () => <ConnectionsCard defaultOpen modal={false} />,
};

type Layout = "raster" | "liste";

const LAYOUTS: readonly SectionOption<Layout>[] = [
  { value: "raster", label: "Raster", icon: GridViewIcon },
  { value: "liste", label: "Liste", icon: ListViewIcon },
];

/** Views of the same files: each with its symbol, in the trigger and in the list. */
function FilesCard({ open = false }: { open?: boolean }) {
  const [value, setValue] = useState<Layout>("raster");
  return (
    <Card className="w-full max-w-96">
      <CardBar>
        <Heading level={3} size="label">
          Dateien
        </Heading>
        <SectionSelect
          value={value}
          onValueChange={setValue}
          sections={LAYOUTS}
          label="Ansicht"
          corner="end"
          defaultOpen={open}
          modal={open ? false : undefined}
        />
      </CardBar>
      <CardContent className="px-5 py-4 text-fg-body">
        24 Dateien, zuletzt hochgeladen: Angebot Kornprobst.pdf
      </CardContent>
    </Card>
  );
}

/** Views with their symbols. */
export const WithIcons: Story = {
  render: () => <FilesCard />,
};

/** Views with their symbols, held open. */
export const WithIconsOpen: Story = {
  render: () => <FilesCard open />,
};

/** While the card cannot switch (it is still loading): the label and the chevron turn grey. */
export const Disabled: Story = {
  parameters: { visual: { viewport: { width: 460, height: 200 } } },
  render: () => <ReviewCard disabled />,
};

/**
 * The keyboard path, as a test: Enter opens the list on the current section, the arrows move,
 * Enter chooses and closes, the focus goes back to the trigger, which now reads the new section.
 */
export const Keyboard: StoryObj<{ onValueChange: (value: Review) => void }> = {
  args: { onValueChange: fn() },
  render: (args) => <ReviewCard {...args} />,
  play: async ({ args, canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: "Bereich: Kommentare 3" });

    await step("The trigger is named by what it chooses among, then its section", async () => {
      await expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    });

    await step("Enter opens the list, named as the choice", async () => {
      await userEvent.tab();
      await expect(trigger).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      const list = await screen.findByRole("menu", { name: "Bereich" });
      await expect(list).toBeVisible();
      await expect(screen.getByRole("menuitemradio", { name: /Kommentare/ })).toHaveAttribute(
        "aria-checked",
        "true",
      );
    });

    await step("ArrowDown moves to the next section, Enter chooses it and closes", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() =>
        expect(screen.getByRole("menuitemradio", { name: /Prüfungen/ })).toHaveFocus(),
      );
      await userEvent.keyboard("{Enter}");
      await expect(args.onValueChange).toHaveBeenLastCalledWith("pruefungen");
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    });

    await step("The focus is back on the trigger, which reads the new section", async () => {
      const chosen = canvas.getByRole("button", { name: "Bereich: Prüfungen 1 offen" });
      await waitFor(() => expect(chosen).toHaveFocus());
      await expect(canvas.getByText(REVIEW_BODY.pruefungen)).toBeVisible();
    });

    await step("Escape closes the list without choosing", async () => {
      await userEvent.keyboard("{Enter}");
      await screen.findByRole("menu", { name: "Bereich" });
      await userEvent.keyboard("{ArrowDown}{Escape}");
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
      await expect(args.onValueChange).toHaveBeenCalledTimes(1);
    });
  },
};
