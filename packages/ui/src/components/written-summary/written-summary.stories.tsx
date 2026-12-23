import {
  Clock01Icon,
  Layers01Icon,
  RefreshIcon,
  RulerIcon,
  Tag01Icon,
  TextFontIcon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";

import {
  type WrittenColor,
  type WrittenMark,
  type WrittenPart,
  WrittenProvenance,
  WrittenSummary,
  WrittenText,
  type WrittenTextProps,
} from "./written-summary";

const meta = {
  title: "Components/WrittenSummary",
  component: WrittenSummary,
  parameters: {
    visual: { viewport: { width: 760, height: 520 } },
  },
} satisfies Meta<typeof WrittenSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A picture drawn here, so no story waits for the network. */
const picture = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

const avatar = picture(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#e7c9a9"/><circle cx="20" cy="16" r="7.5" fill="#7a4a2b"/><path d="M5 40c1-9 7-14 15-14s14 5 15 14z" fill="#3d4a8f"/></svg>`,
);
const network = picture(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#0a66c2"/><rect x="9" y="20" width="5" height="11" rx="1" fill="#fff"/><rect x="17.500" y="13" width="5" height="18" rx="1" fill="#fff"/><rect x="26" y="9" width="5" height="22" rx="1" fill="#fff"/></svg>`,
);
const thumbnail = picture(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#cfe4f2"/><path d="M0 30l12-12 9 8 7-6 12 11v9H0z" fill="#5c8a6b"/><circle cx="29" cy="11" r="4.500" fill="#f3c44f"/></svg>`,
);

const typical = "Üblich ist die Interaktion des mittleren Beitrags in diesen vier Wochen.";

/** The Posts example: what works, from a month of posts. */
const POSTS: WrittenPart[][] = [
  [
    "In den letzten vier Wochen liefen ",
    { text: "Karussells", mark: { icon: Layers01Icon }, color: "success", label: "Gut" },
    " am besten: Sie erreichten ",
    {
      text: "1,75× üblich",
      mark: { trend: "up" },
      color: "success",
      numeric: true,
      detail: typical,
    },
    ". Am stärksten war ",
    { text: "Dienstag, 8 Uhr", mark: { icon: Clock01Icon }, color: "success", label: "Gut" },
    ", vor allem auf ",
    {
      text: "LinkedIn",
      mark: { image: network, shape: "square" },
      color: 4,
      onClick: () => {},
    },
    ".",
  ],
  [
    { text: "Reine Textbeiträge", mark: { icon: TextFontIcon }, color: "danger", label: "Schwach" },
    " blieben mit ",
    {
      text: "0,39× üblich",
      mark: { trend: "down" },
      color: "danger",
      numeric: true,
      detail: typical,
    },
    " deutlich zurück, ebenso alles, was nach ",
    { text: "18 Uhr", mark: { icon: Clock01Icon }, color: "danger", label: "Schwach" },
    " erschien.",
  ],
  [
    "Behalte ",
    { text: "#bauwesen", mark: { icon: Tag01Icon } },
    " und eine Länge von ",
    { text: "600 bis 900 Zeichen", mark: { icon: RulerIcon }, color: "accent" },
    " bei. Der stärkste Beitrag kam von ",
    { text: "Mara Lindqvist", mark: { image: avatar }, href: "#beitrag" },
    ".",
  ],
];

/** A long text, to judge the pace of the writing. */
const LONG: WrittenPart[][] = [
  ...POSTS,
  [
    "Über das Quartal gesehen wächst die Reichweite gleichmäßig. ",
    { text: "Videos", color: 2, mark: { image: thumbnail, shape: "square" } },
    " tragen dazu weniger bei als erwartet: Sie werden zwar oft gezeigt, aber selten bis zum Ende gesehen. Wer ein Video veröffentlicht, sollte die ersten drei Sekunden für die Aussage nutzen und den Rest für den Beleg.",
  ],
  [
    "Zwei Dinge fallen außerdem auf. Erstens antworten Leserinnen und Leser häufiger, wenn ein Beitrag mit einer Frage endet; das gilt für jede Form. Zweitens verlieren Beiträge, die an einem ",
    { text: "Freitagnachmittag", mark: { icon: Clock01Icon }, color: "warning" },
    " erscheinen, fast die Hälfte ihrer Reichweite bis zum Montag. Für die nächsten vier Wochen heißt das: drei Karussells in der Woche, jeweils am Vormittag, und Textbeiträge nur dort, wo sie eine Frage stellen.",
  ],
];

const NOW = "2026-12-17T19:30:00+01:00";
const AT = "2026-12-17T18:08:00+01:00";

const again = (
  <Button variant="quiet" size="sm">
    <Icon icon={RefreshIcon} size={14} />
    Neu schreiben
  </Button>
);

const foot = (
  <WrittenProvenance by="Claude" ai at={AT} now={NOW}>
    aus 111 Beiträgen, 18. Nov. bis 17. Dez.
  </WrittenProvenance>
);

function Summary({
  paragraphs = POSTS,
  title = "Was funktioniert",
  ...text
}: Partial<WrittenTextProps> & { title?: string }) {
  return (
    <WrittenSummary title={title} actions={again} footer={foot} className="w-full">
      <WrittenText paragraphs={paragraphs} {...text} />
    </WrittenSummary>
  );
}

/** The Posts example, written in when it appears. */
export const Default: Story = {
  args: { title: "Was funktioniert" },
  render: () => <Summary />,
};

const COLORS: readonly [string, WrittenColor][] = [
  ["Neutral", "neutral"],
  ["Akzent", "accent"],
  ["Info", "info"],
  ["Erfolg", "success"],
  ["Warnung", "warning"],
  ["Gefahr", "danger"],
  ["Serie 1", 1],
  ["Serie 2", 2],
  ["Serie 3", 3],
  ["Serie 4", 4],
  ["Serie 5", 5],
  ["Serie 6", 6],
];

const MARKS: readonly [string | undefined, WrittenMark | undefined][] = [
  ["Karussells", undefined],
  ["Dienstag, 8 Uhr", { icon: Clock01Icon }],
  ["Mara Lindqvist", { image: avatar }],
  ["LinkedIn", { image: network, shape: "square" }],
  ["1,75× üblich", { trend: "up" }],
  ["0,39× üblich", { trend: "down" }],
  [undefined, { icon: Tag01Icon }],
];

/**
 * Every combination a callout can be: each colour with words alone, a symbol, a round and a
 * square picture, the arrow of a figure, and a mark alone.
 */
export const Combinations: Story = {
  args: { title: "Kombinationen" },
  parameters: { visual: { viewport: { width: 1290, height: 700 } } },
  render: () => (
    <WrittenText
      writeIn={false}
      paragraphs={COLORS.map(([colorName, color]) => [
        `${colorName}: `,
        ...MARKS.flatMap(([text, mark]): WrittenPart[] => [
          { text, mark, color, numeric: mark !== undefined && "trend" in mark },
          " ",
        ]),
      ])}
    />
  ),
};

/** Callouts with what may stand right behind one: `press` makes each of them open or act. */
const closed = (press: boolean): WrittenPart[][] => {
  const does = press ? { detail: typical } : {};
  return [
    [
      "Die Aufrufe fielen um ",
      { text: "16.882", numeric: true, ...does },
      ", fast ganz auf der ",
      { text: "Startseite", color: "accent", ...does },
      ". Dort blieb vor allem eines aus: ",
      { text: "Besuche über die Suche nach dem Namen", color: "danger", ...does },
      ", am deutlichsten am ",
      { text: "Sonntag", mark: { icon: Clock01Icon }, color: "warning", ...does },
      ".",
    ],
    [
      "Gehalten hat sich ein Beitrag (",
      { text: "1,05× üblich", mark: { trend: "flat" }, numeric: true, ...does },
      "). Seine Frage war: „Was kostet ein ",
      { text: "Umbau", color: "info", ...does },
      "?“ Und die Antwort: „Weniger als ein ",
      { text: "Neubau", color: 3, ...does },
      "“; mehr dazu bei ",
      { text: "Mara Lindqvist", mark: { image: avatar }, ...does },
      "…",
    ],
  ];
};

/**
 * A comma, a full stop, any closing mark right behind a callout stands as close to its last
 * letter as in a plain sentence, on the end of its wash. Above, callouts that only stand; in the
 * middle, ones that open; below, at running text's size.
 */
export const ClosingMarks: Story = {
  args: { title: "Was sich verändert hat" },
  parameters: {
    visual: {
      viewport: { width: 640, height: 720 },
      target: 'button[data-slot="written-callout"]',
    },
  },
  render: () => (
    <div className="flex flex-col gap-8">
      <WrittenText writeIn={false} paragraphs={closed(false)} />
      <WrittenText writeIn={false} paragraphs={closed(true)} />
      <WrittenText writeIn={false} size="body" paragraphs={closed(false)} />
    </div>
  ),
};

/** At running text's size the callouts keep their proportions: everything is cut in `em`. */
export const Body: Story = {
  args: { title: "Was funktioniert" },
  render: () => <Summary size="body" writeIn={false} />,
};

function Acting() {
  const [channel, setChannel] = useState<string | null>(null);
  const paragraphs: WrittenPart[][] = [
    [
      "Ein Callout kann etwas erklären: ",
      {
        text: "1,75× üblich",
        mark: { trend: "up" },
        color: "success",
        numeric: true,
        detail: typical,
      },
      ". Es kann irgendwohin führen: ",
      { text: "Mara Lindqvist", mark: { image: avatar }, href: "#beitrag" },
      ". Es kann etwas tun: ",
      {
        text: "LinkedIn",
        mark: { image: network, shape: "square" },
        color: 4,
        onClick: () => setChannel((now) => (now === null ? "LinkedIn" : null)),
      },
      ". Und es kann mehr zeigen als einen Satz: ",
      {
        text: "Der stärkste Beitrag",
        mark: { image: thumbnail, shape: "square" },
        color: "accent",
        href: "#beitrag",
        detail: (
          <span className="flex w-56 flex-col gap-2">
            <img src={thumbnail} alt="" className="aspect-video w-full rounded-sm object-cover" />
            <span className="font-medium text-fg">Fünf Fehler bei der Bauabnahme</span>
            <span className="text-fg-muted">Karussell, 9. Dez. · 4.212 Aufrufe</span>
          </span>
        ),
      },
      ".",
    ],
  ];
  return (
    <div className="flex w-full flex-col gap-3">
      <WrittenSummary title="Was ein Callout tun kann">
        <WrittenText paragraphs={paragraphs} writeIn={false} />
      </WrittenSummary>
      <p role="status" className="text-sm text-fg-muted">
        {channel === null ? "Kein Filter gesetzt." : `Gefiltert nach ${channel}.`}
      </p>
    </div>
  );
}

/**
 * What a callout can do: open an explanation on hover, focus and tap; lead somewhere as a
 * link; act on a press; and open a small sheet with more than a sentence, while still being
 * a link.
 */
export const Actions: Story = {
  args: { title: "Was ein Callout tun kann" },
  render: () => <Acting />,
};

function Replay() {
  const [run, setRun] = useState(0);
  return (
    <div className="flex w-full flex-col items-start gap-4">
      <Button
        variant="secondary"
        size="sm"
        data-testid="again"
        onClick={() => setRun((n) => n + 1)}
      >
        <Icon icon={RefreshIcon} size={14} />
        Noch einmal schreiben
      </Button>
      <Summary key={run} />
    </div>
  );
}

/**
 * Written in: the words fade in where they will stand, each arriving in the accent and drying
 * to the text colour; a callout's words come first, then its wash is drawn in behind them.
 * Press the key to see it again.
 */
export const WrittenIn: Story = {
  args: { title: "Was funktioniert" },
  parameters: {
    visual: {
      viewport: { width: 760, height: 580 },
      motion: [{ name: "write", click: '[data-testid="again"]', frames: 10 }],
    },
  },
  render: () => <Replay />,
};

/** A long text is pressed, so its last word begins within 2.4 seconds. */
export const Long: Story = {
  args: { title: "Was funktioniert" },
  parameters: { visual: { viewport: { width: 760, height: 900 } } },
  render: () => <Summary paragraphs={LONG} />,
};

/** A text where most of what is set off does badly: the red must not shout. */
export const BadHeavy: Story = {
  args: { title: "Was nicht funktioniert" },
  render: () => (
    <Summary
      title="Was nicht funktioniert"
      writeIn={false}
      paragraphs={[
        [
          "Diesen Monat blieb fast alles unter dem Üblichen. ",
          { text: "Videos", mark: { image: thumbnail, shape: "square" }, color: "danger" },
          " erreichten nur ",
          { text: "0,31× üblich", mark: { trend: "down" }, color: "danger", numeric: true },
          ", ",
          { text: "Textbeiträge", mark: { icon: TextFontIcon }, color: "danger" },
          " ",
          { text: "0,39×", mark: { trend: "down" }, color: "danger", numeric: true },
          " und Beiträge am ",
          { text: "Wochenende", mark: { icon: Clock01Icon }, color: "danger" },
          " ",
          { text: "0,22×", mark: { trend: "down" }, color: "danger", numeric: true },
          ".",
        ],
        [
          "Gehalten haben sich allein ",
          { text: "Karussells", mark: { icon: Layers01Icon }, color: "success" },
          " mit ",
          { text: "1,05× üblich", mark: { trend: "flat" }, numeric: true },
          ".",
        ],
      ]}
    />
  ),
};

/** On a phone: a short callout keeps to the line, and a line breaks before one, never inside it. */
export const Phone: Story = {
  args: { title: "Was funktioniert" },
  parameters: { visual: { viewport: { width: 390, height: 900 } } },
  render: () => <Summary writeIn={false} />,
};

const explained: WrittenPart[][] = [
  [
    "Karussells erreichten ",
    {
      text: "1,75× üblich",
      mark: { trend: "up" },
      color: "success",
      numeric: true,
      detail: typical,
      detailDefaultOpen: true,
    },
    " und liefen damit am besten.",
  ],
];

/** A callout's explanation, open. */
export const DetailOpen: Story = {
  args: { title: "Was funktioniert" },
  parameters: { visual: { viewport: { width: 760, height: 360 } } },
  render: () => (
    <div className="flex w-full flex-col justify-end pt-24">
      <Summary paragraphs={explained} writeIn={false} />
    </div>
  ),
};

/** The keyboard path: Tab reaches a callout that does something, Enter opens its explanation. */
export const Keyboard: Story = {
  args: { title: "Was funktioniert" },
  render: () => (
    <WrittenSummary title="Was funktioniert" className="w-full">
      <WrittenText
        writeIn={false}
        paragraphs={[
          [
            "Karussells erreichten ",
            { text: "1,75× üblich", mark: { trend: "up" }, color: "success", detail: typical },
            ", vor allem am ",
            { text: "Dienstag", mark: { icon: Clock01Icon }, color: "success" },
            ".",
          ],
        ]}
      />
    </WrittenSummary>
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const page = within(canvasElement.ownerDocument.body);
    const figure = canvas.getByRole("button", { name: /1,75× üblich/ });

    await step(
      "the arrow is said in words, and a callout that only stands is no control",
      async () => {
        await expect(figure).toHaveAccessibleName("Gestiegen: 1,75× üblich");
        await expect(canvas.getAllByRole("button")).toHaveLength(1);
      },
    );

    await step("Tab lands on the callout that explains itself", async () => {
      await userEvent.tab();
      await expect(figure).toHaveFocus();
    });

    await step("Enter opens the explanation", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(page.getByText(typical)).toBeVisible());
    });

    await step("Escape closes it and the focus is back on the callout", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(page.queryByText(typical)).toBeNull());
      await expect(figure).toHaveFocus();
    });
  },
};

const good = { color: "success", label: "Gut", mark: { icon: Layers01Icon } } as const;
const weak = { color: "danger", label: "Schwach", mark: { icon: TextFontIcon } } as const;

/** Callouts a model wrote longer than one should be, between short ones. */
const WORDY: WrittenPart[][] = [
  [
    "In den letzten vier Wochen liefen ",
    {
      text: "Karussells mit fünf bis sieben Bildern und klarem Auftakt",
      ...good,
      detail: typical,
    },
    " am besten: Sie erreichten ",
    {
      text: "1,75× üblich",
      mark: { trend: "up" },
      color: "success",
      numeric: true,
      detail: typical,
    },
    ". Dazu kommen ",
    { text: "Kurze Videos vom Bau", mark: { image: thumbnail, shape: "square" }, color: 2 },
    ", vor allem am ",
    { text: "Dienstag, 8 Uhr", mark: { icon: Clock01Icon }, color: "success", label: "Gut" },
    ".",
  ],
  [
    { text: "Ankündigungen ohne Bild, die nur auf die Website verweisen", ...weak },
    ", ",
    {
      text: "Glückwünsche und Feiertagsgrüße, die auch jeder andere so schreibt",
      ...weak,
      mark: { icon: Tag01Icon },
      onClick: () => {},
    },
    " blieben mit ",
    {
      text: "0,39× so vielen Kommentaren wie der mittlere Beitrag im Monat",
      mark: { trend: "down" },
      color: "danger",
      numeric: true,
      detail: typical,
    },
    " deutlich zurück.",
  ],
  [
    "Behalte ",
    {
      text: "Beiträge, die mit einer Frage beginnen und auf eine Zahl aus einem eigenen Projekt hinauslaufen, die sonst niemand nennt",
      color: "accent",
      detail: typical,
    },
    " bei. Der stärkste kam von ",
    { text: "Mara Lindqvist", mark: { image: avatar }, href: "#beitrag" },
    ".",
  ],
];

/**
 * Callouts of more than 24 characters on a phone: each runs on over the lines with its sentence,
 * its wash square where it goes on and round where it starts and ends.
 */
export const LongCallouts: Story = {
  args: { title: "Was funktioniert" },
  parameters: { visual: { viewport: { width: 390, height: 900 } } },
  render: () => <Summary writeIn={false} paragraphs={WORDY} />,
};

/** The same on a wide screen: a callout that fits on a line may still break where the text does. */
export const LongCalloutsWide: Story = {
  args: { title: "Was funktioniert" },
  parameters: { visual: { viewport: { width: 1100, height: 520 } } },
  render: () => (
    <Summary
      writeIn={false}
      paragraphs={[
        [
          "In den letzten vier Wochen liefen ",
          { text: "Karussells mit fünf bis sieben Bildern", ...good, detail: typical },
          " am besten, vor allem am ",
          { text: "Dienstag, 8 Uhr", mark: { icon: Clock01Icon }, color: "success", label: "Gut" },
          ". ",
          { text: "Ankündigungen ohne eigenes Bild", ...weak },
          " blieben mit ",
          { text: "0,39× üblich", mark: { trend: "down" }, color: "danger", numeric: true },
          " deutlich zurück.",
        ],
        ...WORDY.slice(1),
      ]}
    />
  ),
};

const ONE_WORD: WrittenPart[] = [
  "Ein Wort: ",
  {
    text: "Gebäudeenergiegesetzänderungsdurchführungsverordnungsentwurf",
    mark: { icon: Tag01Icon },
  },
  ".",
];

/** Long first words that do not begin with a letter: they break as any other. */
const OPENED: WrittenPart[] = [
  "Gut liefen ",
  { text: "#DigitalisierungImMittelstand2026", mark: { icon: Tag01Icon } },
  ", ",
  { text: "„Digitalisierungsoffensive-Mittelstand“ und mehr", mark: { icon: Tag01Icon } },
  " und ",
  { text: "(beispiel.de/blog/2026/12/richtfest-halle)" },
  ".",
];

/** Every mark before a callout that runs on, and one word longer than the line. */
export const LongMarks: Story = {
  args: { title: "Was funktioniert" },
  parameters: { visual: { viewport: { width: 390, height: 760 } } },
  render: () => (
    <WrittenText
      lang="de"
      writeIn={false}
      paragraphs={[
        ["Ohne Zeichen: ", { text: "Beiträge am späten Nachmittag kurz vor den Feiertagen" }, "."],
        [
          "Symbol: ",
          {
            text: "Dienstag und Donnerstag zwischen acht und neun Uhr",
            mark: { icon: Clock01Icon },
            color: "info",
          },
          ".",
        ],
        [
          "Rundes Bild: ",
          {
            text: "Mara Lindqvist, Bauleitung im Projekt am alten Hafen",
            mark: { image: avatar },
            color: "warning",
          },
          ".",
        ],
        [
          "Eckiges Bild: ",
          {
            text: "Fünf Fehler bei der Bauabnahme und wie man sie vermeidet",
            mark: { image: thumbnail, shape: "square" },
            color: 3,
          },
          ".",
        ],
        [
          "Pfeil: ",
          {
            text: "1,75× so viele Kommentare wie der mittlere Beitrag im Monat",
            mark: { trend: "up" },
            color: 4,
            numeric: true,
          },
          ".",
        ],
        ONE_WORD,
      ]}
    />
  ),
};

/** The detail of a callout over several lines hangs above all of them and covers none. */
export const LongDetailOpen: Story = {
  args: { title: "Was funktioniert" },
  parameters: { visual: { viewport: { width: 390, height: 420 } } },
  render: () => (
    <div className="flex w-full flex-col justify-end pt-24">
      <Summary
        writeIn={false}
        paragraphs={[
          [
            "Im Dezember liefen ",
            {
              text: "Karussells mit fünf bis sieben Bildern und klarem Auftakt",
              ...good,
              detail: typical,
              detailDefaultOpen: true,
            },
            " am besten.",
          ],
        ]}
      />
    </div>
  ),
};

const partsOf = (root: HTMLElement, selector: string) => [
  ...root.querySelectorAll<HTMLElement>(selector),
];

/** Where the letter before a closing mark stands, and the mark: their boxes in the line. */
const ending = (closing: HTMLElement) => {
  const boxOf = (text: Text, from: number, to: number) => {
    const range = document.createRange();
    range.setStart(text, from);
    range.setEnd(text, to);
    return range.getBoundingClientRect();
  };
  const words = document.createTreeWalker(
    closing.previousElementSibling ?? closing,
    NodeFilter.SHOW_TEXT,
  );
  let last = words.nextNode() as Text;
  while (words.nextNode()) last = words.currentNode as Text;
  const mark = closing.firstChild as Text;
  return {
    letter: boxOf(last, last.length - 1, last.length),
    mark: boxOf(mark, 0, mark.length),
  };
};

/** Whether a closing mark stands on a line its callout does not end on. */
const alone = (closing: HTMLElement) => {
  const { letter, mark } = ending(closing);
  const middle = (mark.top + mark.bottom) / 2;
  return middle < letter.top || middle > letter.bottom;
};

function Arriving() {
  const [parts, setParts] = useState<WrittenPart[]>([
    "Am besten lief es ",
    { text: "Dienstag, 8 Uhr", detail: "Gerechnet aus 34 Beiträgen." },
  ]);
  return (
    <div className="flex flex-col items-start gap-6 pt-24">
      <WrittenText writeIn={false} paragraphs={[parts]} />
      <Button onClick={() => setParts((old) => [...old, ", vor allem im November."])}>
        Weiterschreiben
      </Button>
    </div>
  );
}

/** Regression check (#453): a comma that arrives after its callout does not draw it anew. */
export const TextArrives: Story = {
  args: { title: "Was funktioniert" },
  render: () => <Arriving />,
  play: async ({ canvas }) => {
    const callout = canvas.getByRole("button", { name: "Dienstag, 8 Uhr" });
    callout.focus();
    canvas.getByRole("button", { name: "Weiterschreiben" }).click();
    await waitFor(() => expect(callout.closest("p")).toHaveTextContent(/November/));
    await expect(callout).toBeInTheDocument();
    await expect(callout).toHaveFocus();
  },
};

/** Regression check (#559): at every size and width a closing mark stands as in a plain sentence. */
export const ClosingMarksStandClose: Story = {
  args: { title: "Was sich verändert hat" },
  render: () => (
    <div className="flex flex-col gap-8">
      {(["lead", "body"] as const).map((size) =>
        [undefined, "text-sm", "text-3xl"].map((className) => (
          <div key={`${size}-${className}`} data-testid="column" className="overflow-x-auto">
            <WrittenText
              lang="de"
              size={size}
              className={className}
              writeIn={false}
              paragraphs={[...closed(false), ...closed(true)]}
            />
          </div>
        )),
      )}
      <div data-testid="joined">
        <WrittenText
          writeIn={false}
          paragraphs={[["Am besten lief ", { text: "Mara Lindqvist" }, "’s Beitrag."]]}
        />
      </div>
      <p data-testid="plain" className="text-lg tracking-[-0.006em]">
        16.882,
      </p>
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const columns = canvas.getAllByTestId("column");
    // The wash is cut for the library's font: measure once it is there.
    await document.fonts.ready;
    const closings = partsOf(canvasElement, '[data-slot="written-callout-closing"]');
    await expect(closings).toHaveLength(6 * 2 * 8);

    await step("as close to the last letter as in a plain sentence, at every size", async () => {
      const plain = canvas.getByTestId("plain").firstChild as Text;
      const [letter, comma] = [5, 6].map((at) => {
        const range = document.createRange();
        range.setStart(plain, at);
        range.setEnd(plain, at + 1);
        return range.getBoundingClientRect();
      });
      const usual = (comma?.left ?? 0) - (letter?.right ?? 0);
      for (const closing of closings) {
        const { letter: before, mark } = ending(closing);
        await expect(Math.abs(mark.left - before.right - usual)).toBeLessThan(0.5);
      }
    });

    await step("on the wash, which ends a little behind it", async () => {
      for (const closing of closings) {
        const wash = [...(closing.previousElementSibling?.getClientRects() ?? [])].at(-1);
        const em = Number.parseFloat(getComputedStyle(closing).fontSize);
        const room = (wash?.right ?? 0) - ending(closing).mark.right;
        await expect(room).toBeGreaterThan(0.07 * em);
        // And the pixel a long one keeps for its edge.
        await expect(room).toBeLessThan(0.19 * em + 1.5);
      }
    });

    await step("part of the sentence: copied with it once, and in no button's name", async () => {
      await expect(canvas.getAllByRole("button", { name: "16.882" })).toHaveLength(6);
      const [still, , opens] = partsOf(canvasElement, "p");
      for (const sentence of [still, opens]) {
        getSelection()?.selectAllChildren(sentence ?? canvasElement);
        await expect(getSelection()?.toString()).toContain(
          "um 16.882, fast ganz auf der Startseite. ",
        );
      }
      getSelection()?.removeAllRanges();
    });

    await step("a press on it is a press on what it stands on", async () => {
      const closing = closings.find((mark) => mark.previousElementSibling?.matches("button"));
      if (!closing) throw new Error("no callout that opens");
      closing.scrollIntoView({ block: "center" });
      const { mark } = ending(closing);
      const hit = document.elementFromPoint(mark.left + mark.width / 2, mark.top + mark.height / 2);
      await expect(hit?.closest("button")).toBe(closing.previousElementSibling);
    });

    await step("a mark the word goes on behind is no closing one, and stays in it", async () => {
      const joined = canvas.getByTestId("joined");
      await expect(partsOf(joined, '[data-slot="written-callout-closing"]')).toHaveLength(0);
      const [mark, rest] = partsOf(joined, "[data-unit=word]").filter((unit) =>
        ["’", "s"].includes(unit.textContent),
      );
      const apart =
        (rest?.getBoundingClientRect().left ?? 0) - (mark?.getBoundingClientRect().right ?? 0);
      await expect(Math.abs(apart)).toBeLessThan(0.5);
    });

    await step("an open detail moves no mark", async () => {
      const places = () => closings.map((mark) => mark.getBoundingClientRect().left);
      const before = places();
      const [long] = partsOf(canvasElement, '[role="button"][data-run]');
      if (!long) throw new Error("no long callout that opens");
      await userEvent.click(long);
      const page = within(canvasElement.ownerDocument.body);
      await waitFor(() => expect(page.getByText(typical)).toBeVisible());
      await expect(places()).toEqual(before);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(page.queryByText(typical)).toBeNull());
    });

    await step("never alone on a line, and nothing scrolls sideways", async () => {
      const loose: number[] = [];
      const sideways: number[] = [];
      // In em, since a large text has words wider than a small column.
      for (const width of Array.from({ length: 45 }, (_, n) => 9 + 0.55 * n)) {
        for (const column of columns) {
          const { fontSize } = getComputedStyle(column.firstElementChild ?? column);
          column.style.width = `${width * Number.parseFloat(fontSize)}px`;
        }
        if (closings.some(alone)) loose.push(width);
        if (columns.some((column) => column.scrollWidth > column.clientWidth)) sideways.push(width);
      }
      await expect(loose).toEqual([]);
      await expect(sideways).toEqual([]);
    });
  },
};

/** Regression check (#453): a long callout never pushes its column sideways, however wide it is. */
export const LongInAnyColumn: Story = {
  args: { title: "Was funktioniert" },
  render: () => (
    <div className="flex flex-col gap-6">
      <div data-testid="column" className="overflow-x-auto">
        <WrittenText lang="de" writeIn={false} paragraphs={WORDY} />
      </div>
      <div data-testid="grid" className="grid w-60">
        <WrittenText lang="de" writeIn={false} paragraphs={[ONE_WORD, OPENED]} />
      </div>
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    // No gutter around the text: what hangs over its edge makes the column scroll.
    const column = canvas.getByTestId("column");
    const grid = canvas.getByTestId("grid");
    const widths = Array.from({ length: 60 }, (_, n) => 230 + 7 * n);
    const callouts = partsOf(column, '[data-slot="written-callout"]');
    const closings = partsOf(column, '[data-slot="written-callout-closing"]');
    const sideways: number[] = [];
    const loose: number[] = [];
    const broken: number[] = [];
    for (const width of widths) {
      column.style.width = `${width}px`;
      if (column.scrollWidth > column.clientWidth) sideways.push(width);
      if (closings.some(alone)) loose.push(width);
      const line = 31;
      if (width >= 280 && callouts.some((c) => !("run" in c.dataset) && c.offsetHeight > line)) {
        broken.push(width);
      }
    }
    await step("the column scrolls sideways at no width", async () => {
      await expect(callouts.filter((callout) => "run" in callout.dataset)).toHaveLength(5);
      await expect(sideways).toEqual([]);
    });
    await step(
      "a word longer than the line does not widen a column that fits its text",
      async () => {
        for (const word of partsOf(grid, "[data-long]")) {
          // As in a browser that does not know the syllables of the language.
          word.style.hyphens = "manual";
        }
        await expect(grid.scrollWidth).toBe(grid.clientWidth);
      },
    );
    await step("no comma or full stop begins a line", async () => {
      await expect(closings.length).toBeGreaterThan(3);
      await expect(loose).toEqual([]);
    });
    await step("a short callout stays whole", async () => {
      await expect(broken).toEqual([]);
    });
    await step("the letters of a long one stand on whole pixels, level with the text", async () => {
      for (const run of partsOf(canvasElement, '[data-slot="written-callout-run"]')) {
        await expect(Number.parseFloat(getComputedStyle(run).paddingTop) % 1).toBe(0);
      }
    });
  },
};

const filter = fn();

/**
 * What a long callout does: its detail opens over the line the pointer is on, over the first
 * line by the keyboard, and stands still; one that acts is pressed like any button.
 */
export const LongKeyboard: Story = {
  args: { title: "Was funktioniert" },
  render: () => (
    <div className="w-[22rem] pt-24">
      <WrittenText
        writeIn={false}
        paragraphs={[
          [
            "Im Dezember liefen ",
            {
              text: "Karussells mit fünf bis sieben Bildern und klarem Auftakt",
              ...good,
              detail: "Üblich: 12",
            },
            " am besten.",
          ],
          [
            "Nur diese zeigen: ",
            { text: "Karussells mit fünf bis sieben Bildern", color: 4, onClick: filter },
            ".",
          ],
        ]}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    filter.mockClear();
    const page = within(canvasElement.ownerDocument.body);
    const callout = canvas.getByRole("button", { name: /^Gut: Karussells .* klarem Auftakt$/ });
    const middle = ({ left, width }: DOMRect) => left + width / 2;
    const pieces = () => [...callout.getClientRects()];
    // Its positioner: the sheet itself still grows as it opens.
    const sheet = () => {
      const place = page.getByRole("dialog").closest('[data-slot="popover-positioner"]');
      if (!place) throw new Error("the detail has no positioner");
      return place.getBoundingClientRect();
    };
    const standsOver = async (piece: DOMRect | undefined) => {
      if (!piece) throw new Error("the callout has no such line");
      await waitFor(async () => {
        await expect(page.getByRole("dialog")).toBeVisible();
        // The window's edge may push it a few px.
        await expect(Math.abs(middle(sheet()) - middle(piece))).toBeLessThan(10);
      });
      await expect(sheet().bottom).toBeLessThanOrEqual(callout.getBoundingClientRect().top);
    };
    const closed = () => waitFor(() => expect(page.queryByRole("dialog")).toBeNull());

    await step("Tab reaches it, Enter opens the detail over its first line", async () => {
      const [start, end] = [pieces()[0], pieces().at(-1)];
      if (!start || !end) throw new Error("the callout is not drawn");
      await expect(middle(start) - middle(end)).toBeGreaterThan(40);
      await userEvent.tab();
      await expect(callout).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await standsOver(pieces()[0]);
    });

    await step("Escape closes it and the focus is back; Space opens it as well", async () => {
      await userEvent.keyboard("{Escape}");
      await closed();
      await expect(callout).toHaveFocus();
      await userEvent.keyboard(" ");
      await standsOver(pieces()[0]);
      await userEvent.keyboard("{Escape}");
      await closed();
    });

    await step("one that only acts is pressed with Enter and with Space", async () => {
      await userEvent.tab();
      await userEvent.keyboard("{Enter}");
      await userEvent.keyboard(" ");
      await expect(filter).toHaveBeenCalledTimes(2);
    });

    // The pointer of Vitest's browser mode is Playwright's mouse; Storybook's page has none.
    if (!("__vitest_browser__" in globalThis)) return;
    const { userEvent: mouse } = await import("vitest/browser");
    const words = partsOf(callout, '[data-slot="written-callout-word"]');
    const [first, last] = [words[0], words.at(-1)];
    if (!first || !last) throw new Error("a long callout has words");

    await step("the pointer on its last line opens the detail over that line", async () => {
      await mouse.hover(last);
      await standsOver(pieces().at(-1));
    });

    await step("it stands still while the pointer moves to the first line", async () => {
      const { left, top } = sheet();
      await mouse.hover(first);
      await new Promise((resolve) => setTimeout(resolve, 200));
      await expect(sheet().left).toBeCloseTo(left, 0);
      await expect(sheet().top).toBeCloseTo(top, 0);
      await mouse.unhover(first);
      await closed();
    });
  },
};

function ReplayLong() {
  const [run, setRun] = useState(0);
  return (
    <div className="flex w-full flex-col items-start gap-4">
      <Button
        variant="secondary"
        size="sm"
        data-testid="again"
        onClick={() => setRun((n) => n + 1)}
      >
        <Icon icon={RefreshIcon} size={14} />
        Noch einmal schreiben
      </Button>
      <Summary key={run} paragraphs={WORDY.slice(0, 1)} />
    </div>
  );
}

/** A long callout written in: its words one after another, then the wash line after line. */
export const LongWrittenIn: Story = {
  args: { title: "Was funktioniert" },
  parameters: {
    visual: {
      viewport: { width: 390, height: 480 },
      motion: [{ name: "write", click: '[data-testid="again"]', frames: 10 }],
    },
  },
  render: () => <ReplayLong />,
};

/** Being written: a run is going on, and the lines of the text to come are already there. */
export const Writing: Story = {
  args: { title: "Was funktioniert" },
  parameters: { visual: { viewport: { width: 760, height: 320 } } },
  render: () => <WrittenSummary title="Was funktioniert" state="writing" className="w-full" />,
};

/** None yet, and why. */
export const Empty: Story = {
  args: { title: "Was funktioniert" },
  parameters: { visual: { viewport: { width: 760, height: 260 } } },
  render: () => (
    <WrittenSummary
      title="Was funktioniert"
      state="empty"
      className="w-full"
      actions={
        <Button variant="quiet" size="sm" disabled>
          Schreiben
        </Button>
      }
    >
      Ab fünf Beiträgen mit Zahlen schreibt Claude hier, was funktioniert. Bisher sind es zwei.
    </WrittenSummary>
  ),
};

/** Written before the latest numbers: the text still stands, and its foot says so. */
export const Stale: Story = {
  args: { title: "Was funktioniert" },
  parameters: { visual: { viewport: { width: 760, height: 420 } } },
  render: () => (
    <WrittenSummary
      title="Was funktioniert"
      state="stale"
      className="w-full"
      footer={
        <WrittenProvenance
          by="Claude"
          ai
          at="2026-12-09T09:12:00+01:00"
          now={NOW}
          stale
          action={again}
        >
          aus 96 Beiträgen
        </WrittenProvenance>
      }
    >
      <WrittenText paragraphs={POSTS.slice(0, 1)} writeIn={false} />
    </WrittenSummary>
  ),
};

/** Failed: what went wrong, and a way to try again. */
export const Failed: Story = {
  args: { title: "Was funktioniert" },
  parameters: { visual: { viewport: { width: 760, height: 260 } } },
  render: () => (
    <WrittenSummary title="Was funktioniert" state="failed" actions={again} className="w-full">
      Die Zusammenfassung konnte nicht geschrieben werden: Das Modell hat nicht geantwortet.
    </WrittenSummary>
  ),
};
