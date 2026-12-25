import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { Badge } from "@/components/badge/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/card/card";
import { Code } from "@/components/code/code";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table/table";
import { Text } from "@/components/text/text";

import { Link } from "./link";

const meta = {
  title: "Components/Link",
  component: Link,
  args: { href: "#angebote", children: "Alle Angebote ansehen" },
  parameters: {
    visual: { viewport: { width: 440, height: 110 }, target: '[data-slot="link"]' },
  },
} satisfies Meta<typeof Link>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Indigo and underlined: a link is recognisable without its colour too. */
export const Default: Story = {};

/**
 * Inside muted text the link takes the colour around it and keeps only the underline, so a
 * helper line stays a helper line.
 */
export const Quiet: Story = {
  render: () => (
    <Text tone="muted" className="text-sm">
      Mit dem Absenden stimmen Sie den{" "}
      <Link variant="quiet" href="#agb">
        Geschäftsbedingungen
      </Link>{" "}
      zu.
    </Text>
  ),
};

const QUOTES = [
  { id: "2026-0421", name: "Schreinerei Mustermann: Website, Google-Profil und Werkstattfotos" },
  { id: "2026-0418", name: "Bäckerei Kornprobst: Bestellformular für Torten zum Abholen" },
  { id: "2026-0412", name: "Café Lindner: Speisekarte" },
  { id: "2026-0397", name: "Elektro Wagner: Website mit monatlicher Pflege und Notdienst" },
] as const;

/**
 * A row's name (`variant="row"`): in the text colour, underlined only under the pointer or the
 * keyboard, so the column stays calm. A name longer than its cell is cut with an ellipsis.
 */
export const Row: Story = {
  parameters: {
    visual: {
      viewport: { width: 440, height: 260 },
      target: '[data-slot="link"][data-variant="row"]',
    },
  },
  render: () => (
    <Table aria-label="Angebote" containerClassName="w-96">
      <TableHeader>
        <TableRow>
          <TableHead className="w-full">Angebot</TableHead>
          <TableHead>Nummer</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {QUOTES.map((quote) => (
          <TableRow key={quote.id} interactive>
            <TableCell className="w-full max-w-0">
              <Link variant="row" href={`#angebot-${quote.id}`} className="font-medium">
                {quote.name}
              </Link>
            </TableCell>
            <TableCell className="font-mono text-sm">{quote.id}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

/** In running text. The words say where it leads. */
export const InText: Story = {
  parameters: { visual: { viewport: { width: 440, height: 170 } } },
  render: () => (
    <Text className="w-96">
      Ihr Angebot gilt bis zum 30. November. Sie können es jederzeit in den{" "}
      <Link href="#einstellungen">Einstellungen Ihres Betriebs</Link> anpassen oder{" "}
      <Link href="#kontakt">mit uns sprechen</Link>.
    </Text>
  ),
};

/**
 * A link that leaves the site: it opens in a new tab, and an arrow that points out stands after
 * its last word. Under the pointer the arrow moves a pixel on its way out and seats back.
 */
export const External: Story = {
  parameters: {
    visual: { motion: [{ name: "point", hover: '[data-slot="link"]', frames: 6 }] },
  },
  args: { href: "https://github.com/jaylann/lanfermann-system", external: true },
  render: (args) => <Link {...args}>Repository auf GitHub</Link>,
};

/** In running text the arrow stays with the link's last word when the line breaks. */
export const ExternalInText: Story = {
  parameters: { visual: { viewport: { width: 440, height: 200 } } },
  render: () => (
    <div className="flex w-96 flex-col gap-3">
      <Text>
        Die Domain liegt bei{" "}
        <Link external href="https://example.com/registrar">
          Ihrem Registrar
        </Link>
        , die Abrechnung läuft über das{" "}
        <Link external href="https://example.com/dashboard">
          Dashboard des Zahlungsdienstes
        </Link>
        .
      </Text>
      <Text tone="muted" className="text-sm">
        Der Quelltext steht im{" "}
        <Link external variant="quiet" href="https://github.com/jaylann/lanfermann-system">
          Repository auf GitHub
        </Link>
        .
      </Text>
    </div>
  ),
};

const SENTENCES = [
  <>
    Die Domain liegt seit dem Umzug bei einem anderen Anbieter, die Abrechnung läuft über das{" "}
    <Link external href="https://example.com/dashboard">
      Dashboard des Zahlungsdienstes
    </Link>
    , und alles Weitere steht in den Unterlagen.
  </>,
  <>
    Die Abrechnung läuft über das{" "}
    <Link external href="https://example.com/dashboard">
      Dashboard des Zahlungsdienstes
    </Link>
    , und alles Weitere steht in den Unterlagen.
  </>,
  <>
    Den Quelltext finden Sie im{" "}
    <Link external variant="quiet" href="https://example.com/code">
      Repository Ihrer Website
    </Link>{" "}
    und die Anleitung daneben.
  </>,
  <>
    Eingetragen wird die Adresse beim Registrar unter{" "}
    <Link external href="https://example.com/records">
      Einträge vom Typ <Code>CNAME</Code>
    </Link>
    , danach dauert es bis zu einem Tag.
  </>,
  <>
    Alle Termine und Ansprechpartner stehen auf der{" "}
    <Link external href="https://example.com/messe">
      Handwerks-Messe/Aussteller-Übersicht
    </Link>
    .
  </>,
  // Ends in a hyphen, after which a line may break.
  <>
    Der Befehl nimmt die Angabe{" "}
    <Link external href="https://example.com/befehl">
      Vorsilbe <Code>angebot-</Code>
    </Link>
  </>,
];

/** A word longer than its line, which is cut where the line ends. */
const LONG_WORD = (
  <>
    Die Rechnungen liegen unter{" "}
    <Link external href="https://example.com/kundenbereich">
      https://example.com/kundenbereich/schreinerei/rechnungen/november/uebersicht
    </Link>
  </>
);

/**
 * Columns in which the last word just ends the line and the arrow has no room behind it: the word
 * goes to the next line with it. A word that is cut gives it its last letters.
 */
export const ExternalAtLineEnd: Story = {
  parameters: { visual: { viewport: { width: 440, height: 480 } } },
  render: () => (
    <div className="flex flex-col gap-4">
      <Text className="w-[233px]">{SENTENCES[1]}</Text>
      <Text tone="muted" className="w-[365px]">
        {SENTENCES[2]}
      </Text>
      <Text className="w-[286px]">{SENTENCES[3]}</Text>
      <Text className="w-[294px] wrap-anywhere">{LONG_WORD}</Text>
    </div>
  ),
};

/**
 * As a test: in a column of any width from 200 to 700px the arrow stands on the line of the
 * link's last letter, and nothing of it (the words for assistive tech either) makes the column
 * scroll sideways.
 */
export const ExternalAtAnyWidth: Story = {
  render: () => (
    <div data-testid="column" className="w-[700px]">
      {SENTENCES.map((sentence, index) => (
        <Text key={index} className="relative overflow-x-auto">
          {sentence}
        </Text>
      ))}
      <Text className="relative overflow-x-auto text-end">{SENTENCES[0]}</Text>
      <Text className="wrap-anywhere">{LONG_WORD}</Text>
      <Text>
        Der Stand der Technik:{" "}
        <Link external className="whitespace-nowrap" href="https://example.com/status">
          Status <Badge>In Betrieb</Badge>
        </Link>
      </Text>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready;
    const column = canvas.getByTestId("column");
    const links = [...canvasElement.querySelectorAll('[data-slot="link"]')].map((link) => {
      const arrow = link.querySelector('[data-slot="link-external-arrow"]')!;
      let last = link.querySelector('[data-slot="link-external"]')!.previousSibling!;
      while (last.lastChild) last = last.lastChild;
      const letter = document.createRange();
      letter.setStart(last, last.textContent!.length - 1);
      letter.setEnd(last, last.textContent!.length);
      return { arrow, letter };
    });
    const scrollers = [...canvasElement.querySelectorAll(".overflow-x-auto")];
    const alone: string[] = [];
    const scrolls: string[] = [];
    for (let width = 200; width <= 700; width++) {
      column.style.width = `${width}px`;
      links.forEach(({ arrow, letter }, index) => {
        const { bottom } = letter.getBoundingClientRect();
        if (arrow.getBoundingClientRect().top >= bottom) alone.push(`link ${index} at ${width}px`);
      });
      scrollers.forEach((box, index) => {
        if (box.scrollWidth > box.clientWidth) scrolls.push(`text ${index} at ${width}px`);
      });
    }
    await expect(links).toHaveLength(9);
    await expect(alone).toEqual([]);
    await expect(scrolls).toEqual([]);
  },
};

/**
 * As a test: an external link opens a new tab without a referrer and says so to assistive tech;
 * a `target` of the caller's still wins.
 */
export const ExternalSemantics: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <Link external href="https://example.com/a">
        Statusseite
      </Link>
      <Link external target="_self" href="https://example.com/b">
        Im selben Tab
      </Link>
    </div>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: /^Statusseite\s*, öffnet in einem neuen Tab$/ });
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noreferrer");
    await expect(link.querySelector('[data-slot="link-external-arrow"]')).not.toBeNull();
    await expect(canvas.getByRole("link", { name: /Im selben Tab/ })).toHaveAttribute(
      "target",
      "_self",
    );
  },
};

/** At the end of a card, on the tinted footer strip. */
export const InCardFooter: Story = {
  parameters: { visual: { viewport: { width: 440, height: 250 } } },
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Bei Lanfermann anmelden.</CardTitle>
      </CardHeader>
      <CardContent>
        <Text tone="muted">Melden Sie sich an, um Ihre Angebote zu sehen.</Text>
      </CardContent>
      <CardFooter>
        Noch kein Konto?
        <Link href="#registrieren">Registrieren</Link>
      </CardFooter>
    </Card>
  ),
};

/** As a test: a link is in the tab order under its own words. */
export const Keyboard: Story = {
  play: async ({ canvas, userEvent }) => {
    const link = canvas.getByRole("link", { name: "Alle Angebote ansehen" });
    await userEvent.tab();
    await expect(link).toHaveFocus();
    await expect(link).toHaveAttribute("href", "#angebote");
  },
};
