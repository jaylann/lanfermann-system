import type { Meta, StoryObj } from "@storybook/react-vite";

import { BarList } from "@/components/bar-list/bar-list";
import { SkeletonGroup } from "@/components/skeleton/skeleton";
import { LocaleProvider } from "@/locale/locale";

import { euro, InCard, Visitors } from "./story-card";
import {
  everyCountry,
  onlyUnknown,
  partlyUnknown,
  revenue,
  revenueInCurrencies,
  smallCountries,
  visitors,
  visitorsFarApart,
  visitorsFromIslands,
  visitorsWithPages,
  visitorsWithShare,
} from "./story-data";
import { countryName } from "./world";
import { WorldMap } from "./world-map";
import { WorldMapSkeleton } from "./world-map-skeleton";

const meta = {
  title: "Components/WorldMap",
  component: WorldMap,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 930, height: 560 }, target: '[data-slot="world-map-map"]' },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** The key that goes from the part that is shown to the whole world, and back. */
const KEY = '[data-slot="world-map-head"] button';

/**
 * A month of visitors. Most come from one part of the world, so the map opens on it; its key shows
 * the whole world. The line above names the country with the most until another is read.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "whole-world", click: KEY, frames: 10 },
        { name: "and-back", click: KEY, then: { click: KEY, at: 90 }, frames: 10 },
      ],
    },
  },
  render: () => (
    <InCard>
      <Visitors data={visitorsWithShare} />
    </InCard>
  ),
};

/** Opened on the whole world, which a wide card has the room for; the key then goes close up. */
export const OpensWhole: Story = {
  name: "Opens on the whole world",
  render: () => (
    <InCard>
      <Visitors data={visitorsWithShare} defaultWhole />
    </InCard>
  ),
};

/**
 * Opened on the whole world from a width of its own on (`"@lg"`, 512px): the wide card shows it at a
 * glance, and the narrow one opens close up, where one can tell Germany from its neighbours.
 */
export const OpensWholeFromAWidth: Story = {
  name: "Opens on the whole world from a width on",
  parameters: { visual: { viewport: { width: 1030, height: 420 } } },
  render: () => (
    <div className="flex items-start gap-6">
      {[578, 390].map((width) => (
        <div key={width} style={{ width }}>
          <InCard className="w-full">
            <Visitors data={visitorsWithShare} defaultWhole="@lg" />
          </InCard>
        </div>
      ))}
    </div>
  ),
};

/** The head by the map's own width: two rows below 512px, then one, and the scale's words from 672px on. */
export const HeadByWidth: Story = {
  name: "Head by width",
  parameters: { visual: { viewport: { width: 1290, height: 650 } } },
  render: () => (
    <div className="grid w-max grid-cols-[34rem_42rem] items-start gap-6">
      {[511, 672, 512, 530].map((width) => (
        <div key={width} style={{ width }}>
          <Visitors data={visitorsWithShare} label={`Besucher nach Land bei ${width} px`} />
        </div>
      ))}
    </div>
  ),
};

/** The same with hidden amounts: the head turns at the same widths, and the glyphs are never cut. */
export const HeadByWidthMasked: Story = {
  name: "Head by width, masked",
  parameters: { visual: { viewport: { width: 1290, height: 650 } } },
  render: () => (
    <div className="grid w-max grid-cols-[34rem_42rem] items-start gap-6">
      {[511, 672, 512, 530].map((width) => (
        <div key={width} style={{ width }}>
          <Visitors data={visitorsWithShare} label={`Besucher nach Land bei ${width} px`} masked />
        </div>
      ))}
    </div>
  ),
};

/** Visitors from everywhere: no part of the world has most of them, so all of it is shown. */
export const FarApart: Story = {
  name: "Far apart",
  render: () => (
    <InCard>
      <Visitors data={visitorsFarApart} />
    </InCard>
  ),
};

/** On a phone, in the usual case. The unit gives way before the share does. */
export const Phone: Story = {
  parameters: {
    visual: {
      viewport: { width: 390, height: 360 },
      motion: [{ name: "whole-world", click: KEY, frames: 10 }],
    },
  },
  render: () => (
    <InCard className="w-full">
      <Visitors data={visitorsWithShare} />
    </InCard>
  ),
};

/** On the narrowest phone the key is its icon alone, and nothing leaves the card. */
export const Narrowest: Story = {
  parameters: { visual: { viewport: { width: 320, height: 640 } } },
  render: () => (
    <div className="flex flex-col gap-4">
      <InCard className="w-full">
        <Visitors data={visitorsWithShare} />
      </InCard>
      <InCard className="w-full" title="Umsatz nach Land">
        <WorldMap label="Umsatz nach Land, November 2026" data={revenue} format={euro} />
      </InCard>
    </div>
  ),
};

/** One country brings everything: in the strongest colour, with its neighbours around it. */
export const OneCountry: Story = {
  name: "One country",
  render: () => (
    <InCard>
      <Visitors data={[{ code: "DE", value: 412, detail: "100 %" }]} />
    </InCard>
  ),
};

/** One that is too small to be seen has a mark. */
export const OneTinyCountry: Story = {
  name: "One tiny country",
  render: () => (
    <InCard>
      <Visitors data={[{ code: "MT", value: 12 }]} />
    </InCard>
  ),
};

/** Islands beside a large country: marks, and none so wide that it hides more than its share. */
export const Islands: Story = {
  render: () => (
    <InCard>
      <Visitors data={smallCountries} />
    </InCard>
  ),
};

/** A country of several islands is whole: every part near its largest stands clear of the fade. */
export const InParts: Story = {
  name: "In parts",
  render: () => (
    <InCard>
      <Visitors data={visitorsFromIslands} />
    </InCard>
  ),
};

/** An amount for every country there is. */
export const EveryCountry: Story = {
  name: "Every country",
  render: () => (
    <InCard>
      <Visitors data={everyCountry} />
    </InCard>
  ),
};

/** The longest name there is, and an amount in cents. */
export const LongName: Story = {
  name: "Long name",
  render: () => (
    <InCard title="Umsatz nach Land">
      <WorldMap label="Umsatz nach Land, November 2026" data={revenue} format={euro} />
    </InCard>
  ),
};

/** What the map has no place for stands under it with its amount, so the sum stays right. */
export const NotOnTheMap: Story = {
  name: "Not on the map",
  parameters: { visual: { viewport: { width: 930, height: 590 } } },
  render: () => (
    <InCard>
      <Visitors data={partlyUnknown} />
    </InCard>
  ),
};

/** Amounts, but none from a country that is known: the line says so. */
export const NowhereKnown: Story = {
  name: "Nowhere known",
  parameters: { visual: { viewport: { width: 930, height: 590 } } },
  render: () => (
    <InCard>
      <Visitors data={onlyUnknown} />
    </InCard>
  ),
};

/** Nobody yet: a sentence in the line's place, and the card keeps its size. */
export const Empty: Story = {
  render: () => (
    <InCard>
      <Visitors
        data={visitors.map((country) => ({ ...country, value: 0 }))}
        empty="Im November war noch niemand da."
      />
    </InCard>
  ),
};

/** Hidden amounts: the map still tells where, and nothing tells how much. */
export const Masked: Story = {
  render: () => (
    <InCard title="Umsatz nach Land">
      <WorldMap label="Umsatz nach Land, November 2026" data={revenue} format={euro} masked />
    </InCard>
  ),
};

/**
 * Amounts in other currencies, in words of the page's own. Switzerland's and Liechtenstein's have no
 * rate, so they have no colour; a pointer, the keys and the table read them as they read the others.
 */
export const OtherCurrencies: Story = {
  name: "Other currencies",
  parameters: { visual: { viewport: { width: 930, height: 590 } } },
  render: () => (
    <InCard title="Umsatz nach Land">
      <WorldMap label="Umsatz nach Land, November 2026" data={revenueInCurrencies} format={euro} />
    </InCard>
  ),
};

/** The same amounts hidden: each keeps the sign of its own currency beside the glyphs. */
export const OtherCurrenciesMasked: Story = {
  name: "Other currencies, masked",
  parameters: { visual: { viewport: { width: 930, height: 590 } } },
  render: () => (
    <InCard title="Umsatz nach Land">
      <WorldMap
        label="Umsatz nach Land, November 2026"
        data={revenueInCurrencies}
        format={euro}
        masked
      />
    </InCard>
  ),
};

/** Each country leads to its page: by its shape, and by its name in the line above. */
export const Links: Story = {
  render: () => (
    <InCard>
      <Visitors data={visitorsWithPages} />
    </InCard>
  ),
};

/** A sentence of the page's own in the place of the country with the most, short enough for a phone. */
export const Summary: Story = {
  render: () => (
    <InCard>
      <Visitors data={visitorsWithShare} summary="Drei von vier kommen aus dem DACH-Raum." />
    </InCard>
  ),
};

/** The steps in the text colour, for a page where Indigo is spent. */
export const Neutral: Story = {
  render: () => (
    <InCard>
      <Visitors data={visitorsWithShare} tone="neutral" />
    </InCard>
  ),
};

/** In English every name, number and word of the map's own follows the page. */
export const English: Story = {
  parameters: { locale: "own" },
  render: () => (
    <LocaleProvider locale="en">
      <InCard title="Visitors by country" note="November 2026">
        <WorldMap
          label="Visitors by country, November 2026"
          data={visitors}
          unit={{ one: "visitor", other: "visitors" }}
        />
      </InCard>
    </LocaleProvider>
  ),
};

/** Beside a list of the same countries: the map says where, the list in which order. */
export const BesideAList: Story = {
  name: "Beside a list",
  parameters: { visual: { viewport: { width: 1180, height: 440 } } },
  render: () => (
    <div className="grid items-start gap-6 md:grid-cols-2">
      <InCard className="min-w-0">
        <Visitors data={visitorsWithShare} />
      </InCard>
      <InCard className="min-w-0" title="Länder" note="Besucher">
        <BarList
          aria-label="Länder nach Besuchern"
          data={visitors.slice(0, 8).map(({ code, value }) => ({
            name: countryName(code, "de-DE"),
            value: value ?? 0,
          }))}
        />
      </InCard>
    </div>
  ),
};

/** While its amounts or its script are on their way, the skeleton keeps the map's room. */
export const Loading: Story = {
  render: () => (
    <InCard>
      <SkeletonGroup label="Die Besucher werden gerade geladen.">
        <WorldMapSkeleton />
      </SkeletonGroup>
    </InCard>
  ),
};
