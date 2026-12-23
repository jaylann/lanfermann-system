import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card, CardBar, CardFooter } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { Link } from "@/components/link/link";
import { Sparkline } from "@/components/sparkline/sparkline";
import { entries, type Entry, hardest, type Sums, sumsOf } from "@/components/sparkline/story-data";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table/table";
import type { UsualColors } from "@/internal/chart/usual";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

const meta = {
  title: "Patterns/What stood out",
  parameters: { layout: "padded", visual: { viewport: { width: 720, height: 780 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/**
 * The tone of the figure is that of its curve, written out as an app writes it. The sign says the
 * direction without it.
 */
const toneOf = (extra: number, colors: UsualColors) => {
  if (extra === 0) return "text-fg-muted";
  if (extra < 0) return "text-danger";
  return colors === "accent" ? "text-accent" : "text-success";
};

/** With the typographic minus, and never a bare nought, which would read as nobody at all. */
const signed = (extra: number) =>
  extra === 0 ? "±0" : formatNumber(extra, { signDisplay: "exceptZero" }).replace("-", "−");

/** How many more or fewer than usual; what was counted where nobody knows what is usual. */
function figureOf({ counted, usual }: Sums, colors: UsualColors) {
  if (counted === null) return { text: "", tone: "", against: "nicht gezählt" };
  if (usual === null) {
    return { text: formatNumber(counted), tone: "text-fg", against: "kein Vergleich" };
  }
  return {
    text: signed(counted - usual),
    tone: toneOf(counted - usual, colors),
    against: `üblich ${formatNumber(usual)}`,
  };
}

/**
 * A row for each time something stood out: the shape it had, what was going on, and how much it
 * was with what is usual for the same days under it. Each curve has a height of its own, so the
 * two figures are what tells one row from another. The whole row is the link.
 */
function StoodOutRow({ entry, colors }: { entry: Entry; colors: UsualColors }) {
  const sums = sumsOf(entry);
  const { text, tone, against } = figureOf(sums, colors);
  return (
    <TableRow interactive>
      <TableCell className="w-0">
        {/* 37px and not 36: a row of text is an odd number high with its line, so the middle of an
            odd one is a whole pixel, and the usual level a sharp line. */}
        <Sparkline
          data={entry.data}
          usual={entry.usual}
          stretch={entry.stretch}
          incomplete={entry.counting ? { last: entry.counting } : false}
          colors={colors}
          height={37}
          className="w-26"
        />
      </TableCell>
      <TableCell>
        <span className="flex flex-col">
          <Link
            href="#"
            variant="row"
            className={cn(
              "self-start overflow-visible leading-6 text-pretty wrap-anywhere",
              entry.title === null && "text-fg-muted",
            )}
          >
            {entry.title ?? "Nichts vermerkt"}
          </Link>
          <span className="text-sm leading-5 text-pretty text-fg-muted">
            {entry.days}
            {text === "" && <span className="sm:hidden">, {against}</span>}
            {text !== "" && sums.missing > 0 && `, ${sums.missing} Tage nicht gezählt`}
            {entry.counting && ", wird noch gezählt"}
          </span>
          {/* A phone has no room for a third column: the figure ends the row's text there. */}
          {text !== "" && (
            <span className="text-sm leading-5 text-fg-muted sm:hidden">
              <span className={cn("font-medium", tone)}>{text} Besuche</span>, {against}
            </span>
          )}
        </span>
      </TableCell>
      <TableCell numeric showFrom="sm">
        <span className="flex flex-col items-end">
          <span className={cn("min-h-6 text-lg leading-6 font-medium", tone)}>{text}</span>
          <span className="text-sm leading-5 text-fg-muted">{against}</span>
        </span>
      </TableCell>
    </TableRow>
  );
}

function StoodOut({ rows, colors = "status" }: { rows: readonly Entry[]; colors?: UsualColors }) {
  return (
    <Card className="w-[42rem] max-w-full">
      <CardBar>
        <Heading level={3} size="label" id="stood-out">
          Was auf der Website herausstach
        </Heading>
      </CardBar>
      <Table aria-labelledby="stood-out">
        <TableHeader>
          <TableRow>
            <TableHead>Verlauf, 21 Tage</TableHead>
            <TableHead>Anlass</TableHead>
            <TableHead numeric showFrom="sm">
              Besuche
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((entry) => (
            <StoodOutRow key={entry.key} entry={entry} colors={colors} />
          ))}
        </TableBody>
      </Table>
      <CardFooter className="px-5 text-pretty">
        Die gerade Linie ist das Übliche, volle Höhe das Doppelte, volle Tiefe null. Höhere Kurven
        sind verkleinert.
      </CardFooter>
    </Card>
  );
}

/** Ten times something stood out on a museum's website, newest first. */
export const Default: Story = { render: () => <StoodOut rows={entries} /> };

/** In the other set of colours, for a page that keeps to one hue. */
export const Accent: Story = {
  name: "In Indigo",
  parameters: { visual: { viewport: { width: 720, height: 480 } } },
  render: () => <StoodOut rows={entries.slice(0, 5)} colors="accent" />,
};

/** Nothing at all, nothing counted, one day alone, exactly as usual, nought as the usual. */
export const HardestData: Story = {
  name: "The hardest data",
  parameters: { visual: { viewport: { width: 720, height: 540 } } },
  render: () => <StoodOut rows={hardest} />,
};

/** On a phone the figure ends the text, and titles wrap: none is cut. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1260 } } },
  render: () => <StoodOut rows={entries} />,
};
