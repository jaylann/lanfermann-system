import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { MaskProvider } from "@/components/masked/mask-context";

import {
  everyCountry,
  partlyUnknown,
  revenue,
  smallCountries,
  visitors,
  visitorsWithShare,
} from "./story-data";
import type { WorldMapCountry } from "./types";
import { type Arrangement, WorldMapFigure } from "./world-map";

/** The switch for the pick (#532): where the country being read is named. Goes with the pick. */
type Args = { arrangement: Arrangement; data: string; links: boolean; masked: boolean };

const euro: Intl.NumberFormatOptions = { style: "currency", currency: "EUR" };
const people = { one: "Besucher", other: "Besucher" };
const figures: Record<
  string,
  { title: string; data: readonly WorldMapCountry[]; format?: Intl.NumberFormatOptions }
> = {
  visitors: { title: "Besucher nach Land", data: visitorsWithShare },
  revenue: { title: "Umsatz nach Land", data: revenue, format: euro },
  every: { title: "Besucher nach Land", data: everyCountry },
  small: { title: "Besucher nach Land", data: smallCountries },
  one: { title: "Besucher nach Land", data: [{ code: "MT", value: 12 }] },
  unknown: { title: "Besucher nach Land", data: partlyUnknown },
  none: { title: "Besucher nach Land", data: visitors.map((each) => ({ ...each, value: 0 })) },
};

const meta = {
  title: "Lab/WorldMap",
  tags: ["visual-skip"],
  argTypes: {
    arrangement: { control: "radio", options: ["line", "sheet", "list"] },
    data: { control: "select", options: Object.keys(figures) },
  },
  args: { arrangement: "line", data: "visitors", links: false, masked: false },
  parameters: { layout: "padded" },
  render: ({ arrangement, data, links, masked }) => {
    const figure = figures[data] ?? figures.visitors;
    if (!figure) return <></>;
    return (
      <MaskProvider masked={masked}>
        <Card className="w-[54rem] max-w-full">
          <CardBar>
            <Heading level={2} size="label">
              {figure.title}
            </Heading>
            <span className="text-sm text-fg-muted">November 2026</span>
          </CardBar>
          <CardContent>
            <WorldMapFigure
              arrangement={arrangement}
              label={`${figure.title}, November 2026`}
              data={
                links
                  ? figure.data.map((each) => ({ ...each, href: `#land-${each.code}` }))
                  : figure.data
              }
              unit={figure.format ? undefined : people}
              format={figure.format}
            />
          </CardContent>
        </Card>
      </MaskProvider>
    );
  },
} satisfies Meta<Args>;

export default meta;

export const Arrangements: StoryObj<Args> = {};
