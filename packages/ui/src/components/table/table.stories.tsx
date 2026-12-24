import { Copy01Icon, Delete02Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  type MouseEvent,
  type ReactNode,
  type Ref,
  type TransitionEventHandler,
  useEffect,
  useRef,
  useState,
} from "react";
import { expect, waitFor } from "storybook/test";

import { kindOf } from "@/components/attachment/kinds";
import { Badge } from "@/components/badge/badge";
import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";
import { FileKindSymbol } from "@/components/file-kind-symbol/file-kind-symbol";
import { ARRIVING, FILES } from "@/components/file-tile/story-files";
import { Heading } from "@/components/heading/heading";
import { Icon } from "@/components/icon/icon";
import { LabeledPart } from "@/components/labeled-part/labeled-part";
import { Link } from "@/components/link/link";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/menu/menu";
import { MiddleTruncate } from "@/components/middle-truncate/middle-truncate";
import { Skeleton, SkeletonGroup } from "@/components/skeleton/skeleton";
import { Text as Paragraph } from "@/components/text/text";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
  TableSortButton,
} from "./table";

const meta = {
  title: "Components/Table",
  component: Table,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 760, height: 330 } },
  },
} satisfies Meta;

export default meta;
// The table requires a name, which each story gives in its own markup: no shared `args`.
type Story = StoryObj;

const QUOTES = [
  {
    id: "2026-0421",
    customer: "Schreinerei Mustermann",
    subject: "Website und Google-Profil",
    amount: 2780,
    state: ["Entwurf", "neutral"],
  },
  {
    id: "2026-0418",
    customer: "Bäckerei Kornprobst",
    subject: "Website, Bestellformular",
    amount: 4280,
    state: ["Gesendet", "info"],
  },
  {
    id: "2026-0412",
    customer: "Friseursalon Haarscharf",
    subject: "Terminbuchung",
    amount: 1950,
    state: ["Angenommen", "success"],
  },
  {
    id: "2026-0397",
    customer: "Elektro Wagner",
    subject: "Website, monatliche Pflege",
    amount: 3120,
    state: ["Überfällig", "danger"],
  },
] as const;

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

function RowActions({ id }: { id: string }) {
  return (
    <Menu>
      <MenuTrigger
        render={
          <Button iconOnly size="sm" variant="quiet" aria-label={`Aktionen für Angebot ${id}`}>
            <Icon icon={MoreHorizontalIcon} size={14} />
          </Button>
        }
      />
      <MenuContent align="end">
        <MenuItem>
          <Icon icon={Copy01Icon} className="text-fg-muted" />
          Duplizieren
        </MenuItem>
        <MenuSeparator />
        <MenuItem tone="danger">
          <Icon icon={Delete02Icon} />
          Löschen
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

/**
 * In an app: the table straight in a `Card`, under a `CardBar` that names it. The card's edge
 * holds it: the column names on the well, the outer cells 20px in, no line under the last row.
 * The states are badges with a dot, quieter than the row.
 */
export const InCard: Story = {
  parameters: { visual: { target: '[data-slot="table-row"][data-interactive]' } },
  render: () => (
    <Card className="w-full max-w-3xl">
      <CardBar>
        <Heading level={2} size="label" id="angebote-karte">
          Neueste Angebote
        </Heading>
        <Link href="#angebote" variant="quiet" className="text-sm text-fg-muted">
          Alle Angebote
        </Link>
      </CardBar>
      <Table aria-labelledby="angebote-karte">
        <TableHeader>
          <TableRow>
            <TableHead className="w-full">Kunde</TableHead>
            <TableHead>Status</TableHead>
            <TableHead numeric>Betrag</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {QUOTES.map((quote) => (
            <TableRow key={quote.id} interactive>
              <TableCell className="w-full max-w-0">
                <div className="flex min-w-0 flex-col">
                  <a
                    href={`#${quote.id}`}
                    className="truncate rounded-xs font-medium text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {quote.customer}
                  </a>
                  <span className="truncate text-sm text-fg-muted">
                    {quote.id} · {quote.subject}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <Badge dot tone={quote.state[1]}>
                  {quote.state[0]}
                </Badge>
              </TableCell>
              <TableCell numeric>{euro.format(quote.amount)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  ),
};

/** Quotes in a table, as a card on an app's page holds them. */
function QuoteTable({
  quotes = QUOTES,
  label,
  labelledBy,
}: {
  quotes?: readonly (typeof QUOTES)[number][];
  /** The table's name, or the id of the heading that names it. */
  label?: string;
  labelledBy?: string;
}) {
  return (
    <Table {...(labelledBy ? { "aria-labelledby": labelledBy } : { "aria-label": label ?? "" })}>
      <TableHeader>
        <TableRow>
          <TableHead className="w-full">Kunde</TableHead>
          <TableHead>Status</TableHead>
          <TableHead numeric>Betrag</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {quotes.map((quote) => (
          <TableRow key={quote.id}>
            <TableCell className="w-full max-w-0">
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-medium text-fg">{quote.customer}</span>
                <span className="truncate text-sm text-fg-muted">
                  {quote.id} · {quote.subject}
                </span>
              </div>
            </TableCell>
            <TableCell>
              <Badge dot tone={quote.state[1]}>
                {quote.state[0]}
              </Badge>
            </TableCell>
            <TableCell numeric>{euro.format(quote.amount)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * The bar and the table in one wrapper that is the card's first part, as an app's list draws
 * them together: the band of column names keeps square corners under the bar, and the card's
 * foot still rounds the last row.
 */
export const InCardWrapped: Story = {
  render: () => (
    <Card className="w-full max-w-3xl">
      <div>
        <CardBar>
          <Heading level={2} size="label" id="angebote-huelle">
            Neueste Angebote
          </Heading>
          <Link href="#angebote" variant="quiet" className="text-sm text-fg-muted">
            Alle Angebote
          </Link>
        </CardBar>
        <QuoteTable labelledBy="angebote-huelle" />
      </div>
    </Card>
  ),
};

/**
 * As a test: a table takes the card's round top only where nothing in the card stands before
 * it, straight in the card or alone in the card's first wrapper. Under a `CardBar` it keeps
 * square corners, whether the bar stands beside its wrapper or in it.
 */
export const InCardCorners: Story = {
  render: () => (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <Card data-case="alone">
        <QuoteTable label="Entwürfe" quotes={QUOTES.slice(0, 1)} />
      </Card>
      <Card data-case="alone-in-wrapper">
        <div>
          <QuoteTable label="Gesendete Angebote" quotes={QUOTES.slice(1, 2)} />
        </div>
      </Card>
      <Card data-case="bar-beside-wrapper">
        <CardBar>
          <Heading level={2} size="label" id="angebote-angenommen">
            Angenommene Angebote
          </Heading>
        </CardBar>
        <div>
          <QuoteTable labelledBy="angebote-angenommen" quotes={QUOTES.slice(2, 3)} />
        </div>
      </Card>
      <Card data-case="bar-in-wrapper">
        <div>
          <CardBar>
            <Heading level={2} size="label" id="angebote-ueberfaellig">
              Überfällige Angebote
            </Heading>
          </CardBar>
          <QuoteTable labelledBy="angebote-ueberfaellig" quotes={QUOTES.slice(3, 4)} />
        </div>
      </Card>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const topCorner = (name: string) => {
      const table = canvasElement.querySelector<HTMLElement>(
        `[data-case="${name}"] [data-slot="table-container"]`,
      );
      if (!table) throw new Error(`the story has no table for "${name}"`);
      return getComputedStyle(table).borderTopLeftRadius;
    };
    await step("first in the card, the table takes its round top", async () => {
      await expect(topCorner("alone")).not.toBe("0px");
      await expect(topCorner("alone-in-wrapper")).not.toBe("0px");
    });
    await step("under a bar it keeps square corners", async () => {
      await expect(topCorner("bar-beside-wrapper")).toBe("0px");
      await expect(topCorner("bar-in-wrapper")).toBe("0px");
    });
  },
};

/**
 * Outside a card, in a reference or the docs: text, a status, an amount and an action per row.
 * The rule opens the table, hairlines divide the rows; amounts stand right in tabular digits
 * under a right-aligned heading.
 */
export const Default: Story = {
  render: () => (
    <Table aria-label="Angebote">
      <TableHeader>
        <TableRow>
          <TableHead>Kunde</TableHead>
          <TableHead>Leistung</TableHead>
          <TableHead>Status</TableHead>
          <TableHead numeric>Betrag</TableHead>
          <TableHead hideLabel>Aktionen</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {QUOTES.map((quote) => (
          <TableRow key={quote.id}>
            <TableCell className="font-medium text-fg">{quote.customer}</TableCell>
            <TableCell>{quote.subject}</TableCell>
            <TableCell>
              <Badge tone={quote.state[1]}>{quote.state[0]}</Badge>
            </TableCell>
            <TableCell numeric>{euro.format(quote.amount)}</TableCell>
            <TableCell className="w-0 py-0">
              <RowActions id={quote.id} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

/**
 * As a test: the column of the rows' menus has a heading for assistive tech („Aktionen“), with
 * nothing drawn above the keys (`hideLabel`).
 */
export const HiddenHeading: Story = {
  name: "Hidden heading",
  render: Default.render,
  play: async ({ canvas }) => {
    const heading = canvas.getByRole("columnheader", { name: "Aktionen" });
    await expect(canvas.getAllByRole("columnheader")).toHaveLength(5);
    // Its words are clipped to a pixel, and the column is as wide as the key under it.
    const words = heading.querySelector("span")!;
    await expect(words.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    const key = canvas.getByRole("button", { name: "Aktionen für Angebot 2026-0421" });
    await expect(heading.getBoundingClientRect().width).toBeLessThan(
      key.getBoundingClientRect().width + 40,
    );
  },
};

const FUNNELS = [
  { name: "Anfrage über die Website", steps: 4, rate: 0.068, visitors: 1840 },
  { name: "Angebot annehmen", steps: 3, rate: 0.412, visitors: 96 },
  { name: "Newsletter abonnieren", steps: 2, rate: 0.153, visitors: 1212 },
  { name: "Termin buchen", steps: 5, rate: 0.031, visitors: 655 },
];
const percent = new Intl.NumberFormat("de-DE", { style: "percent", maximumFractionDigits: 1 });
const count = new Intl.NumberFormat("de-DE");

/**
 * In a pane or a card's part, under the part's label (`LabeledPart`). The table is named like
 * the part: its scrolling box is a group, not a landmark, so the page has one part of that name
 * and assistive tech goes from part to part without hearing it twice.
 */
export const InLabeledPart: Story = {
  name: "In a labeled part",
  parameters: { visual: { viewport: { width: 620, height: 320 } } },
  render: () => (
    <LabeledPart title="Gespeicherte Trichter" count="4" className="max-w-xl">
      <Table aria-label="Gespeicherte Trichter">
        <TableHeader>
          <TableRow>
            <TableHead>Trichter</TableHead>
            <TableHead numeric>Schritte</TableHead>
            <TableHead numeric>Besuche</TableHead>
            <TableHead numeric>Rate</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {FUNNELS.map((funnel) => (
            <TableRow key={funnel.name}>
              <TableCell className="font-medium text-fg">{funnel.name}</TableCell>
              <TableCell numeric>{funnel.steps}</TableCell>
              <TableCell numeric>{count.format(funnel.visitors)}</TableCell>
              <TableCell numeric>{percent.format(funnel.rate)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </LabeledPart>
  ),
};

/** As a test: the part is the one landmark of its name, and the table's box a group in it. */
export const InLabeledPartNames: Story = {
  name: "In a labeled part, names",
  render: InLabeledPart.render,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("region", { name: "Gespeicherte Trichter" })).toHaveLength(1);
    await expect(canvas.getByRole("group", { name: "Gespeicherte Trichter" })).toHaveAttribute(
      "tabindex",
      "0",
    );
  },
};

/**
 * Rows that open are washed under the pointer; the link in the row is what the keyboard uses.
 * A selected row is washed in the tint.
 */
export const Rows: Story = {
  parameters: { visual: { target: '[data-slot="table-row"][data-interactive]' } },
  render: () => (
    <Table aria-label="Angebote">
      <TableHeader>
        <TableRow>
          <TableHead>Kunde</TableHead>
          <TableHead>Nummer</TableHead>
          <TableHead numeric>Betrag</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {QUOTES.map((quote, index) => (
          <TableRow key={quote.id} interactive selected={index === 1}>
            <TableCell>
              <Link href={`#angebot-${quote.id}`} variant="quiet" className="font-medium text-fg">
                {quote.customer}
              </Link>
            </TableCell>
            <TableCell className="font-mono text-sm">{quote.id}</TableCell>
            <TableCell numeric>{euro.format(quote.amount)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

type SortKey = "customer" | "amount";

function SortableQuotes({ links = false }: { links?: boolean }) {
  const [sort, setSort] = useState<{ key: SortKey; direction: "ascending" | "descending" }>({
    key: "amount",
    direction: "descending",
  });
  const rows = [...QUOTES].sort((a, b) => {
    const order =
      sort.key === "amount" ? a.amount - b.amount : a.customer.localeCompare(b.customer, "de");
    return sort.direction === "ascending" ? order : -order;
  });
  const toggle = (key: SortKey) =>
    setSort((current) => ({
      key,
      direction:
        current.key === key && current.direction === "ascending" ? "descending" : "ascending",
    }));
  const directionOf = (key: SortKey) => (sort.key === key ? sort.direction : undefined);
  // As links, each heading leads to the order it would set; the story's router is this state.
  const sortProps = (key: SortKey) =>
    links
      ? {
          href: `?sort=${key}&dir=${directionOf(key) === "ascending" ? "desc" : "asc"}`,
          onClick: (event: MouseEvent) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            toggle(key);
          },
        }
      : { onClick: () => toggle(key) };
  return (
    <Table aria-label="Angebote">
      <TableHeader>
        <TableRow>
          <TableHead sort={directionOf("customer") ?? "none"}>
            <TableSortButton direction={directionOf("customer")} {...sortProps("customer")}>
              Kunde
            </TableSortButton>
          </TableHead>
          <TableHead numeric sort={directionOf("amount") ?? "none"}>
            <TableSortButton direction={directionOf("amount")} {...sortProps("amount")}>
              Betrag
            </TableSortButton>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((quote) => (
          <TableRow key={quote.id}>
            <TableCell className="font-medium text-fg">{quote.customer}</TableCell>
            <TableCell numeric>{euro.format(quote.amount)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * A sortable heading is a button with an arrow. The table keeps no state: the story sorts the
 * rows and tells the heading which way.
 */
export const Sortable: Story = {
  parameters: {
    visual: {
      viewport: { width: 520, height: 330 },
      target: '[data-slot="table-sort-button"]',
      motion: [
        { name: "turn", click: '[data-slot="table-sort-button"][data-direction]', frames: 6 },
      ],
    },
  },
  render: () => <SortableQuotes />,
};

/**
 * Where the order is part of the address, the headings are links of the same look: a new tab
 * opens the list in that order, and the Back button undoes a sort.
 */
export const SortLinks: Story = {
  parameters: {
    visual: { viewport: { width: 520, height: 330 }, target: '[data-slot="table-sort-button"]' },
  },
  render: () => <SortableQuotes links />,
};

/** As a test: the headings are links that name where they lead, and a click still sorts. */
export const SortLinksKeyboard: Story = {
  render: () => <SortableQuotes links />,
  play: async ({ canvas, userEvent }) => {
    const customer = canvas.getByRole("link", { name: "Kunde" });
    await expect(customer).toHaveAttribute("href", "?sort=customer&dir=asc");
    await expect(canvas.getByRole("link", { name: "Betrag" })).toHaveAttribute(
      "href",
      "?sort=amount&dir=asc",
    );
    await userEvent.click(customer);
    await expect(canvas.getByRole("columnheader", { name: "Kunde" })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    await expect(customer).toHaveAttribute("href", "?sort=customer&dir=desc");
  },
};

/** As a test: `render` hands the look and the arrow to a router's own link element. */
export const SortRendered: Story = {
  render: () => (
    <Table aria-label="Angebote">
      <TableHeader>
        <TableRow>
          <TableHead sort="ascending">
            <TableSortButton
              direction="ascending"
              render={<a href="?sort=customer&dir=desc" data-router-link="" />}
            >
              Kunde
            </TableSortButton>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Bäckerei Kornprobst</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Kunde" });
    await expect(link).toHaveAttribute("data-router-link");
    await expect(link).toHaveAttribute("data-slot", "table-sort-button");
    await expect(link).not.toHaveAttribute("type");
    await expect(link.querySelector("svg")).not.toBeNull();
  },
};

const LINES = [
  { item: "Website, sechs Seiten", quantity: 1, unit: "pauschal", price: 2400 },
  { item: "Google-Unternehmensprofil", quantity: 1, unit: "pauschal", price: 380 },
  { item: "Pflege und Hosting", quantity: 12, unit: "Monate", price: 49 },
];

/** Invoice lines with a sum: the footer is set off by the structural line. */
export const WithFooter: Story = {
  parameters: { visual: { viewport: { width: 640, height: 330 } } },
  render: () => (
    <Table aria-label="Positionen">
      <TableCaption>Alle Beträge netto, zuzüglich 19 % Umsatzsteuer.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Position</TableHead>
          <TableHead numeric>Menge</TableHead>
          <TableHead numeric>Einzelpreis</TableHead>
          <TableHead numeric>Gesamt</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {LINES.map((line) => (
          <TableRow key={line.item}>
            <TableCell className="text-fg">{line.item}</TableCell>
            <TableCell numeric>
              {line.quantity} <span className="text-fg-muted">{line.unit}</span>
            </TableCell>
            <TableCell numeric>{euro.format(line.price)}</TableCell>
            <TableCell numeric>{euro.format(line.quantity * line.price)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>Summe</TableCell>
          <TableCell numeric>
            {euro.format(LINES.reduce((sum, line) => sum + line.quantity * line.price, 0))}
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
};

/** A table held to a phone's width, so it scrolls in any window. */
function NarrowQuotes() {
  return (
    <Table aria-label="Angebote" className="min-w-[36rem]" containerClassName="max-w-[22rem]">
      <TableHeader>
        <TableRow>
          <TableHead>Kunde</TableHead>
          <TableHead>Leistung</TableHead>
          <TableHead numeric>Betrag</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {QUOTES.map((quote) => (
          <TableRow key={quote.id}>
            <TableCell className="font-medium whitespace-nowrap text-fg">
              {quote.customer}
            </TableCell>
            <TableCell className="whitespace-nowrap">{quote.subject}</TableCell>
            <TableCell numeric>{euro.format(quote.amount)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * On a phone the table keeps its columns and scrolls sideways inside its own box. `min-w-*`
 * on the table says how narrow the columns may get. The edge fades where more columns wait;
 * the rule above stays whole.
 */
export const Narrow: Story = {
  parameters: {
    // The scrolling box is the control: its focus ring is drawn around the rule and the mask.
    visual: { viewport: { width: 390, height: 330 }, target: '[data-slot="table-scroll"]' },
  },
  render: () => <NarrowQuotes />,
};

/**
 * Scrolls the table's region to the middle, as a reader would; again whenever the region changes
 * its size (the fonts arrive, the window turns narrow), so it stays in the middle.
 */
function ScrolledToMiddle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const region = ref.current?.querySelector<HTMLElement>('[data-slot="table-scroll"]');
    if (!region) return;
    const observer = new ResizeObserver(() => {
      region.scrollLeft = (region.scrollWidth - region.clientWidth) / 2;
    });
    observer.observe(region);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref}>{children}</div>;
}

/** Scrolled to the middle, columns wait on both sides: both edges fade. */
export const Scrolled: Story = {
  parameters: { visual: { viewport: { width: 390, height: 330 } } },
  render: () => (
    <ScrolledToMiddle>
      <NarrowQuotes />
    </ScrolledToMiddle>
  ),
};

/**
 * As a test: the scrolling box is a named tab stop and no landmark, and a sort button turns its
 * column from descending to ascending and tells assistive tech so.
 */
export const Keyboard: Story = {
  render: () => <SortableQuotes />,
  play: async ({ canvas, userEvent, step }) => {
    const box = canvas.getByRole("group", { name: "Angebote" });
    const amount = canvas.getByRole("columnheader", { name: "Betrag" });
    const firstCustomer = () => canvas.getAllByRole("row")[1]!;

    await step("The box is the first tab stop, then the sort buttons", async () => {
      await expect(canvas.queryByRole("region")).toBeNull();
      await userEvent.tab();
      await expect(box).toHaveFocus();
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Kunde" })).toHaveFocus();
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Betrag" })).toHaveFocus();
    });

    await step("It starts sorted by amount, largest first", async () => {
      await expect(amount).toHaveAttribute("aria-sort", "descending");
      await expect(firstCustomer()).toHaveTextContent("Bäckerei Kornprobst");
    });

    await step("Enter turns the order around", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(amount).toHaveAttribute("aria-sort", "ascending");
      await expect(firstCustomer()).toHaveTextContent("Friseursalon Haarscharf");
    });
  },
};

const MODES = [
  {
    topic: "Wer das sevDesk-Token hält",
    bearer: "der Server",
    oauth: "der Client jedes Benutzers, verschlüsselt in den Tokens, die der Server ausstellt",
  },
  { topic: "Konten", bearer: "eines", oauth: "jedes Konto, das der Server freigibt" },
  {
    topic: "Zugriff entziehen",
    bearer: "das Geheimnis ändern",
    oauth: "je Verbindung, je Konto oder alles auf einmal",
  },
];

function Modes() {
  return (
    <Table aria-label="Bearer oder OAuth" content="text" stack>
      <TableHeader>
        <TableRow>
          <TableHead hideLabel>Frage</TableHead>
          <TableHead>bearer</TableHead>
          <TableHead>oauth</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {MODES.map((row) => (
          <TableRow key={row.topic}>
            <TableCell className="font-medium text-fg">{row.topic}</TableCell>
            <TableCell label="bearer">{row.bearer}</TableCell>
            <TableCell label="oauth">{row.oauth}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * A table of sentences (`content="text"`): every cell starts at the top of its row, so a short
 * answer stands beside the first line of a long one.
 */
export const Text: Story = {
  render: () => <Modes />,
  parameters: { visual: { viewport: { width: 760, height: 330 } } },
};

/**
 * The same table on a phone (`stack`): each row is a block under its first cell, and every
 * other cell is named by its column. It stays a table to assistive tech.
 */
export const Stacked: Story = {
  render: () => <Modes />,
  parameters: { visual: { viewport: { width: 390, height: 600 } } },
};

const LIST = FILES.slice(0, 6).sort((a, b) => a.name.localeCompare(b.name, "de"));

/**
 * A folder's files as a list whose rows come and go: one is added, one is taken away. With
 * `more`, others can be taken away too: a second one in the middle, the last, or three at once.
 * Without `card` the table stands under its heading on the page, opened by its rule.
 */
function ChangingFiles({
  bodyRef,
  onRowTransitionEnd,
  more = false,
  card = true,
}: {
  bodyRef?: Ref<HTMLTableSectionElement>;
  onRowTransitionEnd?: TransitionEventHandler<HTMLTableRowElement>;
  more?: boolean;
  card?: boolean;
}) {
  const [files, setFiles] = useState(LIST);
  const remove = (...ids: string[]) => setFiles((all) => all.filter(({ id }) => !ids.includes(id)));
  const table = (
    <Table aria-labelledby="dateien-liste">
      <TableHeader>
        <TableRow>
          <TableHead className="w-full">Name</TableHead>
          <TableHead numeric>Größe und Stand</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody live ref={bodyRef}>
        {files.map((file) => (
          <TableRow key={file.id} onTransitionEnd={onRowTransitionEnd}>
            <TableCell className="w-full max-w-0">
              <span className="flex min-w-0 items-center gap-2 font-medium text-fg">
                <FileKindSymbol kind={kindOf(file)} size={14} className="shrink-0 text-fg-muted" />
                <MiddleTruncate text={file.name} />
              </span>
            </TableCell>
            <TableCell numeric>{file.meta}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          data-step="add"
          onClick={() =>
            setFiles((all) =>
              all.some(({ id }) => id === ARRIVING.id)
                ? all
                : [...all, ARRIVING].sort((a, b) => a.name.localeCompare(b.name, "de")),
            )
          }
        >
          Hochladen
        </Button>
        <Button size="sm" variant="quiet" data-step="remove" onClick={() => remove("badge")}>
          badge_neu.webp löschen
        </Button>
        {more && (
          <>
            <Button
              size="sm"
              variant="quiet"
              data-step="remove-second"
              onClick={() => remove("hero")}
            >
              hero.webp löschen
            </Button>
            <Button
              size="sm"
              variant="quiet"
              data-step="remove-last"
              onClick={() => remove("thumbnail")}
            >
              thumbnail.webp löschen
            </Button>
            <Button
              size="sm"
              variant="quiet"
              data-step="remove-images"
              onClick={() => remove("badge", "hero", "thumbnail")}
            >
              Alle Bilder löschen
            </Button>
          </>
        )}
      </div>
      {card ? (
        <Card>
          <CardBar>
            <Heading level={2} size="label" id="dateien-liste">
              Dateien
            </Heading>
          </CardBar>
          {table}
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          <Heading level={2} size="label" id="dateien-liste">
            Dateien
          </Heading>
          {table}
        </div>
      )}
      <Paragraph size="sm" tone="muted">
        Gelöschte Dateien bleiben 30 Tage im Papierkorb.
      </Paragraph>
    </div>
  );
}

/**
 * Rows that come and go while the table is read (`TableBody live`): what is there on load
 * stands still; a row that joins fades in at its place and the rows below glide down; one that
 * is taken away fades and the rows below glide up into its place, while the card keeps its
 * height. Once they have arrived the card closes on `settle`, and the line under it moves up.
 */
export const Live: Story = {
  parameters: {
    visual: {
      viewport: { width: 760, height: 520 },
      motion: [
        { name: "join", click: '[data-step="add"]', frames: 8 },
        { name: "leave", click: '[data-step="remove"]', frames: 10 },
      ],
    },
  },
  render: () => <ChangingFiles />,
};

/**
 * Rows taken away in every order the card has to keep up with: the last one (nothing glides, the
 * card closes at once), three at once, a second one while the card still holds the room of the
 * first or is closing it, and a row that joins while it closes and takes the room.
 */
export const LiveTakenAway: Story = {
  name: "Live, rows taken away",
  parameters: {
    visual: {
      viewport: { width: 760, height: 560 },
      motion: [
        { name: "last", click: '[data-step="remove-last"]', frames: 8 },
        { name: "several", click: '[data-step="remove-images"]', frames: 10 },
        {
          name: "second while held",
          click: '[data-step="remove"]',
          then: { click: '[data-step="remove-second"]', at: 400 },
          frames: 12,
        },
        {
          name: "second while closing",
          click: '[data-step="remove"]',
          then: { click: '[data-step="remove-second"]', at: 600 },
          frames: 12,
        },
        {
          name: "join while closing",
          click: '[data-step="remove"]',
          then: { click: '[data-step="add"]', at: 560 },
          frames: 12,
        },
      ],
    },
  },
  render: () => <ChangingFiles more />,
};

/**
 * A live table outside a card, opened by its rule: the box it scrolls in keeps its height
 * while the rows glide up, as a card does, and the line under the last row glides with it.
 */
export const LiveOutsideCard: Story = {
  name: "Live, outside a card",
  parameters: {
    visual: {
      viewport: { width: 760, height: 520 },
      motion: [{ name: "leave", click: '[data-step="remove"]', frames: 10 }],
    },
  },
  render: () => <ChangingFiles card={false} />,
};

/**
 * As a test: a caller's `ref` on a live body gets the element and the rows below still glide
 * into the place of one that is taken away; a row's own `onTransitionEnd` is still called.
 */
export const LiveWithRef: Story = {
  name: "Live, with a ref",
  render: () => (
    <ChangingFiles
      bodyRef={(node) => {
        node?.setAttribute("data-held", "");
      }}
      onRowTransitionEnd={(event) => {
        event.currentTarget.dataset.ended = "";
      }}
    />
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    const body = canvasElement.querySelector<HTMLElement>('[data-slot="table-body"]')!;
    const gliding = () =>
      [...body.children]
        .flatMap((row) => row.getAnimations())
        .filter((animation) => (animation as CSSTransition).transitionProperty === "translate");

    await step("The caller's ref holds the body", async () => {
      await expect(body).toHaveAttribute("data-held");
      await waitFor(() => expect(body).toHaveAttribute("data-live"));
    });

    await step("A row is taken away: the rows below glide up into its place", async () => {
      const card = canvasElement.querySelector<HTMLElement>('[data-slot="table-container"]')!;
      const height = card.getBoundingClientRect().height;
      // Measured in the task that takes the faded row out, before anything is drawn: the card
      // keeps its height while the rows below glide up.
      const held: number[] = [];
      const watch = new MutationObserver(() => held.push(card.getBoundingClientRect().height));
      watch.observe(body, { childList: true });
      await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-step="remove"]')!);
      await waitFor(() => expect(held.length).toBeGreaterThan(0), { timeout: 3000 });
      watch.disconnect();
      await expect(Math.abs((held[0] ?? 0) - height)).toBeLessThan(0.5);
      await waitFor(() => expect(gliding().length).toBeGreaterThan(0), { timeout: 3000 });
      // Once they have arrived, the card closes up to the rows that are left, and the table is
      // left as it was: no margin and no transition of the room's stay behind.
      await waitFor(() => expect(card.getBoundingClientRect().height).toBeLessThan(height - 20), {
        timeout: 3000,
      });
      const table = body.closest("table")!;
      await waitFor(
        async () => {
          await expect(table.style.marginBottom).toBe("");
          await expect(table.style.transition).toBe("");
        },
        { timeout: 3000 },
      );
    });

    await step("A row's own handler hears its transitions", async () => {
      await waitFor(() => expect(body.querySelector("[data-ended]")).not.toBeNull(), {
        timeout: 3000,
      });
    });
  },
};

/** When each quote was made: a column a phone has no room for. */
const MADE: Record<(typeof QUOTES)[number]["id"], string> = {
  "2026-0421": "21.11.2026",
  "2026-0418": "18.11.2026",
  "2026-0412": "12.11.2026",
  "2026-0397": "03.11.2026",
};

/**
 * The quotes with columns that leave where there is no room: the subject below a box of 36rem
 * (`@xl`), the state below 28rem (`@md`), the date on a phone (`sm`). The customer and the
 * amount always stay, and the quote's number stands under the customer.
 */
function FoldingQuotes({
  id,
  title,
  className,
  tableClassName,
}: {
  id: string;
  title: string;
  className?: string;
  tableClassName?: string;
}) {
  return (
    <Card className={className} data-width={id}>
      <CardBar>
        <Heading level={2} size="label" id={id}>
          {title}
        </Heading>
      </CardBar>
      <Table aria-labelledby={id} className={tableClassName}>
        <TableHeader>
          <TableRow>
            <TableHead className="w-full">Kunde</TableHead>
            <TableHead showFrom="@xl">Leistung</TableHead>
            <TableHead showFrom="sm">Erstellt</TableHead>
            <TableHead showFrom="@md">Status</TableHead>
            <TableHead numeric>Betrag</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {QUOTES.slice(0, 3).map((quote) => (
            <TableRow key={quote.id}>
              <TableCell className="w-full max-w-0">
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-medium text-fg">{quote.customer}</span>
                  <span className="text-sm text-fg-muted tabular-nums">{quote.id}</span>
                </div>
              </TableCell>
              <TableCell showFrom="@xl" nowrap>
                {quote.subject}
              </TableCell>
              <TableCell showFrom="sm" nowrap className="tabular-nums">
                {MADE[quote.id]}
              </TableCell>
              <TableCell showFrom="@md">
                <Badge tone={quote.state[1]} dot>
                  {quote.state[0]}
                </Badge>
              </TableCell>
              <TableCell numeric>{euro.format(quote.amount)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function FoldingBoard() {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <FoldingQuotes id="falten-breit" title="Auf der ganzen Seite" />
      <FoldingQuotes id="falten-mittel" title="Neben einem Bereich" className="max-w-[520px]" />
      <FoldingQuotes id="falten-schmal" title="In einer Spalte" className="max-w-[360px]" />
    </div>
  );
}

/**
 * A column that matters less leaves where there is no room for it (`showFrom`). The same table
 * in three cards: at full width every column shows; beside a pane (520px) the subject leaves
 * (`@xl`); in a narrow column (360px) the state as well (`@md`). The table's box is the size
 * container, so the page wraps nothing. The date goes by the screen (`sm`) and stays here.
 */
export const ShowFrom: Story = {
  parameters: { visual: { viewport: { width: 760, height: 860 } } },
  render: () => <FoldingBoard />,
};

/**
 * The same cards on a phone: every card is as narrow as the screen, so each keeps the customer
 * and the amount, and the date has left with the screen (`sm`). Nothing scrolls sideways.
 */
export const ShowFromPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 860 } } },
  render: () => <FoldingBoard />,
};

/** The quotes' table while it loads, with the same columns, which leave as the loaded ones do. */
function FoldingSkeleton({ className }: { className?: string }) {
  return (
    <Card className={className}>
      <TableSkeleton>
        <TableHeader>
          <TableRow>
            <TableHead className="w-full">Kunde</TableHead>
            <TableHead showFrom="@xl">Leistung</TableHead>
            <TableHead showFrom="sm">Erstellt</TableHead>
            <TableHead showFrom="@md">Status</TableHead>
            <TableHead numeric>Betrag</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {["w-44", "w-36", "w-52"].map((width) => (
            <TableRow key={width}>
              <TableCell className="w-full max-w-0">
                <span className="flex min-w-0 flex-col">
                  <Skeleton className={`text-control ${width}`} />
                  <Skeleton className="w-20 text-sm" />
                </span>
              </TableCell>
              <TableCell showFrom="@xl">
                <Skeleton className="w-40" />
              </TableCell>
              <TableCell showFrom="sm">
                <Skeleton className="w-20" />
              </TableCell>
              <TableCell showFrom="@md">
                <Skeleton className="w-20" />
              </TableCell>
              <TableCell numeric>
                <Skeleton className="ml-auto w-20" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </TableSkeleton>
    </Card>
  );
}

/**
 * Loading, the columns leave as they will when the rows arrive: all of them at full width, the
 * subject and the state in a narrow card. Nothing jumps when the table takes the skeleton's
 * place.
 */
export const ShowFromLoading: Story = {
  parameters: { visual: { viewport: { width: 760, height: 520 }, motion: [] } },
  render: () => (
    <SkeletonGroup label="Die Angebote werden geladen." className="w-full max-w-3xl">
      <div className="flex flex-col gap-6">
        <FoldingSkeleton />
        <FoldingSkeleton className="max-w-[360px]" />
      </div>
    </SkeletonGroup>
  ),
};

/**
 * As a test: an `@…` column measures the table's box, not the table. A table held wider than
 * its narrow card (`min-w-[40rem]`, it scrolls) still lets the state go, and the wide card keeps
 * it.
 */
export const ShowFromMeasuresTheBox: Story = {
  render: () => (
    <div className="flex w-[760px] flex-col gap-6">
      <FoldingQuotes id="messen-breit" title="Breit" />
      <FoldingQuotes
        id="messen-schmal"
        title="Schmal"
        className="w-[360px]"
        tableClassName="min-w-[40rem]"
      />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const shown = (width: string, column: string) => {
      const head = [
        ...canvasElement.querySelectorAll<HTMLElement>(
          `[data-width="${width}"] [data-slot="table-head"]`,
        ),
      ].find((cell) => cell.textContent === column);
      if (!head) throw new Error(`no column "${column}" in "${width}"`);
      return getComputedStyle(head).display !== "none";
    };
    await step("the wide card shows every column of its box", async () => {
      await expect(shown("messen-breit", "Leistung")).toBe(true);
      await expect(shown("messen-breit", "Status")).toBe(true);
    });
    await step("the narrow card lets them go, though its table is wider", async () => {
      const table = canvasElement.querySelector<HTMLElement>(
        '[data-width="messen-schmal"] [data-slot="table"]',
      );
      await expect(table?.offsetWidth).toBeGreaterThan(600);
      await expect(shown("messen-schmal", "Leistung")).toBe(false);
      await expect(shown("messen-schmal", "Status")).toBe(false);
      await expect(shown("messen-schmal", "Kunde")).toBe(true);
    });
  },
};

type PageOrder = "besuche" | "anfragen" | "woche";

const PAGES = [
  { seite: "Bestellformular für Holzarbeiten", besuche: 1284, anfragen: 96, woche: 0.12 },
  { seite: "Terminvereinbarung", besuche: 912, anfragen: 41, woche: -0.03 },
  { seite: "Öffnungszeiten und Anfahrt", besuche: 640, anfragen: 12, woche: 0.01 },
  { seite: "Geschwindigkeitsmessung", besuche: 305, anfragen: 0, woche: -0.08 },
  { seite: "Datenschutzerklärung", besuche: 88, anfragen: 2, woche: 0 },
];

const share = new Intl.NumberFormat("de-DE", { style: "percent", signDisplay: "exceptZero" });
const whole = new Intl.NumberFormat("de-DE");

/** Four columns in a card: a page's name and three figures, two of which sort (`allSort`: all). */
function PageTable({
  id,
  title,
  className,
  density,
  pages = PAGES,
  allSort = false,
}: {
  id: string;
  title: string;
  className?: string;
  density?: "regular" | "pane";
  pages?: typeof PAGES;
  allSort?: boolean;
}) {
  const [order, setOrder] = useState<PageOrder>("besuche");
  const headings = { besuche: "Besuche", anfragen: "Neue Anfragen", woche: "Seit letzter Woche" };
  return (
    // `lang` stands in for the page's own `<html lang>`, so a very long word is hyphenated.
    <Card className={className} data-width={id} lang="de">
      <CardBar>
        <Heading level={2} size="label" id={id}>
          {title}
        </Heading>
      </CardBar>
      <Table aria-labelledby={id} density={density}>
        <TableHeader>
          <TableRow>
            <TableHead className="w-full">Seite</TableHead>
            {(["besuche", "anfragen", "woche"] as const).map((key) =>
              key === "woche" && !allSort ? (
                <TableHead key={key} numeric>
                  {headings[key]}
                </TableHead>
              ) : (
                <TableHead key={key} numeric sort={order === key ? "descending" : "none"}>
                  <TableSortButton
                    direction={order === key ? "descending" : undefined}
                    onClick={() => setOrder(key)}
                  >
                    {headings[key]}
                  </TableSortButton>
                </TableHead>
              ),
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {pages
            .toSorted((a, b) => b[order] - a[order])
            .map((page) => (
              <TableRow key={page.seite} interactive>
                <TableCell className="font-medium text-fg">{page.seite}</TableCell>
                <TableCell numeric>{whole.format(page.besuche)}</TableCell>
                <TableCell numeric>{whole.format(page.anfragen)}</TableCell>
                <TableCell numeric>{share.format(page.woche)}</TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </Card>
  );
}

/**
 * Four columns in a pane: `density="pane"` sets the cells closer and lets the headings wrap, so all
 * of them stand in 340px. Beside it the regular rhythm, which scrolls there.
 */
export const Pane: Story = {
  parameters: {
    visual: {
      viewport: { width: 760, height: 470 },
      target: '[data-width="spalte-eng"] [data-slot="table-sort-button"]',
    },
  },
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      <PageTable id="spalte-eng" title="Eng" density="pane" className="w-[340px]" />
      <PageTable id="spalte-sonst" title="Sonst" className="w-[340px]" />
    </div>
  ),
};

/** The same table with room: from 36rem on `density="pane"` is the regular rhythm. */
export const PaneWithRoom: Story = {
  name: "Pane, with room",
  parameters: { visual: { viewport: { width: 1280, height: 320 } } },
  render: () => (
    <PageTable id="spalte-breit" title="Meistbesuchte Seiten" density="pane" className="w-full" />
  ),
};

/** Outside a card, and sentences instead of figures: the closer rhythm on both. */
export const PaneWithoutCard: Story = {
  name: "Pane, without a card",
  parameters: { visual: { viewport: { width: 420, height: 340 } } },
  render: () => (
    <div className="flex w-[360px] flex-col gap-8">
      <Table aria-label="Rechnungen" density="pane">
        <TableHeader>
          <TableRow>
            <TableHead>Nummer</TableHead>
            <TableHead>Stand</TableHead>
            <TableHead numeric>Betrag</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow selected>
            <TableCell nowrap>2026-0107</TableCell>
            <TableCell>
              <Badge tone="success" dot>
                Bezahlt
              </Badge>
            </TableCell>
            <TableCell numeric>{euro.format(1280)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell nowrap>2026-0112</TableCell>
            <TableCell>
              <Badge tone="danger" dot>
                Überfällig
              </Badge>
            </TableCell>
            <TableCell numeric>{euro.format(640.5)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <Table aria-label="Begriffe" content="text" density="pane">
        <TableHeader>
          <TableRow>
            <TableHead>Begriff</TableHead>
            <TableHead>Was er sagt</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium text-fg">Absprungrate</TableCell>
            <TableCell>Wer nach der ersten Seite wieder geht.</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium text-fg">Verweildauer</TableCell>
            <TableCell>Wie lange jemand auf einer Seite bleibt, im Mittel aller Besuche.</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  ),
};

// No word here is so long that it depends on the browser's hyphenation.
const SHORT_PAGES = [
  { seite: "Kontakt und Anfahrt", besuche: 1284, anfragen: 12, woche: 0.12 },
  { seite: "Preise und Leistungen", besuche: 640, anfragen: 41, woche: -0.03 },
];

/** The widths at which every column sorts: a pane's own, and where a row of two cards ends up. */
const PANES = [340, 460, 560, 575] as const;

/**
 * As a test: from 340px up nothing is left to scroll to, the headings wrap and end on one line, the
 * words of a column of figures end where its figures do whatever sorts, a sort button is never lower
 * than a small control and keeps its finger's 44px; with room the table is the regular one.
 */
export const PaneMeasured: Story = {
  name: "Pane, measured",
  render: () => (
    <div className="flex flex-col gap-6" data-pointer="coarse">
      <PageTable
        id="gemessen-eng"
        title="Eng"
        density="pane"
        pages={SHORT_PAGES}
        className="w-[340px]"
      />
      {PANES.map((width) => (
        <div key={width} style={{ width }}>
          <PageTable
            id={`gemessen-${width}`}
            title={`Alle sortieren, ${width}px`}
            density="pane"
            pages={SHORT_PAGES}
            allSort
          />
        </div>
      ))}
      <PageTable
        id="gemessen-pane"
        title="Mit Platz"
        density="pane"
        pages={SHORT_PAGES}
        className="w-[640px]"
      />
      <PageTable id="gemessen-sonst" title="Sonst" pages={SHORT_PAGES} className="w-[640px]" />
    </div>
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    const all = (width: string, slot: string) => [
      ...canvasElement.querySelectorAll<HTMLElement>(
        `[data-width="${width}"] [data-slot="${slot}"]`,
      ),
    ];
    /** The lines of a heading's words, or of a cell's text. */
    const linesOf = (cell: HTMLElement) => {
      const words = document.createRange();
      words.selectNodeContents(cell.querySelector("button")?.firstChild ?? cell);
      return [...words.getClientRects()];
    };
    const panes = ["gemessen-eng", ...PANES.map((width) => `gemessen-${width}`)];
    await step("every column stands in the pane, however wide it is", async () => {
      for (const pane of panes) {
        const [box] = all(pane, "table-scroll");
        await expect(`${pane}: ${box!.scrollWidth - box!.clientWidth}`).toBe(`${pane}: 0`);
      }
      const [name] = all("gemessen-eng", "table-cell");
      await expect(name!.clientWidth).toBeGreaterThan(110);
    });
    await step("the headings wrap, and their last lines are one line", async () => {
      const ends = all("gemessen-eng", "table-head").map((head) => {
        const lines = linesOf(head);
        return { lines: lines.length, bottom: Math.round(lines.at(-1)!.bottom) };
      });
      await expect(ends.map(({ lines }) => lines)).toEqual([1, 1, 2, 3]);
      await expect(Math.max(...ends.map(({ bottom }) => bottom))).toBeLessThanOrEqual(
        Math.min(...ends.map(({ bottom }) => bottom)) + 1,
      );
    });
    await step("words end where their figures do, and no width follows the order", async () => {
      for (const pane of panes) {
        const widths = () =>
          all(pane, "table-head").map((head) => head.getBoundingClientRect().width);
        const before = widths();
        for (const button of all(pane, "table-sort-button")) {
          await userEvent.click(button);
          const figures = all(pane, "table-cell").slice(1, 4);
          for (const [index, head] of all(pane, "table-head").slice(1).entries()) {
            const words = Math.max(...linesOf(head).map(({ right }) => right));
            const [figure] = linesOf(figures[index]!);
            await expect(Math.abs(words - figure!.right)).toBeLessThan(0.6);
          }
          await expect(widths()).toEqual(before);
        }
        await userEvent.click(all(pane, "table-sort-button")[0]!);
      }
    });
    await step("a sort button keeps its size and its target", async () => {
      for (const button of all("gemessen-eng", "table-sort-button")) {
        await expect(button.offsetHeight).toBeGreaterThanOrEqual(26);
        const target = getComputedStyle(button, "::after");
        await expect(parseFloat(target.height)).toBeGreaterThanOrEqual(44);
        await expect(parseFloat(target.width)).toBeGreaterThanOrEqual(44);
      }
      await userEvent.click(all("gemessen-eng", "table-sort-button")[1]!);
      await expect(all("gemessen-eng", "table-head")[2]).toHaveAttribute("aria-sort", "descending");
      await userEvent.click(all("gemessen-eng", "table-sort-button")[0]!);
    });
    await step("with room it is the regular table", async () => {
      const sizes = (width: string) =>
        [...all(width, "table-head"), ...all(width, "table-cell")].map((cell) => {
          const { width: across, height } = cell.getBoundingClientRect();
          return `${across} ${height} ${getComputedStyle(cell).whiteSpace}`;
        });
      await expect(sizes("gemessen-pane")).toEqual(sizes("gemessen-sonst"));
    });
  },
};
