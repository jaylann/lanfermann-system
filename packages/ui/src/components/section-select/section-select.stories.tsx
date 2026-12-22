import { GridViewIcon, Image01Icon, Layers01Icon, ListViewIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import { Badge } from "@/components/badge/badge";
import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { Icon } from "@/components/icon/icon";
import { IconTile, IconTileImage } from "@/components/icon-tile/icon-tile";
import { STORY_PROVIDERS, StoryLogo } from "@/components/icon-tile/story-marks";

import {
  type SectionEntry,
  type SectionOption,
  SectionSelect,
  type SectionSelectProps,
} from "./section-select";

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

type Service = "alle" | "claude" | "gemini" | "elevenlabs" | "github" | "searchconsole" | "stripe";

/**
 * Stand-ins for the services' logo chips: a tile in the company's colour with a plain sign. They
 * fill the square they are given (16px in the list, 14px in the trigger).
 */
function Logo({ service }: { service: Exclude<Service, "alle"> }) {
  const tile = {
    claude: "#d97757",
    gemini: "#3c6df0",
    elevenlabs: "#121212",
    github: "#24292f",
    searchconsole: "#1e8e3e",
    stripe: "#635bff",
  }[service];
  return (
    <svg viewBox="0 0 16 16" className="size-full" data-logo={service}>
      <rect width="16" height="16" rx="4" fill={tile} />
      <g fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round">
        {service === "claude" && <path d="M8 3.5v9M3.5 8h9M4.8 4.8l6.4 6.4M11.2 4.8l-6.4 6.4" />}
        {service === "gemini" && (
          <path
            d="M8 3c.4 2.9 2.1 4.6 5 5-2.9.4-4.6 2.1-5 5-.4-2.9-2.1-4.6-5-5 2.9-.4 4.6-2.1 5-5z"
            fill="#fff"
            strokeWidth="0.6"
          />
        )}
        {service === "elevenlabs" && <path d="M6.2 4v8M9.8 4v8" strokeLinecap="butt" />}
        {service === "github" && <circle cx="8" cy="8" r="4" />}
        {service === "searchconsole" && <path d="M4.5 11.5v-2M8 11.5v-5M11.5 11.5v-7" />}
        {service === "stripe" && (
          <path d="M10.5 5.2c-1-.6-4.5-1-4.5 1s4.5 1.2 4.5 3.4-3.6 1.8-5 1" />
        )}
      </g>
    </svg>
  );
}

/** A service as a section, with its logo chip. */
const service = (value: Exclude<Service, "alle">, label: string): SectionOption<Service> => ({
  value,
  label,
  mark: <Logo service={value} />,
});

/** Every call first, without a heading; then the services and the integrations under theirs. */
const CALLS: readonly SectionEntry<Service>[] = [
  { value: "alle", label: "Alle Aufrufe", icon: Layers01Icon },
  {
    label: "Dienste",
    sections: [
      service("claude", "Claude"),
      service("gemini", "Gemini"),
      service("elevenlabs", "ElevenLabs"),
    ],
  },
  {
    label: "Integrationen",
    sections: [
      service("github", "GitHub"),
      service("searchconsole", "Search Console"),
      service("stripe", "Stripe"),
    ],
  },
];

const CALLS_BODY: Record<Service, string> = {
  alle: "1.284 Aufrufe in den letzten 7 Tagen, zusammen 36,82\u00a0€.",
  claude: "612 Aufrufe für 24,10\u00a0€, vor allem Zusammenfassungen von Angeboten.",
  gemini: "318 Aufrufe für 6,92\u00a0€, vor allem Bildbeschreibungen für die Mediathek.",
  elevenlabs: "41 Aufrufe für 5,80\u00a0€, die Sprachausgabe der Lernkarten.",
  github: "203 Aufrufe, kostenlos: der Abgleich der offenen Pull Requests.",
  searchconsole: "96 Aufrufe, kostenlos: die Suchanfragen der Website.",
  stripe: "14 Aufrufe, kostenlos: der Abgleich der Zahlungen.",
};

type CallsCardProps = Partial<Omit<SectionSelectProps<Service>, "value" | "sections" | "label">>;

/** The calls of a costs page, filtered by the service that answered them. */
function CallsCard({
  initial = "alle",
  onValueChange,
  ...props
}: CallsCardProps & { initial?: Service }) {
  const [value, setValue] = useState<Service>(initial);
  return (
    <Card className="w-full max-w-96">
      <CardBar>
        <Heading level={3} size="label">
          Aufrufe
        </Heading>
        <SectionSelect
          value={value}
          onValueChange={(next) => {
            setValue(next);
            onValueChange?.(next);
          }}
          sections={CALLS}
          label="Dienst"
          corner="end"
          {...props}
        />
      </CardBar>
      <CardContent className="px-5 py-4 text-fg-body">{CALLS_BODY[value]}</CardContent>
    </Card>
  );
}

/**
 * Sections of two kinds, each under its heading, with every call on its own above them. The
 * services show their logo chips, „Alle Aufrufe“ a symbol: the labels start in one line all
 * the same. The trigger shows the chosen section's picture at its own size.
 */
export const WithGroups: Story = {
  parameters: { visual: { viewport: { width: 460, height: 200 } } },
  render: () => <CallsCard initial="claude" />,
};

/** With groups, held open: the headings are not rows, and the chosen row has the disc. */
export const WithGroupsOpen: Story = {
  parameters: { visual: { viewport: { width: 460, height: 380 } } },
  render: () => <CallsCard initial="gemini" defaultOpen modal={false} />,
};

/** The product's own part and other companies' logos, each on the small raised tile. */
const TILED: readonly SectionEntry<string>[] = [
  { value: "alle", label: "Alle Aufrufe", icon: Layers01Icon },
  {
    label: "Eigene Dienste",
    sections: [
      {
        value: "bilder",
        label: "Bilder",
        mark: (
          <IconTile size="xs" variant="raised" tone="accent">
            <Icon icon={Image01Icon} size={12} />
          </IconTile>
        ),
      },
    ],
  },
  {
    label: "Anbieter",
    sections: STORY_PROVIDERS.map(({ id, name }) => ({
      value: id,
      label: name,
      mark: (
        <IconTile size="xs" variant="raised">
          <IconTileImage>
            <StoryLogo provider={id} />
          </IconTileImage>
        </IconTile>
      ),
    })),
  },
];

/**
 * `marks="tile"`, held open: each tile has a square of 22px in the list and in the trigger, a
 * symbol stands in the middle of one, and neither the rows nor the trigger grow for it.
 */
export const WithTiles: Story = {
  parameters: { visual: { viewport: { width: 460, height: 380 } } },
  render: () => (
    <Card className="w-full max-w-96">
      <CardBar>
        <Heading level={3} size="label">
          Aufrufe
        </Heading>
        <SectionSelect
          value="bilder"
          onValueChange={() => undefined}
          sections={TILED}
          marks="tile"
          label="Dienst"
          corner="end"
          defaultOpen
          modal={false}
        />
      </CardBar>
      <CardContent className="px-5 py-4 text-fg-body">
        318 Aufrufe in den letzten 7 Tagen.
      </CardContent>
    </Card>
  ),
};

/** An analytics page's dimensions, by kind, each with how many values it has seen. */
const DIMENSIONS: readonly SectionEntry<string>[] = (
  [
    [
      "Inhalt",
      [
        ["Seite", "148"],
        ["Einstiegsseite", "63"],
        ["Ausstiegsseite", "71"],
        ["Seitentitel", "139"],
        ["Ereignis", "12"],
        ["Ziel", "4"],
      ],
    ],
    [
      "Herkunft",
      [
        ["Verweisquelle", "86"],
        ["Kanal", "7"],
        ["Kampagne", "19"],
        ["Medium", "9"],
        ["Suchbegriff", "1.204"],
        ["UTM-Inhalt", "23"],
      ],
    ],
    [
      "Ort",
      [
        ["Land", "42"],
        ["Region", "118"],
        ["Stadt", "356"],
        ["Sprache", "17"],
        ["Zeitzone", "31"],
        ["Kontinent", "6"],
      ],
    ],
    [
      "Technik",
      [
        ["Gerät", "3"],
        ["Betriebssystem", "11"],
        ["Browser", "14"],
        ["Browserversion", "97"],
        ["Bildschirm", "64"],
        ["Verbindung", "5"],
      ],
    ],
  ] as const
).map(([group, rows]) => ({
  label: group,
  sections: rows.map(([label, count]) => ({
    value: label,
    label,
    detail: `${count} Werte`,
  })),
}));

/** The visits of a site, broken down by one of 24 dimensions. */
function DimensionsCard({
  initial = "Seite",
  ...props
}: Partial<SectionSelectProps<string>> & { initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <Card className="w-full max-w-96">
      <CardBar>
        <Heading level={3} size="label">
          Besuche
        </Heading>
        <SectionSelect
          value={value}
          onValueChange={setValue}
          sections={DIMENSIONS}
          label="Dimension"
          corner="end"
          {...props}
        />
      </CardBar>
      <CardContent className="px-5 py-4 text-fg-body">
        Die Besuche der letzten 30 Tage, aufgeschlüsselt nach {value}.
      </CardContent>
    </Card>
  );
}

/**
 * A long list, 24 dimensions under four headings, each row with a quieter detail at its end. The
 * trigger shows only the dimension.
 */
export const LongList: Story = {
  parameters: { visual: { viewport: { width: 460, height: 200 } } },
  render: () => <DimensionsCard />,
};

/**
 * The long list, held open: it scrolls inside the sheet, which stops at 20rem; the headings
 * scroll with their rows. The chosen row, deep in the list, opens in the middle of the sheet, on
 * the tint, as rows with a detail do.
 */
export const LongListOpen: Story = {
  parameters: { visual: { viewport: { width: 460, height: 440 } } },
  render: () => <DimensionsCard initial="Stadt" defaultOpen modal={false} />,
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

/**
 * The keyboard path through groups, as a test: the arrows run from one group into the next and
 * pass over the heading, typeahead finds a section in another group by its first letter, and
 * every label starts in one line, after a symbol or a logo alike.
 */
export const KeyboardInGroups: StoryObj<{ onValueChange: (value: Service) => void }> = {
  args: { onValueChange: fn() },
  render: (args) => <CallsCard {...args} />,
  play: async ({ args, canvas, userEvent, step }) => {
    const row = (name: string) => screen.getByRole("menuitemradio", { name });

    await step("Enter opens the list on the current section", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Dienst: Alle Aufrufe" })).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await screen.findByRole("menu", { name: "Dienst" });
      await waitFor(() => expect(row("Alle Aufrufe")).toHaveFocus());
      await expect(row("Alle Aufrufe")).toHaveAttribute("aria-checked", "true");
    });

    await step("Each group is named by its heading, which is not a row", async () => {
      const services = screen.getByRole("group", { name: "Dienste" });
      await expect(services).toContainElement(row("Claude"));
      await expect(screen.getByRole("group", { name: "Integrationen" })).toContainElement(
        row("GitHub"),
      );
      await expect(screen.getAllByRole("menuitemradio")).toHaveLength(7);
      await expect(screen.getByText("Dienste").closest('[role="menuitemradio"]')).toBeNull();
      await expect(screen.getByText("Dienste")).not.toHaveAttribute("tabindex");
    });

    await step("Every label starts in one line, after a symbol or a logo", async () => {
      const starts = screen
        .getAllByRole("menuitemradio")
        .map((each) => each.querySelector(".truncate")?.getBoundingClientRect().left);
      await expect(new Set(starts).size).toBe(1);
    });

    await step(
      "The arrows run from the last service over the heading to the first integration",
      async () => {
        await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
        await waitFor(() => expect(row("ElevenLabs")).toHaveFocus());
        await userEvent.keyboard("{ArrowDown}");
        await waitFor(() => expect(row("GitHub")).toHaveFocus());
        await userEvent.keyboard("{ArrowUp}");
        await waitFor(() => expect(row("ElevenLabs")).toHaveFocus());
        await userEvent.keyboard("{ArrowDown}");
        await waitFor(() => expect(row("GitHub")).toHaveFocus());
      },
    );

    await step("Typeahead finds a section in another group by its words", async () => {
      await userEvent.keyboard("g");
      await waitFor(() => expect(row("Gemini")).toHaveFocus());
      await userEvent.keyboard("{Enter}");
      await expect(args.onValueChange).toHaveBeenLastCalledWith("gemini");
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    });

    await step(
      "The trigger reads the chosen section with its group, and shows its logo",
      async () => {
        const trigger = canvas.getByRole("button", { name: "Dienst (Dienste): Gemini" });
        await waitFor(() => expect(trigger).toHaveFocus());
        await expect(trigger.querySelector('[data-logo="gemini"]')).not.toBeNull();
        await expect(canvas.getByText(/Bildbeschreibungen für die Mediathek/)).toBeVisible();
      },
    );

    await step("The list keeps its own name, without the group", async () => {
      await userEvent.keyboard("{Enter}");
      await screen.findByRole("menu", { name: "Dienst" });
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    });
  },
};

/**
 * The long list, as a test: the arrows run past the rows in view and the list scrolls so the
 * focused row stays inside the sheet; End and Home reach both ends.
 */
export const KeyboardInLongList: Story = {
  render: () => <DimensionsCard />,
  play: async ({ canvas, userEvent, step }) => {
    /** Whether the row stands wholly inside the sheet's visible box. */
    const inView = (row: HTMLElement, sheet: HTMLElement) => {
      const box = row.getBoundingClientRect();
      const frame = sheet.getBoundingClientRect();
      return box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1;
    };

    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "Dimension (Inhalt): Seite" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    const sheet = await screen.findByRole("menu", { name: "Dimension" });
    const first = screen.getByRole("menuitemradio", { name: /^Seite(?!n)/ });

    await step("The sheet stops short of all 24 rows and scrolls", async () => {
      await expect(screen.getAllByRole("menuitemradio")).toHaveLength(24);
      await expect(sheet.scrollHeight).toBeGreaterThan(sheet.clientHeight);
      await expect(sheet.scrollTop).toBe(0);
    });

    await step("ArrowDown past the rows in view keeps the focused row in view", async () => {
      const land = screen.getByRole("menuitemradio", { name: /^Land/ });
      await expect(inView(land, sheet)).toBe(false);
      await userEvent.keyboard("{ArrowDown>12/}");
      await waitFor(() => expect(land).toHaveFocus());
      await expect(sheet.scrollTop).toBeGreaterThan(0);
      await expect(inView(land, sheet)).toBe(true);
    });

    await step("ArrowUp onto a group's first row brings its heading into view", async () => {
      // From the bottom up to „Land“: the list scrolls up to it, and „Ort“ comes along.
      await userEvent.keyboard("{End}{ArrowUp>11/}");
      const land = screen.getByRole("menuitemradio", { name: /^Land/ });
      await waitFor(() => expect(land).toHaveFocus());
      await expect(inView(screen.getByText("Ort"), sheet)).toBe(true);
    });

    await step("End reaches the last row, Home the first, each in view", async () => {
      await userEvent.keyboard("{End}");
      const last = screen.getByRole("menuitemradio", { name: /^Verbindung/ });
      await waitFor(() => expect(last).toHaveFocus());
      await expect(inView(last, sheet)).toBe(true);
      await userEvent.keyboard("{Home}");
      await waitFor(() => expect(first).toHaveFocus());
      // Back at the top, with the first group's heading over the row.
      await expect(sheet.scrollTop).toBeLessThan(1);
      await expect(inView(screen.getByText("Inhalt"), sheet)).toBe(true);
    });

    await step("A row's detail stands in it", async () => {
      await expect(first).toHaveTextContent("148 Werte");
      await userEvent.keyboard("{Escape}");
    });
  },
};

/**
 * While the page for a new choice loads, as a test: the trigger is busy for assistive tech,
 * and stays usable.
 */
export const Busy: Story = {
  render: () => <ReviewCard busy />,
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "Bereich: Kommentare 3" });
    await expect(trigger).toHaveAttribute("aria-busy", "true");
    await expect(trigger).not.toHaveAttribute("data-disabled");
    await userEvent.click(trigger);
    const list = await screen.findByRole("menu", { name: "Bereich" });
    await waitFor(() => expect(list).toBeVisible());
    await userEvent.keyboard("{Escape}");
  },
};

/**
 * A long list opened by the pointer with a section deep in it chosen, as a test: the chosen row
 * stands in view, not the top of the list.
 */
export const ChosenInView: Story = {
  render: () => <DimensionsCard initial="Verbindung" />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Dimension (Technik): Verbindung" }));
    const sheet = await screen.findByRole("menu", { name: "Dimension" });
    const chosen = screen.getByRole("menuitemradio", { name: /^Verbindung/ });
    await expect(chosen).toHaveAttribute("aria-checked", "true");
    await waitFor(() => expect(sheet.scrollTop).toBeGreaterThan(0));
    const box = chosen.getBoundingClientRect();
    const frame = sheet.getBoundingClientRect();
    await expect(box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1).toBe(true);
    await userEvent.keyboard("{Escape}");
  },
};

/**
 * The same list opened by the keyboard, as a test: Base UI puts the keyboard on the first row,
 * so the list stays at the top with it, even with a section deep in it chosen.
 */
export const KeyboardOpensAtTop: Story = {
  render: () => <DimensionsCard initial="Verbindung" />,
  play: async ({ canvas, userEvent }) => {
    // Every scroll written by script while the list opens. The focus moving to the first row
    // would scroll a jump back before it shows, so the writes are what tells one.
    const scrollTop = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
    const written: number[] = [];
    Object.defineProperty(Element.prototype, "scrollTop", {
      configurable: true,
      get(this: Element): number {
        const top: unknown = scrollTop?.get?.call(this);
        return typeof top === "number" ? top : 0;
      },
      set(this: Element, top: number) {
        if (this.getAttribute("role") === "menu") written.push(top);
        scrollTop?.set?.call(this, top);
      },
    });
    try {
      await userEvent.tab();
      await expect(
        canvas.getByRole("button", { name: "Dimension (Technik): Verbindung" }),
      ).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() =>
        expect(screen.getByRole("menuitemradio", { name: /^Seite(?!n)/ })).toHaveFocus(),
      );
      // Two more frames: whatever runs once the sheet has opened has run.
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    } finally {
      if (scrollTop) Object.defineProperty(Element.prototype, "scrollTop", scrollTop);
    }
    const sheet = screen.getByRole("menu", { name: "Dimension" });
    const first = screen.getByRole("menuitemradio", { name: /^Seite(?!n)/ });
    await expect(written.filter((top) => top >= 1)).toEqual([]);
    await expect(sheet.scrollTop).toBeLessThan(1);
    const box = first.getBoundingClientRect();
    const frame = sheet.getBoundingClientRect();
    await expect(box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1).toBe(true);
    await userEvent.keyboard("{Escape}");
  },
};
