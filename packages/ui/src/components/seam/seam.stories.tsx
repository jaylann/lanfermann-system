import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fragment } from "react";
import { expect } from "storybook/test";

import { Container } from "@/components/container/container";
import { Heading } from "@/components/heading/heading";
import { Section } from "@/components/section/section";
import { Text } from "@/components/text/text";

import { Seam, type SeamProps } from "./seam";

const meta = {
  title: "Components/Seam",
  component: Seam,
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 1290, height: 560 }, clip: "viewport" },
  },
} satisfies Meta<typeof Seam>;

export default meta;
type Story = StoryObj<typeof meta>;

type Face = "ground" | "well";
const faceClass: Record<Face, string> = { ground: "bg-ground", well: "bg-well" };

/** What a part of the page says: its title and a lead under it, set left. */
function Opening({ id, title, lead }: { id: string; title: string; lead: string }) {
  return (
    <Container className="flex flex-col items-start gap-4">
      <Heading id={id} size="title" className="max-w-[44rem]">
        {title}
      </Heading>
      <Text size="lg" className="max-w-[34rem] text-pretty">
        {lead}
      </Text>
    </Container>
  );
}

function Steps({ face }: { face: Face }) {
  return (
    <Section space="md" aria-labelledby="ablauf" className={faceClass[face]}>
      <Opening
        id="ablauf"
        title="Drei Schritte, in dieser Reihenfolge."
        lead="Du erzählst mir, was du vorhast. Ich nenne dir einen festen Preis und den Tag, an dem ich liefere. Erst dann baue ich."
      />
    </Section>
  );
}

function Result({ face }: { face: Face }) {
  return (
    <Section aria-labelledby="ergebnis" className={faceClass[face]}>
      <Opening
        id="ergebnis"
        title="Die Seite lädt jetzt in 0,9 Sekunden."
        lead="Vorher waren es 4,1."
      />
    </Section>
  );
}

/** A third part with a name of its own: two sections of one page may not share a title. */
function Invoice({ face }: { face: Face }) {
  return (
    <Section aria-labelledby="rechnung" className={faceClass[face]}>
      <Opening
        id="rechnung"
        title="Die Rechnung kommt nach der Abnahme."
        lead="Vorher zahlst du nichts."
      />
    </Section>
  );
}

/** The plate above dips into the part below and throws a short shadow onto it. */
export const Default: Story = {
  render: () => (
    <>
      <Steps face="ground" />
      <Seam above="ground" below="well" />
      <Result face="well" />
    </>
  ),
};

/** The other way round: the plate above has a notch, and the part below rises into it. */
export const Up: Story = {
  render: () => (
    <>
      <Steps face="well" />
      <Seam direction="up" above="well" below="ground" />
      <Result face="ground" />
    </>
  ),
};

/** Three parts, alternating ground and well, one seam down and one up. */
export const Page: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 900 } } },
  render: () => (
    <>
      <Steps face="ground" />
      <Seam above="ground" below="well" />
      <Result face="well" />
      <Seam direction="up" above="well" below="ground" />
      <Invoice face="ground" />
    </>
  ),
};

/**
 * The part below lies on top: its edge faces up, so it takes the light. Its tongue rises into the
 * part above.
 */
export const RaisedBelow: Story = {
  render: () => (
    <>
      <Steps face="ground" />
      <Seam raised="below" direction="up" above="ground" below="well" />
      <Result face="well" />
    </>
  ),
};

type Way = NonNullable<SeamProps["direction"]>;

/** Which way the seam over a section and the one under it go: every pair of the two. */
const pairs: { over: Way; under: Way; title: string; lead: string }[] = [
  {
    over: "up",
    under: "down",
    title: "Drei Entwürfe, einer davon wird gebaut.",
    lead: "Du siehst sie nebeneinander und entscheidest.",
  },
  {
    over: "down",
    under: "up",
    title: "Texte schreibe ich mit dir.",
    lead: "Du redest, ich schreibe mit.",
  },
  {
    over: "down",
    under: "down",
    title: "Bilder machst du mit dem Telefon.",
    lead: "Ich sage dir, bei welchem Licht.",
  },
  {
    over: "up",
    under: "up",
    title: "Nach dem Start bleibe ich da.",
    lead: "Vier Wochen lang, ohne Aufpreis.",
  },
];

/**
 * Sections on the well between empty strips of the ground, a seam over and under each: `over`
 * says whether the neighbours lie on the sections or the sections on their neighbours.
 */
function Between({ over }: { over: "neighbours" | "sections" }) {
  const lies = over === "neighbours";
  return (
    <>
      <div className="h-16 bg-ground" />
      {pairs.map((pair, index) => (
        <Fragment key={pair.title}>
          <Seam
            raised={lies ? "above" : "below"}
            direction={pair.over}
            above="ground"
            below="well"
          />
          <Section space="md" aria-labelledby={`abschnitt-${index}`} className="bg-well">
            <Opening id={`abschnitt-${index}`} title={pair.title} lead={pair.lead} />
          </Section>
          <Seam
            raised={lies ? "below" : "above"}
            direction={pair.under}
            above="well"
            below="ground"
          />
          <div className="h-24 bg-ground" />
        </Fragment>
      ))}
    </>
  );
}

/** Sections between two seams that both lie over them look pressed in, whichever way they go. */
export const PressedIn: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 1300 } } },
  render: () => <Between over="neighbours" />,
};

/** The opposite: sections that lie over both their neighbours. */
export const LiesOver: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 1300 } } },
  render: () => <Between over="sections" />,
};

/** A seam is decoration: it covers no words, takes no press and makes no page scroll sideways. */
export const OutOfTheWay: Story = {
  render: () => (
    <>
      <Between over="neighbours" />
      <Seam raised="below" direction="down" above="ground" below="surface" />
      <Section space="md" aria-labelledby="ende" className="bg-surface">
        <Opening id="ende" title="Schreib mir." lead="Ich antworte am selben Tag." />
      </Section>
    </>
  ),
  play: async ({ canvasElement }) => {
    const page = canvasElement.ownerDocument.documentElement;
    const words = [...canvasElement.querySelectorAll("h1, h2, p")].map((node) =>
      node.getBoundingClientRect(),
    );
    const strips = [...canvasElement.querySelectorAll('[data-slot="seam-strip"]')];
    await expect(strips).toHaveLength(9);
    for (const strip of strips) {
      const box = strip.getBoundingClientRect();
      // The strip of a raised upper part is taller than what it draws, and empty at its foot.
      if (strip.closest('[data-raised="below"]')) {
        const covered = words.filter((word) => word.top < box.bottom && word.bottom > box.top);
        await expect(covered).toEqual([]);
      }
      const x = box.left + box.width / 2;
      const hit = canvasElement.ownerDocument
        .elementsFromPoint(x, box.top + box.height / 2)
        .filter((node) => node.closest('[data-slot="seam"]'));
      await expect(hit).toEqual([]);
    }
    await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
  },
};
