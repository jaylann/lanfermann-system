import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { LocaleProvider } from "@/locale/locale";

import { FunnelRiver, type FunnelRiverProps } from "./funnel-river";
import {
  blood,
  choir,
  lessons,
  lessonsWhole,
  longest,
  lost,
  lostBefore,
  notes,
  nothing,
  thin,
  tools,
  trees,
  usual,
} from "./river-across-data";
import { change, InCard, points } from "./river-story-data";

const WIDE = "w-[74rem] max-w-full";

// The figure runs across, one flow of the page's width. Its card and its data are `InCard`'s and
// `river-across-data.ts`'s.
const meta = {
  title: "Components/FunnelRiverAcross",
  component: FunnelRiver,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1280, height: 520 }, target: "[data-slot=funnel-river-way]" },
  },
  args: { direction: "across", ...lost, "aria-label": "Fundsachen" },
} satisfies Meta<typeof FunnelRiver>;

export default meta;
type Story = StoryObj<typeof meta>;

const inCard = (title: string, className = WIDE) =>
  function Card(args: FunnelRiverProps) {
    return (
      <InCard title={title} className={className}>
        <FunnelRiver {...args} aria-label={title} />
      </InCard>
    );
  };

export const Default: Story = { render: inCard("Fundsachen seit Juli") };

/** With the river's colours: Indigo water, and a fault's is amber. */
export const Accent: Story = {
  args: { tone: "accent" },
  render: inCard("Fundsachen seit Juli"),
};

/** Two steps nobody has counted yet, some who still wait, a fault, and a part nobody can judge. */
export const Uncounted: Story = {
  args: trees,
  render: inCard("Stadtbäume, Pflanzjahr 2024"),
};

export const UncountedAccent: Story = {
  args: { ...trees, tone: "accent" },
  render: inCard("Stadtbäume, Pflanzjahr 2024"),
};

export const TwoSteps: Story = {
  args: { ...blood, doors: [], ends: undefined },
  parameters: { visual: { viewport: { width: 640, height: 480 } } },
  render: inCard("Blutspende im Herbst", "w-[36rem] max-w-full"),
};

export const Thin: Story = {
  args: { ...thin, doors: [] },
  parameters: { visual: { viewport: { width: 900, height: 520 } } },
  render: inCard("Keimprobe der Samenbank", "w-[52rem] max-w-full"),
};

/**
 * Nine doors, one of them two people wide, and some who came through none; long names, and a last
 * step nobody has reached yet.
 */
export const LongNames: Story = {
  args: { ...longest, ends: undefined, words: { rest: "ohne Angabe" } },
  parameters: { visual: { viewport: { width: 1280, height: 640 } } },
  render: inCard("Bewerbungen seit Januar"),
};

/**
 * Seven steps: their shares stand under the counts. Two start a new count, one counts nobody, and
 * who left without a reason is a stream that says just that.
 */
export const Reasons: Story = {
  args: { ...tools, doors: [], ends: undefined, height: 160 },
  parameters: { visual: { viewport: { width: 1280, height: 520 } } },
  render: inCard("Leihladen im Herbst"),
};

/** The same in the river's colours: what can be put right is amber, what broke is red. */
export const ReasonsAccent: Story = {
  args: { ...Reasons.args, tone: "accent" },
  parameters: Reasons.parameters!,
  render: inCard("Leihladen im Herbst"),
};

/** A door nobody has counted, and one that does not join. */
export const Doors: Story = {
  args: { ...choir, ends: undefined, height: 150 },
  parameters: { visual: { viewport: { width: 1100, height: 460 } } },
  render: inCard("Anmeldungen zum Projektchor", "w-[62rem] max-w-full"),
};

/**
 * The doors named are not all, nor are the parts of the end; and nobody counts the middle step, so who
 * left on either side of it leaves in one place.
 */
export const Partly: Story = {
  args: {
    doors: [
      { name: "Plakat", data: [{ name: "Angefragt", value: 143 }] },
      { name: "Vereine", data: [{ name: "Angefragt", value: 84 }] },
    ],
    data: [
      { name: "Angefragt", value: 356 },
      { name: "Geprüft", value: null, left: [{ name: "kein Gewerbe", value: 31, waits: true }] },
      { name: "Platz bekommen", value: 219, left: [{ name: "zu spät", value: 62 }] },
    ],
    ends: {
      data: [
        { name: "Trödel", value: 93 },
        { name: "Essen", value: 38 },
      ],
    },
    words: { rest: "ohne Angabe" },
    height: 160,
  },
  parameters: { visual: { viewport: { width: 1000, height: 480 } } },
  render: inCard("Stände auf dem Flohmarkt", "w-[58rem] max-w-full"),
};

/** What each step changed by, what one of it is worth, and the one to look at. */
export const Figures: Story = {
  args: {
    doors: [],
    ends: undefined,
    height: 140,
    data: [
      { name: "Angefragt", value: 684, change: change(12) },
      {
        name: "Angebot geschickt",
        value: 402,
        change: change(-6),
        detail: "je 640\u00a0€",
        rateChange: points(-9),
        left: [
          { name: "zu weit weg", value: 171 },
          { name: "ohne Antwort", value: 111 },
        ],
      },
      {
        name: "Beauftragt",
        value: 96,
        rateDecimals: 1,
        left: [{ name: "abgelehnt", value: 306, remark: "drei von vier am Preis" }],
      },
    ],
    mark: { step: "Beauftragt", note: "sonst jedes dritte Angebot" },
  },
  parameters: { visual: { viewport: { width: 1100, height: 460 } } },
  render: inCard("Anfragen im Quartal", "w-[62rem] max-w-full"),
};

/** The widths are shares of what is usual, not counts: nobody falls out of such a river. */
export const Usual: Story = {
  args: { ...usual, doors: [], ends: undefined, height: 120 },
  parameters: { visual: { viewport: { width: 1000, height: 400 } } },
  render: inCard("Konzertabend", "w-[56rem] max-w-full"),
};

/** One step, and what it falls into. */
export const OneStep: Story = {
  args: {
    doors: [],
    height: 120,
    data: [{ name: "Rückmeldungen", value: 318 }],
    ends: {
      data: [
        { name: "Lob", value: 142 },
        { name: "Fragen", value: 109 },
        { name: "Beschwerden", value: 67 },
      ],
    },
  },
  parameters: { visual: { viewport: { width: 640, height: 320 } } },
  render: inCard("Post an die Redaktion", "w-[34rem] max-w-full"),
};

/** Nothing has come yet: every step says so, and there is no water. */
export const Nothing: Story = {
  args: { ...nothing, ends: undefined },
  parameters: { visual: { viewport: { width: 800, height: 320 } } },
  render: inCard("Spenden im Januar", "w-[44rem] max-w-full"),
};

/** A share chosen: its way is lit, and everything else steps back. */
export const Chosen: Story = {
  args: { defaultSelected: "owner" },
  parameters: {
    visual: {
      target: "[data-slot=funnel-river-way]",
      motion: [{ name: "choose", click: "[data-step='step 1'] [data-slot=funnel-river-way]" }],
    },
  },
  render: inCard("Fundsachen seit Juli"),
};

/** In the river's colours the one that is chosen is the deepest Indigo. */
export const ChosenAccent: Story = {
  args: { defaultSelected: "answer", tone: "accent" },
  render: inCard("Fundsachen seit Juli"),
};

/** The place of a river beside an opened pane: 710px of the 750 of its card. */
const BESIDE = "w-[46.875rem] max-w-full";

/**
 * Beside an opened pane it still runs across, closer: the shares stand under the counts, and who
 * leaves lands one under another, the fewest the deepest.
 */
export const BesideAPane: Story = {
  args: { ...lessons, doors: [], ends: undefined, defaultSelected: null },
  parameters: { visual: { viewport: { width: 820, height: 600 } } },
  render: inCard("Probestunden im Schuljahr", BESIDE),
};

/** With doors and an end as well: each name stands over its count, and beside that what it is worth. */
export const BesideAPaneWhole: Story = {
  args: { defaultSelected: "answer" },
  parameters: { visual: { viewport: { width: 820, height: 520 } } },
  render: inCard("Fundsachen seit Juli", BESIDE),
};

/** Steps nobody has counted, who still waits, a fault and a part nobody can judge, closer. */
export const BesideAPaneAccent: Story = {
  args: { ...trees, tone: "accent" },
  parameters: { visual: { viewport: { width: 960, height: 520 } } },
  render: inCard("Stadtbäume, Pflanzjahr 2024", "w-[55.5rem] max-w-full"),
};

/** No room across: it runs down, and who leaves turns off to their words. */
export const Phone: Story = {
  args: { defaultSelected: "owner" },
  parameters: { visual: { viewport: { width: 390, height: 1160 } } },
  render: inCard("Fundsachen seit Juli", "w-[22rem] max-w-full"),
};

export const PhoneAccent: Story = {
  args: { ...trees, tone: "accent" },
  parameters: { visual: { viewport: { width: 390, height: 960 } } },
  render: inCard("Stadtbäume, Pflanzjahr 2024", "w-[22rem] max-w-full"),
};

export const PhoneLongNames: Story = {
  args: { ...longest, ends: undefined, words: { rest: "ohne Angabe" } },
  parameters: { visual: { viewport: { width: 390, height: 1040 } } },
  render: inCard("Bewerbungen seit Januar", "w-[22rem] max-w-full"),
};

export const PhoneReasons: Story = {
  args: { ...tools, doors: [], ends: undefined },
  parameters: { visual: { viewport: { width: 390, height: 980 } } },
  render: inCard("Leihladen im Herbst", "w-[22rem] max-w-full"),
};

export const PhoneDoors: Story = {
  args: { ...choir, ends: undefined },
  parameters: { visual: { viewport: { width: 390, height: 780 } } },
  render: inCard("Anmeldungen zum Projektchor", "w-[22rem] max-w-full"),
};

/** Another half year: the banks move to where they stand then, and the counts roll. */
export const Moving: Story = {
  args: { drawIn: false },
  parameters: { visual: { motion: [{ name: "period", click: "button[data-step=period]" }] } },
  render: function Render(args) {
    const [isEarlier, setEarlier] = useState(false);
    return (
      <InCard
        title="Fundsachen"
        className={WIDE}
        action={
          <Button
            variant="secondary"
            size="sm"
            data-step="period"
            onClick={() => setEarlier(!isEarlier)}
          >
            Anderes Halbjahr
          </Button>
        }
      >
        <FunnelRiver {...args} {...(isEarlier ? lostBefore : lost)} aria-label="Fundsachen" />
      </InCard>
    );
  },
};

/** The words the river says by itself follow the locale; the data are the caller's. */
export const English: Story = {
  args: { ...trees, tone: "accent" },
  render: (args) => (
    <LocaleProvider locale="en">{inCard("Town trees planted in 2024")(args)}</LocaleProvider>
  ),
};

const sections = (root: HTMLElement, which: string) =>
  [...root.querySelectorAll<HTMLElement>(`[data-slot="funnel-river-section"]${which}`)].filter(
    (section) => section.checkVisibility(),
  );

/** The ways are keys one after the other; space chooses one, and lets go of it again. */
export const Keyboard: Story = {
  args: { onSelectedChange: fn(), ends: { ...lost.ends, data: lost.ends!.data } },
  render: inCard("Fundsachen seit Juli"),
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const river = canvas.getByRole("group", { name: "Fundsachen seit Juli" });
    for (const name of ["Eingänge", "Bis zur Abholung", "Nach „Abgegeben“ nicht weiter"]) {
      await expect(within(river).getAllByRole("list", { name })).toHaveLength(1);
    }
    const ways = within(river).getAllByRole("button");
    await expect(ways).toHaveLength(3);
    await expect(ways[0]).toHaveAccessibleName(/^38\s%\s+bis „Besitzer gefunden“$/);

    await userEvent.tab();
    await userEvent.tab();
    await expect(ways[1]).toHaveFocus();
    // The keyboard lights what it stands on, as the pointer does.
    await waitFor(() => expect(sections(canvasElement, "[data-lit]")).toHaveLength(2));
    await userEvent.keyboard(" ");
    await expect(args.onSelectedChange).toHaveBeenLastCalledWith("answer");
    await expect(ways[1]).toHaveAttribute("aria-pressed", "true");
    await expect(sections(canvasElement, "[data-chosen]")).toHaveLength(1);

    // One way at a time.
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    await expect(args.onSelectedChange).toHaveBeenLastCalledWith("fetched");
    await expect(ways[1]).toHaveAttribute("aria-pressed", "false");
    await expect(ways[2]).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard("{Enter}");
    await expect(args.onSelectedChange).toHaveBeenLastCalledWith(null);
    await expect(sections(canvasElement, "[data-chosen]")).toHaveLength(0);
  },
};

/** Pointed at, a way and who did not go it are lit together, and the rest steps back. */
export const Pointing: Story = {
  args: { onPointerOver: fn() },
  render: inCard("Fundsachen seit Juli"),
  play: async ({ args, canvasElement, userEvent }) => {
    // Both figures are in the page; the pointer meets the one that is shown.
    const wide = within(canvasElement.querySelector<HTMLElement>("[data-slot=funnel-river-wide]")!);
    await expect(sections(canvasElement, "[data-quiet]")).toHaveLength(0);
    await userEvent.hover(wide.getByText("ohne Hinweis"));
    await waitFor(() => expect(sections(canvasElement, "[data-lit]")).toHaveLength(2));
    await expect(sections(canvasElement, "[data-quiet]").length).toBeGreaterThan(8);
    // A page may listen as well.
    await expect(args.onPointerOver).toHaveBeenCalled();
    await userEvent.hover(wide.getByText("Taschen"));
    await waitFor(() => expect(sections(canvasElement, "[data-lit]")).toHaveLength(1));
    await userEvent.unhover(wide.getByText("Taschen"));
    await waitFor(() => expect(sections(canvasElement, "[data-quiet]")).toHaveLength(0));
  },
};

const flows = {
  ...{ lost, trees, blood, thin, longest, tools, choir, usual, nothing },
  ...{ lessons, lessonsWhole, notes, "notes alone": { data: notes.data } },
};
/** From which width of its place a figure of a river is shown, in px. */
const turnOf = (figure: HTMLElement) =>
  Number(/@min-\[([\d.]+)rem\]\/river:grid/.exec(figure.className)![1]) * 16;

/**
 * At the widths it turns at, no word leaves the figure or lies on another one and none makes it wider
 * than its place, whatever the flow and whether its ways are keys or not.
 */
export const Fits: Story = {
  render: () => (
    <div className="flex flex-col gap-10">
      {Object.entries(flows).flatMap(([name, flow]) =>
        [undefined, null].map((selected) => {
          const label = selected === null ? `${name}, with keys` : name;
          return (
            <FunnelRiver
              key={label}
              direction="across"
              drawIn={false}
              defaultSelected={selected}
              aria-label={label}
              {...flow}
            />
          );
        }),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const river of canvasElement.querySelectorAll<HTMLElement>("[data-slot=funnel-river]")) {
      const name = river.getAttribute("aria-label");
      const figures = [...river.querySelectorAll<HTMLElement>(":scope > div")];
      const wide = figures[0]!;
      const down = figures.at(-1)!;
      // One that has room across in the narrowest place has no closer form.
      const close = figures.length === 3 ? figures[1]! : down;
      const [from, soon] = [turnOf(wide), turnOf(close === down ? wide : close)];
      // A pixel narrower it stands closer, and a pixel narrower than that has room it runs down, on
      // any phone.
      for (const [width, shown] of [
        [from, wide],
        [from - 1, close],
        [soon, close === down ? wide : close],
        [soon - 1, down],
        [288, down],
      ] as const) {
        river.style.width = `${width}px`;
        for (const figure of figures)
          await expect(figure.checkVisibility(), `${name} at ${width}`).toBe(figure === shown);
        await expect(crowded(river), `${name} at ${width}`).toEqual([]);
        await expect(
          shown.scrollWidth - shown.clientWidth,
          `${name} at ${width}`,
        ).toBeLessThanOrEqual(0);
      }
    }
  },
};

/**
 * A pane opens beside it and it stays a river across, no more than a few lines higher; its ways are
 * the same keys there, and point at the same water.
 */
export const PaneOpens: Story = {
  args: { onSelectedChange: fn() },
  render: inCard("Fundsachen seit Juli", "w-[70rem]"),
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    await document.fonts.ready;
    const river = canvas.getByRole("group", { name: "Fundsachen seit Juli" });
    const highAt = (width: number) => {
      river.style.width = `${width}px`;
      return river.getBoundingClientRect().height;
    };
    const [open, beside] = [highAt(1100), highAt(710)];
    await expect(beside - open).toBeLessThan(5 * 20);
    await expect(beside).toBeLessThan(highAt(600) / 2);
    highAt(710);

    const close = within(river.querySelector<HTMLElement>("[data-slot=funnel-river-close]")!);
    const ways = within(river).getAllByRole("button");
    await expect(ways).toHaveLength(3);
    await userEvent.click(ways[0]!);
    await expect(args.onSelectedChange).toHaveBeenLastCalledWith("owner");
    await expect(sections(canvasElement, "[data-chosen]")).toHaveLength(1);
    await userEvent.click(ways[0]!);
    // Who did not go on is lit with the way they did not go.
    await userEvent.hover(close.getByText("ohne Hinweis"));
    await waitFor(() => expect(sections(canvasElement, "[data-lit]")).toHaveLength(2));
    await userEvent.unhover(close.getByText("ohne Hinweis"));
  },
};

/**
 * Two who left at one line and are called the same, each with a link of its own: from form to form they
 * stand in another order.
 */
const linked = lost.data.map((step) =>
  step.key === "owner"
    ? {
        ...step,
        left: [
          { key: "phone", name: "nicht erreicht", value: 1_830, href: "#per-telefon" },
          { key: "post", name: "nicht erreicht", value: 200, href: "#per-post" },
        ],
      }
    : step,
);

/** A page where a way opens a pane beside the river, which then has less room. */
function PageWithPane(args: FunnelRiverProps) {
  const [step, setStep] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-start gap-6">
      <div className="flex" style={{ width: 1100 }}>
        <FunnelRiver
          {...args}
          aria-label="Fundsachen seit Juli"
          selected={step}
          onSelectedChange={setStep}
          className="flex-1"
        />
        {step !== null && <div style={{ width: 400 }} />}
      </div>
      <Button onClick={() => setStep(step === null ? "owner" : null)}>Details</Button>
    </div>
  );
}

/**
 * The keyboard's place stays on its key as the river changes its form, and the page where it is; who
 * has gone on to something else is left alone.
 */
export const FocusStays: Story = {
  args: { data: linked, ends: undefined },
  render: (args) => <PageWithPane {...args} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const river = canvas.getByRole("group", { name: "Fundsachen seit Juli" });
    const figure = (form: "wide" | "close" | "down") =>
      within(river.querySelector<HTMLElement>(`[data-slot=funnel-river-${form}]`)!);
    const wayIn = (form: "wide" | "close" | "down", at: number) =>
      figure(form).getAllByRole("button", { hidden: true })[at];
    await expect(wayIn("wide", 0)).toBeVisible();
    const { scrollY } = window;

    // The press itself takes the room, and gives it back.
    wayIn("wide", 1)!.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(wayIn("close", 1)).toHaveFocus());
    await expect(wayIn("close", 1)).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(wayIn("wide", 1)).toHaveFocus());
    await expect(wayIn("wide", 1)).toHaveAttribute("aria-pressed", "false");

    const post = (form: "wide" | "close" | "down") =>
      river.querySelector(`[data-slot=funnel-river-${form}] a[href="#per-post"]`);
    // Tab goes on from there. A link keeps the focus as well, down to the river that runs down.
    await userEvent.tab();
    await expect(post("wide")).toHaveFocus();
    for (const [width, form] of [
      ["700px", "close"],
      ["360px", "down"],
      ["", "wide"],
    ] as const) {
      river.style.flex = width && `0 0 ${width}`;
      await waitFor(() => expect(post(form)).toHaveFocus());
    }
    // So it does where the browser takes the focus from the hidden key before the river hears of it.
    wayIn("wide", 2)!.focus();
    river.style.flex = "0 0 700px";
    wayIn("wide", 2)!.blur();
    await waitFor(() => expect(wayIn("close", 2)).toHaveFocus());
    river.style.flex = "";
    await waitFor(() => expect(wayIn("wide", 2)).toHaveFocus());
    await expect(window.scrollY).toBe(scrollY);

    // Elsewhere on the page, and nowhere.
    const elsewhere = canvas.getByRole("button", { name: "Details" });
    const settled = () => new Promise((done) => setTimeout(done, 100));
    await userEvent.click(elsewhere);
    await waitFor(() => expect(wayIn("close", 0)).toBeVisible());
    await settled();
    await expect(elsewhere).toHaveFocus();
    wayIn("close", 0)!.focus();
    wayIn("close", 0)!.blur();
    elsewhere.click();
    await waitFor(() => expect(wayIn("wide", 0)).toBeVisible());
    await settled();
    await expect(canvasElement.ownerDocument.body).toHaveFocus();
  },
};

/** The words of a river that leave it or lie on each other. */
function crowded(river: HTMLElement): string[] {
  const room = river.getBoundingClientRect();
  const texts = document.createTreeWalker(river, NodeFilter.SHOW_TEXT);
  const said: { text: string; box: DOMRect }[] = [];
  while (texts.nextNode()) {
    const { parentElement: own, textContent: text } = texts.currentNode;
    if (!own || !text?.trim() || !own.checkVisibility() || own.closest(".sr-only")) continue;
    // The digits of a count roll in boxes of their own.
    if (own.closest("[data-slot=funnel-river-step-count]")) continue;
    const range = document.createRange();
    range.selectNodeContents(texts.currentNode);
    for (const box of range.getClientRects()) said.push({ text: text.trim(), box });
  }
  for (const count of river.querySelectorAll<HTMLElement>("[data-slot=funnel-river-step-count]")) {
    if (count.checkVisibility()) said.push({ text: "count", box: count.getBoundingClientRect() });
  }
  const leaves = said.filter(({ box }) => box.left < room.left - 1 || box.right > room.right + 1);
  const lies = said.flatMap((one, at) =>
    said
      .slice(at + 1)
      .filter(
        ({ box }) =>
          Math.min(box.right, one.box.right) - Math.max(box.left, one.box.left) > 1 &&
          Math.min(box.bottom, one.box.bottom) - Math.max(box.top, one.box.top) > 3,
      )
      .map(({ text }) => `${one.text} on ${text}`),
  );
  return [...leaves.map(({ text }) => `${text} leaves`), ...lies];
}
