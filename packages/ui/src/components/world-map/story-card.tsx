import type { ReactNode } from "react";

import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";

import type { WorldMapCountry } from "./types";
import { WorldMap, type WorldMapProps } from "./world-map";

/** What the stories count, and how they write money. */
export const people = { one: "Besucher", other: "Besucher" };
export const euro: Intl.NumberFormatOptions = { style: "currency", currency: "EUR" };

/** A card with its name and what it covers in the bar, as a dashboard sets it. */
export function InCard({
  title = "Besucher nach Land",
  note = "November 2026",
  className = "w-[54rem] max-w-full",
  children,
}: {
  title?: string;
  note?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={className}>
      <CardBar>
        <Heading level={2} size="label">
          {title}
        </Heading>
        <span className="text-sm text-fg-muted">{note}</span>
      </CardBar>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** The visitors of a month on the map; everything else as a caller sets it. */
export function Visitors({
  data,
  ...props
}: Partial<WorldMapProps> & { data: readonly WorldMapCountry[] }) {
  return (
    <WorldMap label="Besucher nach Land, November 2026" data={data} unit={people} {...props} />
  );
}
