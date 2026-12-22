import type { Meta, StoryObj } from "@storybook/react-vite";

import { BarList } from "@/components/bar-list/bar-list";
import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";

import {
  everyCountry,
  partlyUnknown,
  revenue,
  smallCountries,
  visitors,
  visitorsFarApart,
  visitorsWithShare,
} from "./story-data";
import type { WorldMapCountry } from "./types";
import { countryName } from "./world";
import { WorldMap } from "./world-map";

/** Only to settle the look (#532): it goes before the part ships. */
type Args = { data: string; layout: "card" | "halves" | "thirds"; width: number };

const euro: Intl.NumberFormatOptions = { style: "currency", currency: "EUR" };
const people = { one: "Besucher", other: "Besucher" };
const figures: Record<
  string,
  { title: string; data: readonly WorldMapCountry[]; format?: Intl.NumberFormatOptions }
> = {
  visitors: { title: "Besucher nach Land", data: visitorsWithShare },
  spread: { title: "Besucher nach Land", data: visitorsFarApart },
  revenue: { title: "Umsatz nach Land", data: revenue, format: euro },
  every: { title: "Besucher nach Land", data: everyCountry },
  small: { title: "Besucher nach Land", data: smallCountries },
  one: { title: "Besucher nach Land", data: [{ code: "DE", value: 412, detail: "100 %" }] },
  tiny: { title: "Besucher nach Land", data: [{ code: "MT", value: 12 }] },
  unknown: { title: "Besucher nach Land", data: partlyUnknown },
  none: { title: "Besucher nach Land", data: visitors.map((each) => ({ ...each, value: 0 })) },
};

const meta = {
  title: "Lab/WorldMap",
  tags: ["visual-skip"],
  args: { data: "visitors", layout: "card", width: 816 },
  parameters: { layout: "padded" },
  render: ({ data, layout, width }) => {
    const figure = figures[data] ?? { title: "", data: [] };
    const map = (
      <Card className="max-w-full min-w-0" style={layout === "card" ? { width: width + 50 } : {}}>
        <CardBar>
          <Heading level={2} size="label">
            {figure.title}
          </Heading>
          <span className="text-sm text-fg-muted">November 2026</span>
        </CardBar>
        <CardContent>
          <WorldMap
            key={data}
            label={`${figure.title}, November 2026`}
            data={figure.data}
            unit={figure.format ? undefined : people}
            format={figure.format}
          />
        </CardContent>
      </Card>
    );
    if (layout === "card") return map;
    return (
      <div
        className={
          layout === "halves"
            ? "grid items-start gap-6 md:grid-cols-2"
            : "grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_24rem]"
        }
      >
        {map}
        <Card className="min-w-0">
          <CardBar>
            <Heading level={2} size="label">
              Länder
            </Heading>
            <span className="text-sm text-fg-muted">Besucher</span>
          </CardBar>
          <CardContent>
            <BarList
              aria-label="Länder nach Besuchern"
              data={figure.data.slice(0, 8).map(({ code, value }) => ({
                name: countryName(code, "de-DE"),
                value: value ?? 0,
              }))}
            />
          </CardContent>
        </Card>
      </div>
    );
  },
} satisfies Meta<Args>;

export default meta;

export const Look: StoryObj<Args> = {};
