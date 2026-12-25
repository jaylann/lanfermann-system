import { Bookmark02Icon, Cancel01Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type MouseEvent, type ReactNode, useState } from "react";
import { expect, fireEvent, fn } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar, CardFooter, CardOpens, CardPicture, CardRow } from "@/components/card/card";
import { CardLink } from "@/components/card/card-link";
import { CheckboxCard } from "@/components/checkbox-card/checkbox-card";
import {
  DescriptionDetails,
  DescriptionList,
  DescriptionTerm,
} from "@/components/description-list/description-list";
import { Ground, type GroundMode, type GroundName } from "@/components/ground/ground";
import { Heading } from "@/components/heading/heading";
import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { LabeledPart } from "@/components/labeled-part/labeled-part";
import { RadioGroup } from "@/components/radio/radio";
import { RadioCard } from "@/components/radio-card/radio-card";
import { SegmentedBar } from "@/components/segmented-bar/segmented-bar";
import { Sparkline } from "@/components/sparkline/sparkline";
import { Text } from "@/components/text/text";
import { cn } from "@/lib/cn";

import { type Course, courses } from "./story-courses";
import { Motif } from "./story-motif";

const meta = {
  title: "Components/CardLink",
  component: CardLink,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CardLink>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (width: number, height: number) => ({ viewport: { width, height } });

const keys = {
  dismiss: { icon: Cancel01Icon, label: "Nicht mehr vorschlagen" },
  keep: { icon: Bookmark02Icon, label: "Merken" },
  more: { icon: MoreHorizontalIcon, label: "Mehr" },
} satisfies Record<string, { icon: IconSvgElement; label: string }>;

type CourseCardProps = {
  course: Course;
  /** The second key, at the end of the title's line. */
  second?: keyof typeof keys;
  picture?: boolean;
  loading?: boolean;
  className?: string;
};

/** A course as a card that opens: a title, a sentence, when it is, and a key of its own. */
function CourseCard({ course, second, picture = false, loading, className }: CourseCardProps) {
  const key = second && keys[second];
  return (
    <Card className={cn("min-w-0", className)}>
      {picture && course.motif && (
        <CardPicture>
          <Motif name={course.motif} />
        </CardPicture>
      )}
      <div className="flex flex-1 flex-col gap-5 px-5 pt-5 pb-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 text-lg leading-7 font-medium text-balance break-words text-fg">
              <CardLink href={`#${course.key}`} loading={loading}>
                {course.title}
              </CardLink>
            </h3>
            {key && (
              <Button
                variant="quiet"
                size="sm"
                iconOnly
                aria-label={`${key.label}: ${course.title}`}
                className="-me-[5px] text-fg-muted hover:text-fg"
              >
                <Icon icon={key.icon} size={16} />
              </Button>
            )}
          </div>
          {course.text && <p className="text-sm text-pretty text-fg-body">{course.text}</p>}
        </div>
        <CardOpens>{course.when}</CardOpens>
      </div>
    </Card>
  );
}

/** The card is a key: pressed anywhere, it opens. The bookmark on it has a press of its own. */
export const Default: Story = {
  parameters: {
    visual: {
      ...at(420, 260),
      target: "[data-slot='card-link']",
      motion: [
        { name: "point", hover: "[data-slot='card-link']", frames: 6 },
        { name: "press", press: "[data-slot='card-link']", frames: 6 },
        { name: "second-key", press: "[data-slot='button']", frames: 4 },
      ],
    },
  },
  render: () => (
    <div className="p-8">
      <CourseCard course={courses[0]!} second="keep" />
    </div>
  ),
};

/** A drawing or a photo on top runs to the card's edges, and the face begins under it. */
export const WithPicture: Story = {
  parameters: {
    visual: {
      ...at(760, 380),
      target: "[data-slot='card-link']",
      motion: [{ name: "press", press: "[data-slot='card-link']", frames: 6 }],
    },
  },
  render: () => (
    <div className="grid grid-cols-2 gap-5 p-8 max-sm:grid-cols-1">
      <CourseCard course={courses[1]!} second="keep" picture />
      <CourseCard course={courses[2]!} second="keep" picture />
    </div>
  ),
};

/**
 * While its page is on the way the card stays down, with a spinner where the arrow was. The key
 * says that the page is there, and asks for it again.
 */
export const Loading: Story = {
  parameters: {
    visual: {
      ...at(760, 580),
      motion: [
        { name: "arrives", click: "[data-step]", frames: 6 },
        {
          name: "leaves",
          click: "[data-step]",
          then: { click: "[data-step]", at: 400 },
          frames: 10,
        },
      ],
    },
  },
  render: function Render() {
    const [loading, setLoading] = useState(true);
    return (
      <div className="grid grid-cols-2 gap-5 p-8 max-sm:grid-cols-1">
        <Button data-step className="justify-self-start" onClick={() => setLoading(!loading)}>
          {loading ? "Seite ist da" : "Seite laden"}
        </Button>
        <CourseCard
          course={courses[0]!}
          second="keep"
          loading={loading}
          className="col-start-1 row-start-2"
        />
        <CourseCard
          course={courses[2]!}
          second="keep"
          picture
          loading={loading}
          className="sm:row-start-2"
        />
        <Card className="col-span-full">
          <ul>
            <CardRow detail={courses[8]!.when}>
              <CardLink href="#brief">{courses[8]!.title}</CardLink>
            </CardRow>
            <CardRow detail={courses[9]!.when}>
              <CardLink href="#naehen" loading={loading}>
                {courses[9]!.title}
              </CardLink>
            </CardRow>
          </ul>
        </Card>
      </div>
    );
  },
};

function RowsOf({ from = 3, count = 5 }: { from?: number; count?: number }) {
  return (
    <ul>
      {courses.slice(from, from + count).map((course) => (
        <CardRow key={course.key} detail={course.when}>
          <CardLink href={`#${course.key}`}>{course.title}</CardLink>
        </CardRow>
      ))}
    </ul>
  );
}

/** Rows of a card that open stay flat: they are lines and no objects. The card only holds them. */
export const Rows: Story = {
  parameters: {
    visual: {
      ...at(760, 580),
      target: "[data-slot='card-link']",
      motion: [
        { name: "point", hover: "[data-slot='card-link']", frames: 6 },
        { name: "press", press: "[data-slot='card-link']", frames: 6 },
      ],
    },
  },
  render: () => (
    <div className="flex flex-col gap-5 p-8 max-sm:p-4">
      <Card>
        <RowsOf />
      </Card>
      <Card>
        <CardBar>
          <Heading level={3} size="label">
            Schon vorbei
          </Heading>
        </CardBar>
        <ul>
          <CardRow detail="Samstag, 9. November">
            <CardLink href="#pilze">Pilze bestimmen</CardLink>
            <Text className="text-sm text-fg-muted">Die Liste der Funde ist da.</Text>
          </CardRow>
          <CardRow detail="Abgesagt">Drachen bauen</CardRow>
        </ul>
      </Card>
    </div>
  ),
};

/** A card alone and wide, and one with a title only: the title stands in the last line. */
export const TitleOnly: Story = {
  parameters: { visual: at(760, 360) },
  render: () => (
    <div className="flex flex-col gap-5 p-8 max-sm:p-4">
      <CourseCard course={courses[1]!} second="dismiss" />
      <div className="grid grid-cols-3 gap-5 max-sm:grid-cols-1">
        {["Räume mieten", "Kursleitung werden", "Gutscheine"].map((title) => (
          <Card key={title} className="px-5 py-3.5">
            <CardOpens>
              <h3 className="text-control leading-6 font-medium text-fg">
                <CardLink href="#">{title}</CardLink>
              </h3>
            </CardOpens>
          </Card>
        ))}
      </div>
    </div>
  ),
};

/** A plain card that is only read. */
function ReadOnly({ className }: { className?: string }) {
  return (
    <Card className={cn("p-5", className)}>
      <h3 className="text-lg leading-7 font-medium text-fg">Ihr Winter</h3>
      <DescriptionList rule={false} className="mt-1">
        <DescriptionTerm>Gebucht</DescriptionTerm>
        <DescriptionDetails>zwei Kurse</DescriptionDetails>
        <DescriptionTerm>Bezahlt</DescriptionTerm>
        <DescriptionDetails>94{"\u202f"}€</DescriptionDetails>
      </DescriptionList>
    </Card>
  );
}

/** On a page: the first card only holds something, the two beside it open, and so does each row. */
export const OnAPage: Story = {
  parameters: { visual: at(1180, 640) },
  render: () => (
    <div className="@container flex flex-col gap-8 p-8 max-sm:p-4">
      <div className="grid gap-x-5 gap-y-8 @3xl:grid-cols-[17rem_1fr]">
        <LabeledPart level={2} title="Konto">
          <ReadOnly className="flex-1" />
        </LabeledPart>
        <LabeledPart level={2} title="Für Sie ausgesucht">
          <div className="grid flex-1 gap-5 @3xl:grid-cols-2">
            <CourseCard course={courses[0]!} second="dismiss" />
            <CourseCard course={courses[1]!} second="dismiss" />
          </div>
        </LabeledPart>
      </div>
      <LabeledPart level={2} title="Weitere Kurse">
        <Card>
          <RowsOf />
        </Card>
      </LabeledPart>
    </div>
  ),
};

/** Cards of every kind that only hold something, among cards that open. */
export const AmongPlainCards: Story = {
  parameters: { visual: at(1100, 460) },
  render: () => (
    <div className="grid grid-cols-3 gap-5 p-8 max-lg:grid-cols-2 max-sm:grid-cols-1 max-sm:p-4">
      <CourseCard course={courses[0]!} second="keep" />
      <Card>
        <div className="flex flex-1 flex-col gap-1.5 p-5">
          <p className="text-lg leading-7 font-medium text-fg">Ihre Rechnung</p>
          <p className="text-sm text-fg-body">Zwei Kurse, bezahlt am 4. Dezember.</p>
        </div>
        <CardFooter className="px-5">Fragen dazu beantwortet das Büro.</CardFooter>
      </Card>
      <CourseCard course={courses[7]!} second="more" />
      <Card>
        <CardBar>
          <Heading level={3} size="label">
            Öffnungszeiten
          </Heading>
        </CardBar>
        <Text className="px-5 py-4 text-sm">Montag bis Freitag, 9 bis 21 Uhr</Text>
      </Card>
      <CourseCard course={courses[8]!} second="keep" />
      <ReadOnly />
    </div>
  ),
};

/** Twelve in a grid of equal heights: the last lines stand at one height in a row. */
export const Grid: Story = {
  parameters: { visual: at(1100, 1140) },
  render: () => (
    <ul className="grid grid-cols-3 gap-5 p-8 max-lg:grid-cols-2 max-sm:grid-cols-1 max-sm:p-4">
      {courses.map((course, index) => (
        <li key={course.key} className="grid">
          <CourseCard
            course={course}
            second={index % 4 === 3 ? "more" : "keep"}
            picture={index < 6}
          />
        </li>
      ))}
    </ul>
  ),
};

type Task = { title: string; text: string; drawing?: ReactNode; foot: ReactNode };

const tasks: readonly Task[] = [
  {
    title: "Den Brennofen warten lassen",
    text: "Nach 60 Bränden soll jemand nachsehen, 51\u00a0sind\u00a0es.",
    drawing: (
      <SegmentedBar
        label="Brände seit der letzten Wartung"
        legend={false}
        data={[
          { name: "gebrannt", value: 51, color: 1 },
          { name: "bis zur Wartung", value: 9, color: "muted" },
        ]}
      />
    ),
    foot: "Dauert einen Vormittag",
  },
  {
    title: "Neue Plakate für den Chor drucken",
    text: "Seit Oktober kommen von Woche zu Woche weniger Stimmen.",
    drawing: (
      <Sparkline
        data={[31, 33, 32, 30, 29, 29, 26, 24, 25, 21, 19, 18]}
        tone="accent"
        height={36}
        label="Stimmen je Woche seit Oktober, fallend"
      />
    ),
    foot: (
      <>
        Kostet etwa <span className="font-medium text-fg">45{"\u202f"}€</span>
      </>
    ),
  },
  {
    title: "Herausfinden, warum der Saal am Freitag leer bleibt",
    text: "Gebucht ist er bis zum Sommer.",
    foot: "Aufwand unbekannt",
  },
];

/** With a drawing among its words, and a figure in the last line. */
export const WithDrawing: Story = {
  parameters: { visual: at(1100, 320) },
  render: () => (
    <div className="grid grid-cols-3 gap-5 p-8 max-lg:grid-cols-1 max-sm:p-4">
      {tasks.map(({ title, text, drawing, foot }) => (
        <Card key={title} className="gap-5 px-5 pt-5 pb-4">
          <div className="flex flex-col gap-1.5">
            <h3 className="text-lg leading-7 font-medium text-balance text-fg">
              <CardLink href="#aufgabe">{title}</CardLink>
            </h3>
            <p className="text-sm text-pretty text-fg-body">{text}</p>
          </div>
          {drawing}
          <CardOpens>{foot}</CardOpens>
        </Card>
      ))}
    </div>
  ),
};

/** On the page, on a plain card, which stays plain, and on a sheet. */
export const Surfaces: Story = {
  parameters: { visual: at(760, 860) },
  render: () => {
    const pair = (
      <div className="grid gap-4 sm:grid-cols-2">
        <CourseCard course={courses[6]!} second="dismiss" />
        <CourseCard course={courses[7]!} second="dismiss" />
      </div>
    );
    return (
      <div className="flex flex-col gap-8 p-8 max-sm:p-4">
        <LabeledPart level={2} title="Auf der Seite">
          {pair}
        </LabeledPart>
        <Card className="p-5">
          <LabeledPart level={2} title="Auf einer Karte">
            {pair}
          </LabeledPart>
        </Card>
        <div className="rounded-2xl bg-sheet p-6 depth-overlay">
          <LabeledPart level={2} title="Auf einem Blatt">
            {pair}
          </LabeledPart>
        </div>
      </div>
    );
  },
};

const grounds: readonly { ground: GroundName; mode: GroundMode }[] = (
  ["paper", "tint", "ink", "indigo"] as const
).flatMap((ground) => [
  { ground, mode: "light" as const },
  { ground, mode: "dark" as const },
]);

/** On every ground in both modes: a plain card, one that opens, and one whose page is loading. */
export const Grounds: Story = {
  parameters: { visual: { ...at(1500, 980), grounds: ["paper"] } },
  render: () => (
    <div className="grid lg:grid-cols-2">
      {grounds.map(({ ground, mode }) => (
        <Ground
          key={ground + mode}
          ground={ground}
          mode={mode}
          className="grid gap-5 p-6 max-sm:p-4 sm:grid-cols-3"
        >
          <Card className="px-5 pt-5 pb-4">
            <p className="text-lg leading-7 font-medium text-fg">Ihr Winter</p>
            <p className="mt-1.5 text-sm text-fg-body">Zwei Kurse gebucht.</p>
            <p className="mt-auto text-sm leading-6 text-fg-muted">
              {ground}, {mode}
            </p>
          </Card>
          <CourseCard course={courses[3]!} second="keep" />
          <CourseCard course={courses[3]!} second="keep" loading />
        </Ground>
      ))}
    </div>
  ),
};

/** What a press came to: told whether it was held on its way up, and never followed here. */
const heard = fn();
const hear = (event: MouseEvent) => {
  heard(event.defaultPrevented ? "held" : "followed");
  event.preventDefault();
};

/** The part of the page a press at this point goes to: the link, a key or nothing. */
const under = (x: number, y: number) => document.elementFromPoint(x, y)?.closest("a, button");

/** The whole card is the link's area, and the key on it keeps its own. */
export const WholeArea: Story = {
  render: () => (
    <div className="grid w-[720px] gap-5 p-8">
      <CourseCard course={courses[2]!} second="keep" picture />
      <Card>
        <RowsOf count={2} />
      </Card>
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    await document.fonts.ready;
    const link = canvas.getByRole("link", { name: "Chor" });
    const key = canvas.getByRole("button", { name: "Merken: Chor" });

    await step("the title is the one link of the card, and names it", async () => {
      await expect(canvas.getAllByRole("link")).toHaveLength(3);
      await expect(link).toHaveAttribute("href", "#chor");
      await expect(link).toHaveAccessibleName("Chor");
    });

    await step("a press anywhere on the card is a press on it, over the drawing too", async () => {
      const box = link.closest("[data-slot=card]")!.getBoundingClientRect();
      for (const [across, down] of [
        [0.02, 0.5],
        [0.5, 0.1],
        [0.5, 0.7],
        [0.97, 0.94],
      ] as const)
        await expect(under(box.left + box.width * across, box.top + box.height * down)).toBe(link);
    });

    await step("but on the key, which is the key's", async () => {
      const box = key.getBoundingClientRect();
      await expect(under(box.left + box.width / 2, box.top + box.height / 2)).toBe(key);
      await expect(under(box.left + 2, box.bottom - 6)).toBe(key);
    });

    await step("a row is its link from end to end", async () => {
      for (const row of canvasElement.querySelectorAll("[data-slot=card-row]")) {
        const box = row.getBoundingClientRect();
        const own = row.querySelector("a");
        await expect(under(box.left + 4, box.top + box.height / 2)).toBe(own);
        await expect(under(box.right - 4, box.bottom - 6)).toBe(own);
      }
    });
  },
};

/**
 * What stands in the card needs no word about its layer: a drawing lets the press through, however
 * it is placed, and a key keeps its own, also in a box of its own, also while it is disabled.
 */
export const WhatStandsInIt: Story = {
  render: () => (
    <div className="grid w-80 gap-5 p-8">
      <Card className="sticky top-0 gap-3 p-5" data-testid="card">
        <div className="translate-x-0 self-end">
          <Button size="sm">Merken</Button>
        </div>
        <h3 className="text-lg leading-7 font-medium text-fg">
          <CardLink href="#ofen">Den Brennofen warten lassen</CardLink>
        </h3>
        <div data-testid="drawing" className="relative z-10 h-8 rounded-sm bg-well" />
        <div className="flex gap-3">
          <Button size="sm" disabled>
            Teilen
          </Button>
          <Button size="sm" variant="quiet" loading>
            Verwerfen
          </Button>
          <a aria-disabled className="aria-disabled:pointer-events-none">
            Archiv
          </a>
        </div>
        <ul>
          <CardRow data-testid="fact" detail="im Mai">
            Zuletzt gewartet
          </CardRow>
        </ul>
        <CardOpens>Töpferofenwartungsterminvereinbarungsformular</CardOpens>
      </Card>
    </div>
  ),
  play: async ({ canvas, step }) => {
    const card = canvas.getByTestId("card");
    const link = canvas.getByRole("link");
    const over = (element: Element) => {
      const box = element.getBoundingClientRect();
      return under(box.left + box.width / 2, box.top + box.height / 2);
    };
    await step("a drawing in a layer of its own is still the card's", async () => {
      await expect(over(canvas.getByTestId("drawing"))).toBe(link);
    });
    await step("every key takes its own press, and one that is disabled does nothing", async () => {
      for (const name of ["Merken", "Teilen", "Verwerfen"]) {
        const key = canvas.getByRole("button", { name });
        await expect(over(key)).toBe(key);
      }
    });
    await step("so does a link that is disabled", async () => {
      const archive = canvas.getByText("Archiv");
      await expect(over(archive)).toBe(archive);
    });
    await step("a row in it that leads nowhere shows no sign of its own", async () => {
      const signs = [...card.querySelectorAll("[data-slot=card-sign]")];
      await expect(signs.map((sign) => getComputedStyle(sign).opacity)).toEqual(["0", "1"]);
    });
    await step("a card that is placed stays so, and a long word stays inside", async () => {
      await expect(getComputedStyle(card).position).toBe("sticky");
      await expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth);
    });
  },
};

/** Tab reaches the title, whose card wears the ring, then the key on it; Enter opens. */
export const Keyboard: Story = {
  render: () => (
    <div className="p-8" onClick={hear}>
      <CourseCard course={courses[0]!} second="keep" />
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    heard.mockClear();
    const link = canvas.getByRole("link", { name: "Stühle flechten mit Binsen" });
    const card = link.closest("[data-slot=card]")!;
    const ringed = (element: Element) => getComputedStyle(element).outlineStyle === "solid";

    await step("the ring is the card's, not the words'", async () => {
      await userEvent.tab();
      await expect(link).toHaveFocus();
      await expect(ringed(card)).toBe(true);
      await expect(ringed(link)).toBe(false);
    });
    await step("Enter opens", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(heard).toHaveBeenLastCalledWith("followed");
    });
    await step("the next stop is the key, and the card gives the ring to it", async () => {
      await userEvent.tab();
      const key = canvas.getByRole("button");
      await expect(key).toHaveFocus();
      await expect(ringed(key)).toBe(true);
      await expect(ringed(card)).toBe(false);
    });
  },
};

const opened = fn();

/** While its page is on the way a second press does nothing; a tab of its own still opens. */
export const HeldWhileLoading: Story = {
  render: () => (
    <div className="grid gap-5 p-8" onClick={hear}>
      <Card className="p-5">
        <CardOpens>
          <CardLink render={<a href="#raeume" onClick={opened} />} loading onClick={opened}>
            Räume mieten
          </CardLink>
        </CardOpens>
      </Card>
      <Card className="p-5">
        <CardOpens>
          <CardLink href="#gutscheine">
            <span aria-busy="true">Gutscheine</span>
          </CardLink>
        </CardOpens>
      </Card>
      <Card className="p-5">
        <CardOpens>
          <CardLink href="#leitung" onClick={opened}>
            Kursleitung werden
          </CardLink>
        </CardOpens>
      </Card>
    </div>
  ),
  play: async ({ canvas, step }) => {
    opened.mockClear();
    const [busy, inside, free] = canvas.getAllByRole("link") as [
      HTMLElement,
      HTMLElement,
      HTMLElement,
    ];
    const press = (link: HTMLElement, init?: MouseEventInit) => fireEvent.click(link, init);
    const spins = (link: HTMLElement) =>
      getComputedStyle(link.closest("[data-slot=card]")!.querySelector("[data-slot=spinner]")!)
        .display !== "none";

    await step("the press is held, with the caller's own handler and the router's", async () => {
      await expect(busy).toHaveAttribute("aria-busy", "true");
      await press(busy);
      await expect(heard).toHaveBeenLastCalledWith("held");
      await expect(opened).not.toHaveBeenCalled();
    });
    await step("with a modifier key it still opens in a tab of its own", async () => {
      await press(busy, { ctrlKey: true });
      await expect(heard).toHaveBeenLastCalledWith("followed");
    });
    await step("a link that is free is followed", async () => {
      await press(free);
      await expect(heard).toHaveBeenLastCalledWith("followed");
      await expect(opened).toHaveBeenCalledTimes(1);
    });
    await step("the spinner shows for `loading` and for a busy part of the link", async () => {
      await expect([busy, inside, free].map(spins)).toEqual([true, true, false]);
    });
  },
};

/** A card that holds others, or rows, that open looks as any plain card does. */
export const HoldersStayPlain: Story = {
  render: () => (
    <div className="grid gap-5 p-8">
      <Card data-testid="plain" className="p-5">
        Nur eine Karte
      </Card>
      <Card data-testid="cards" className="p-5">
        <CourseCard course={courses[3]!} className="mine" />
      </Card>
      <Card data-testid="rows">
        <CardBar>
          <Heading level={3} size="label">
            <CardLink href="#kurse">Alle Kurse</CardLink>
          </Heading>
        </CardBar>
        <RowsOf count={2} />
      </Card>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const look = (element: Element) => {
      const { boxShadow, backgroundColor, backgroundImage, position } = getComputedStyle(element);
      return { boxShadow, backgroundColor, backgroundImage, position };
    };
    const plain = look(canvas.getByTestId("plain"));
    await expect(look(canvas.getByTestId("cards"))).toEqual(plain);
    await expect(look(canvas.getByTestId("rows"))).toEqual(plain);
    await expect(look(canvasElement.querySelector(".mine")!)).not.toEqual(plain);
    // The title of a card whose rows open is a link in text.
    const lined = (link: Element) => getComputedStyle(link).textDecorationLine;
    await expect(lined(canvas.getByRole("link", { name: "Alle Kurse" }))).toBe("underline");
    await expect(lined(canvasElement.querySelector(".mine a")!)).toBe("none");
  },
};

/** The keys whose light follows the pointer, and beside them a card that is only read. */
const lights = ["Stühle flechten mit Binsen", "Abends", "Mit Material", "Nur eine Karte"];

/**
 * As a test: the light stands where the pointer is, on a card with a `CardLink` and on both cards
 * that are a choice. A card that is only read has none, wherever the pointer is on it.
 */
export const PointerLight: Story = {
  render: () => (
    <div className="grid max-w-md gap-5 p-8">
      <Card className="p-5">
        <Heading level={3} size="label">
          <CardLink href="#stuehle">{lights[0]}</CardLink>
        </Heading>
      </Card>
      <RadioGroup aria-label="Wann" defaultValue="abends">
        <RadioCard value="abends" title={lights[1]} description="Dienstags um sieben." />
      </RadioGroup>
      <CheckboxCard title={lights[2]} description="Binsen und Werkzeug liegen bereit." />
      <Card className="p-5">
        <span>{lights[3]}</span>
      </Card>
    </div>
  ),
  play: async ({ canvas, step }) => {
    const heard = (title: string) => canvas.getByText(title);
    const cardOf = (title: string) =>
      heard(title).closest<HTMLElement>(
        '[data-slot="card"], [data-slot="radio-card"], [data-slot="checkbox-card"]',
      )!;
    const move = (title: string, x: number, y: number, pointerType = "mouse") => {
      const { left, top } = cardOf(title).getBoundingClientRect();
      return fireEvent.pointerMove(heard(title), {
        ...{ clientX: left + x, clientY: top + y, pointerType, bubbles: true },
      });
    };
    const lightOf = (title: string) => getComputedStyle(cardOf(title), "::before");

    for (const title of lights.slice(0, 3)) {
      await step(`${title}: in the middle at first, then where the pointer is`, async () => {
        await expect(lightOf(title).backgroundImage).toMatch(/^radial-gradient\(240px, /);
        for (const [x, y] of [
          [24, 12],
          [140, 30],
        ] as const) {
          await move(title, x, y);
          await expect(lightOf(title).backgroundImage).toContain(`240px at ${x}px ${y}px`);
        }
        // A finger has nothing to follow.
        await move(title, 60, 20, "touch");
        await expect(lightOf(title).backgroundImage).toContain("240px at 140px 30px");
      });
    }

    await step("A card that is only read has none", async () => {
      await move(lights[3]!, 24, 12);
      await expect(lightOf(lights[3]!).content).toBe("none");
      await expect(cardOf(lights[3]!)).not.toHaveAttribute("style");
    });

    await step("A light a page draws itself reads what it wrote on the card", async () => {
      const [card, inside] = [cardOf(lights[3]!), heard(lights[3]!)];
      card.style.setProperty("--light-x", "24px");
      await expect(getComputedStyle(inside).getPropertyValue("--light-x")).toBe("24px");
      card.removeAttribute("style");
    });
  },
};
