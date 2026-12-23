import type { ReactNode } from "react";

import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { StatChange } from "@/components/stat/stat";

import type { FunnelDoor } from "./funnel-doors";
import type { FunnelStep } from "./funnel-steps";

// Sample figures of the `FunnelRiver` stories, all of them made up: an app with a website, whose
// impressions are a thousand times its purchases, and two doors that join at the downloads.

/** The card a river stands in, under its name. */
export function InCard({
  title,
  className = "w-[27rem] max-w-full",
  action,
  children,
}: {
  title: string;
  className?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className={className}>
      <CardBar>
        <Heading level={2} size="label">
          {title}
        </Heading>
        {action}
      </CardBar>
      <div className="px-5 py-5">{children}</div>
    </Card>
  );
}

/** A change against the period before, as the hub writes it. */
export function change(amount: number, unit = "\u202f%"): ReactNode {
  return (
    <StatChange
      render={<span />}
      trend={amount > 0 ? "up" : amount < 0 ? "down" : "flat"}
      tone={amount > 0 ? "positive" : amount < 0 ? "negative" : "neutral"}
    >
      {`${amount > 0 ? "+" : amount < 0 ? "\u2212" : "±"}${Math.abs(amount).toLocaleString("de-DE")}${unit}`}
    </StatChange>
  );
}
export const points = (amount: number) => change(amount, "\u00a0Pkt.");

const web: FunnelStep[] = [
  { key: "impressions", name: "Impressionen in der Suche", value: 512_000, change: change(24) },
  { key: "clicks", name: "Klicks aus der Suche", value: 5_240, change: change(11) },
  { key: "visits", name: "Besuche", value: 2_980, rate: false, change: change(9) },
  { key: "store-clicks", name: "Klicks zum App Store", value: 610, change: change(8) },
  { key: "page", name: "Aufrufe der Produktseite", value: 1_040, rate: false },
  { key: "downloads", name: "Downloads", value: 730, change: change(12) },
];
const store: FunnelStep[] = [
  { key: "impressions", name: "Impressionen im App Store", value: 21_600, change: change(19) },
  { key: "page", name: "Aufrufe der Produktseite", value: 3_180, change: change(14) },
  { key: "downloads", name: "Downloads", value: 2_460, change: change(-6) },
];
export const joined: FunnelStep[] = [
  { key: "downloads", name: "Alle Downloads", value: 3_260, change: change(-3) },
  { key: "activations", name: "Aktivierungen", value: 2_930, change: change(3) },
  { key: "purchases", name: "Käufe", value: 402, change: change(17) },
];

const from = (steps: readonly FunnelStep[], key: string) =>
  steps.slice(steps.findIndex((step) => step.key === key));

/** From the first impression on, as on a project's overview. */
export const overview: readonly FunnelDoor[] = [
  { key: "web", name: "Website", data: web },
  { key: "store", name: "App Store", data: store },
];
/** From the product page on, as on its page about uptake. */
export const path: readonly FunnelDoor[] = [
  {
    key: "web",
    name: "Website",
    data: from(web, "page").map((step, at) => (at === 0 ? { ...step, rate: undefined } : step)),
  },
  { key: "store", name: "App Store", data: from(store, "page") },
];
export const weakest = {
  door: "store",
  step: "downloads",
  note: "11\u202f% unter dem Üblichen",
} as const;

const by = (steps: readonly FunnelStep[], factors: readonly number[]): FunnelStep[] =>
  steps.map((step, index) => ({ ...step, value: Math.round(step.value * factors[index]!) }));
/** The 28 days before, which the period's button shows. */
export const overviewBefore: readonly FunnelDoor[] = [
  { ...overview[0]!, data: by(web, [0.8, 0.7, 1.3, 1.5, 1.7, 1.5]) },
  { ...overview[1]!, data: by(store, [0.9, 0.8, 0.62]) },
];
export const pathBefore: readonly FunnelDoor[] = [
  { ...path[0]!, data: by(path[0]!.data, [1.7, 1.5]) },
  { ...path[1]!, data: by(path[1]!.data, [0.8, 0.62]) },
];
export const joinedBefore = by(joined, [0.82, 0.7, 1.6]);

/** A desktop app without doors, from its site to the downloads. */
export const alone: FunnelStep[] = [
  { key: "visits", name: "Besuche", value: 1_840, change: change(9) },
  { key: "clicks", name: "Klicks auf Download", value: 412, change: change(4) },
  { key: "downloads", name: "Downloads", value: 265, change: change(-5) },
];

export const ads: FunnelDoor = {
  key: "ads",
  name: "Anzeigen",
  data: [
    { key: "page", name: "Aufrufe der Produktseite", value: 880, change: change(31) },
    { key: "downloads", name: "Downloads", value: 210, change: change(22) },
  ],
};
export const mail: FunnelDoor = {
  key: "mail",
  name: "Newsletter",
  joins: false,
  data: [
    { key: "opened", name: "Newsletter geöffnet", value: 1_120, change: change(2) },
    { key: "clicked", name: "Klicks auf die Reisetipps", value: 96, change: change(-5) },
  ],
};

/** All that a step can carry: what one is worth, both changes, remarks, rates of its own. */
export const packing: readonly FunnelDoor[] = [
  {
    key: "web",
    name: "Website",
    data: [
      {
        key: "visits",
        name: "Besuche",
        value: 2_310,
        detail: "bis zu 0,04\u202f€ je",
        change: change(-3),
        remark: "Auch über Links und direkte Aufrufe",
      },
      {
        key: "page",
        name: "Aufrufe der Produktseite nach einem Klick auf der Website",
        value: 57,
        rate: null,
        remark: "Gezählt an elf von 28\u202fTagen",
      },
      {
        key: "downloads",
        name: "Downloads",
        value: 158,
        rate: 0.31,
        detail: "bis zu 0,55\u202f€ je",
        change: change(15),
        rateChange: points(3),
      },
    ],
  },
  {
    key: "store",
    name: "App Store",
    data: [
      {
        key: "page",
        name: "Aufrufe der Produktseite",
        value: 2_140,
        detail: "je 0,06\u202f€",
        change: change(-2),
      },
      {
        key: "downloads",
        name: "Downloads",
        value: 311,
        detail: "je 0,41\u202f€",
        change: change(-18),
        rateChange: points(-4),
        remark: "Ohne erneute Downloads",
      },
    ],
  },
];
export const packingJoined: FunnelStep[] = [
  { key: "downloads", name: "Downloads", value: 640, detail: "je 0,41\u202f€", change: change(-9) },
  {
    key: "activations",
    name: "Aktivierungen",
    value: 402,
    detail: "je 0,65\u202f€",
    change: change(-7),
    rateChange: points(2),
  },
  {
    key: "purchases",
    name: "Käufe",
    value: 37,
    detail: "je 7,08\u202f€",
    change: change(3),
    rateChange: points(0.8),
    remark: "Davon 14\u00a0Verlängerungen",
  },
];

/** Every step with a page of its own to lead to. */
export const linked = (doors: readonly FunnelDoor[]): readonly FunnelDoor[] =>
  doors.map((door) => ({
    ...door,
    data: door.data.map((step) => ({ ...step, href: `#${door.key}-${step.key}` })),
  }));
