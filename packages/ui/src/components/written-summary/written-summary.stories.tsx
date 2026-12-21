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

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";

import { defaultLook, type WrittenLook, WrittenLookContext } from "./written-look";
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
  look,
  paragraphs = POSTS,
  title = "Was funktioniert",
  ...text
}: Partial<WrittenTextProps> & { look?: Partial<WrittenLook>; title?: string }) {
  return (
    <WrittenLookContext value={{ ...defaultLook, ...look }}>
      <WrittenSummary title={title} actions={again} footer={foot} className="w-full">
        <WrittenText paragraphs={paragraphs} {...text} />
      </WrittenSummary>
    </WrittenLookContext>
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

type FeelArgs = WrittenLook & { size: "body" | "lead"; text: "posts" | "long" };

function Replay({ size, text, ...look }: FeelArgs) {
  const [run, setRun] = useState(0);
  return (
    <div className="flex flex-col items-start gap-4">
      <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
        <Icon icon={RefreshIcon} size={14} />
        Noch einmal schreiben
      </Button>
      <Summary
        key={`${run}-${JSON.stringify(look)}-${size}-${text}`}
        look={look}
        size={size}
        paragraphs={text === "long" ? LONG : POSTS}
      />
    </div>
  );
}

/**
 * The picks that are felt, not seen: switch them in the controls and write the text again.
 * `landing`: a callout's wash is drawn in behind its words, or it fades like a word. `ink`:
 * new words arrive in the accent and dry. `pace`: a long text is pressed into 2.4 seconds.
 */
export const Feel: StoryObj<FeelArgs> = {
  tags: ["visual-skip"],
  args: { ...defaultLook, size: "lead", text: "posts" },
  argTypes: {
    landing: { control: "inline-radio", options: ["own", "fade"] },
    ink: { control: "boolean" },
    pace: { control: "inline-radio", options: ["pressed", "steady"] },
    size: { control: "inline-radio", options: ["body", "lead"] },
    text: { control: "inline-radio", options: ["posts", "long"] },
  },
  render: (args) => <Replay {...args} />,
};

/** Being written, none yet, written before the latest numbers, and failed. */
export const States: Story = {
  args: { title: "Was funktioniert" },
  parameters: { visual: { viewport: { width: 1290, height: 760 } } },
  render: () => (
    <div className="grid grid-cols-2 items-start gap-6">
      <WrittenSummary title="Was funktioniert" state="writing" />
      <WrittenSummary
        title="Was funktioniert"
        state="empty"
        actions={
          <Button variant="quiet" size="sm" disabled>
            Schreiben
          </Button>
        }
      >
        Ab fünf Beiträgen mit Zahlen schreibt Claude hier, was funktioniert. Bisher sind es zwei.
      </WrittenSummary>
      <WrittenSummary
        title="Was funktioniert"
        state="stale"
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
      <WrittenSummary title="Was funktioniert" state="failed" actions={again}>
        Die Zusammenfassung konnte nicht geschrieben werden: Das Modell hat nicht geantwortet.
      </WrittenSummary>
    </div>
  ),
};
