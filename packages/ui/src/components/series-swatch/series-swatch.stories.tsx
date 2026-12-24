import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { Link } from "@/components/link/link";
import { SegmentedBar } from "@/components/segmented-bar/segmented-bar";
import type { SeriesColor } from "@/internal/chart/series-color";

import { SeriesSwatch } from "./series-swatch";

const meta = {
  title: "Components/SeriesSwatch",
  component: SeriesSwatch,
  args: { color: 1 },
  parameters: { layout: "padded", visual: { viewport: { width: 520, height: 330 } } },
} satisfies Meta<typeof SeriesSwatch>;

export default meta;
type Story = StoryObj<typeof meta>;

const requests: { name: string; value: number; color: SeriesColor; href: string }[] = [
  { name: "Beantwortet", value: 318, color: 2, href: "#beantwortet" },
  { name: "In Arbeit", value: 74, color: 1, href: "#in-arbeit" },
  { name: "Wartet auf Rückmeldung", value: 29, color: 5, href: "#wartet" },
  { name: "Ohne Zuordnung", value: 1, color: "muted", href: "#ohne-zuordnung" },
];

/**
 * A list the page writes itself beside a bar without a legend: how many instead of which share,
 * and each name leads to its requests. The squares are the ones the legend would draw.
 */
export const BesideABar: Story = {
  name: "Beside a bar",
  render: () => (
    <Card className="w-[28rem] max-w-full">
      <CardBar>
        <Heading level={2} size="label">
          Anfragen im November
        </Heading>
      </CardBar>
      <div className="flex flex-col gap-4 px-5 py-4">
        <SegmentedBar label="Anfragen nach Stand" data={requests} legend={false} />
        <ul className="flex flex-col divide-y divide-hairline text-control">
          {requests.map((request) => (
            <li key={request.name} className="flex items-center gap-2 py-2">
              <SeriesSwatch color={request.color} />
              <Link variant="row" href={request.href}>
                {request.name}
              </Link>
              <span className="ml-auto text-fg tabular-nums">{request.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  ),
};

const colours: { color: SeriesColor; name: string }[] = [
  { color: 1, name: "Erste Reihe" },
  { color: 2, name: "Zweite Reihe" },
  { color: 3, name: "Dritte Reihe" },
  { color: 4, name: "Vierte Reihe" },
  { color: 5, name: "Fünfte Reihe" },
  { color: 6, name: "Sechste Reihe" },
  { color: "muted", name: "Sonstige" },
];

/** The six series colours, and the grey of a remainder. */
export const Colours: Story = {
  parameters: { visual: { viewport: { width: 300, height: 260 } } },
  render: () => (
    <ul className="flex flex-col gap-2 text-sm text-fg-body">
      {colours.map(({ color, name }) => (
        <li key={name} className="flex items-center gap-2">
          <SeriesSwatch color={color} />
          {name}
        </li>
      ))}
    </ul>
  ),
};
