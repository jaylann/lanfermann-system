/**
 * The records the number stories of a `DatabaseView` show: the channels a studio posts on with
 * their figures over 30 days, the pages of its sites with their PageSpeed scores, and the runs
 * of its agents. The studio, its projects, channels and sites are made up. Story code only; not
 * exported.
 */
import {
  BlueskyIcon,
  ChartLineData01Icon,
  Coins01Icon,
  Comment01Icon,
  ComputerIcon,
  DashboardSpeed01Icon,
  FavouriteIcon,
  InstagramIcon,
  Linkedin01Icon,
  MastodonIcon,
  NewTwitterIcon,
  RepeatIcon,
  SmartPhone01Icon,
  ThreadsIcon,
  Timer02Icon,
  ViewIcon,
  YoutubeIcon,
} from "@hugeicons/core-free-icons";

import { lighthouseBands } from "@/lib/bands";

import type { DatabaseItem, DatabaseProperty, DatabaseViewConfig } from "./types";

/** A square mark as a picture of its own, drawn here so a story loads nothing from a network. */
function mark(background: string, shape: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${background}"/>${shape}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const white =
  'fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';

/** The projects' app icons, as a project brings its own. */
export const MARKS = {
  merkheft: mark("#1f8a5b", `<path d="M9 16.5l5 5 9-11" ${white}/>`),
  studio: mark("#3a2bd6", `<path d="M11 8v16h10" ${white}/>`),
  lot: mark(
    "#16151d",
    `<circle cx="16" cy="16" r="6" ${white}/><circle cx="16" cy="16" r="1.5" fill="#fff"/>`,
  ),
  takt: mark("#e2572b", `<path d="M9 21V11m7 10V8m7 13v-7" ${white}/>`),
  /** An address that answers with nothing that is a picture. */
  broken: "data:image/png;base64,AAAA",
} as const;

export const PROJECT: DatabaseProperty = {
  id: "projekt",
  label: "Projekt",
  type: "select",
  options: [
    { id: "merkheft", label: "Merkheft", color: "green", src: MARKS.merkheft },
    { id: "studio", label: "studio.example", color: "purple", src: MARKS.studio },
    { id: "lot", label: "Lot", color: "gray", src: MARKS.lot },
    { id: "takt", label: "Takt", color: "orange", src: MARKS.takt },
    // Its picture does not load: its drawn symbol stands in.
    { id: "fjord", label: "Fjord", color: "blue", src: MARKS.broken, icon: ChartLineData01Icon },
  ],
};

export const PLATFORM: DatabaseProperty = {
  id: "plattform",
  label: "Plattform",
  type: "select",
  options: [
    { id: "linkedin", label: "LinkedIn", color: "blue", icon: Linkedin01Icon },
    { id: "threads", label: "Threads", color: "default", icon: ThreadsIcon },
    { id: "x", label: "X", color: "default", icon: NewTwitterIcon },
    { id: "instagram", label: "Instagram", color: "pink", icon: InstagramIcon },
    { id: "youtube", label: "YouTube", color: "red", icon: YoutubeIcon },
    { id: "bluesky", label: "Bluesky", color: "blue", icon: BlueskyIcon },
    { id: "mastodon", label: "Mastodon", color: "purple", icon: MastodonIcon },
  ],
};

const AGAINST = "Gegenüber den 30 Tagen davor";

export const VIEWS_30: DatabaseProperty = {
  id: "aufrufe",
  label: "Aufrufe",
  type: "number",
  icon: ViewIcon,
  readOnly: true,
  change: { from: "aufrufeDavor", context: AGAINST },
};
export const LIKES: DatabaseProperty = {
  id: "likes",
  label: "Likes",
  type: "number",
  icon: FavouriteIcon,
  readOnly: true,
  change: { from: "likesDavor", context: AGAINST },
};
export const REPLIES: DatabaseProperty = {
  id: "antworten",
  label: "Antworten",
  type: "number",
  icon: Comment01Icon,
  readOnly: true,
  change: { from: "antwortenDavor", context: AGAINST },
};
export const REPOSTS: DatabaseProperty = {
  id: "reposts",
  label: "Reposts",
  type: "number",
  icon: RepeatIcon,
  readOnly: true,
  change: { from: "repostsDavor", context: AGAINST },
};
/** A share: its change is a difference in percentage points. */
export const RATE: DatabaseProperty = {
  id: "rate",
  label: "Interaktionsrate",
  type: "number",
  format: "percent",
  icon: ChartLineData01Icon,
  readOnly: true,
  change: { from: "rateDavor", context: AGAINST },
};
/** A cost: less is the good news. */
export const COST: DatabaseProperty = {
  id: "kosten",
  label: "Kosten je Beitrag",
  type: "number",
  format: "money",
  icon: Coins01Icon,
  readOnly: true,
  change: { from: "kostenDavor", good: "down", context: AGAINST },
};

export const CHANNEL_PROPERTIES: DatabaseProperty[] = [
  PROJECT,
  PLATFORM,
  VIEWS_30,
  LIKES,
  REPLIES,
  REPOSTS,
  RATE,
  COST,
];

type Figures = [now: number, before: number | null];
type Channel = {
  id: string;
  title: string;
  projekt: string;
  plattform: string;
  aufrufe?: Figures;
  likes?: Figures;
  antworten?: Figures;
  reposts?: Figures;
  rate?: Figures;
  kosten?: Figures;
  pending?: string[];
};

const CHANNELS: Channel[] = [
  {
    id: "k1",
    title: "Marlene Bergmoser",
    projekt: "studio",
    plattform: "linkedin",
    aufrufe: [18_420, 12_960],
    likes: [412, 371],
    antworten: [58, 61],
    reposts: [23, 9],
    rate: [0.0268, 0.034],
    kosten: [4.2, 5.6],
  },
  {
    id: "k2",
    title: "@merkheft",
    projekt: "merkheft",
    plattform: "threads",
    aufrufe: [1317, 2191],
    likes: [1, 5],
    antworten: [1, 1],
    reposts: [0, 0],
    rate: [0.0015, 0.0027],
    kosten: [1.9, 1.4],
  },
  {
    id: "k3",
    title: "@merkheft.app",
    projekt: "merkheft",
    plattform: "instagram",
    aufrufe: [6240, 6180],
    likes: [288, 240],
    antworten: [14, 19],
    reposts: [31, 12],
    rate: [0.0534, 0.0439],
    kosten: [2.75, 2.75],
  },
  // A channel that is 12 days old: its numbers have nothing to be held against.
  {
    id: "k4",
    title: "@lot.example",
    projekt: "lot",
    plattform: "bluesky",
    aufrufe: [842, null],
    likes: [37, null],
    antworten: [6, null],
    reposts: [4, null],
    rate: [0.0558, null],
    kosten: [0.8, null],
  },
  // X answers no numbers at all.
  { id: "k5", title: "@marlenb", projekt: "studio", plattform: "x" },
  // Its read is slow: the numbers come after the row.
  {
    id: "k6",
    title: "Takt Videos",
    projekt: "takt",
    plattform: "youtube",
    pending: ["aufrufe", "likes", "antworten", "reposts", "rate", "kosten"],
  },
  {
    id: "k7",
    title: "@fjord@mastodon.example",
    projekt: "fjord",
    plattform: "mastodon",
    aufrufe: [3105, 1040],
    likes: [96, 22],
    antworten: [12, 3],
    reposts: [41, 6],
    rate: [0.048, 0.0298],
    kosten: [0.6, 1.3],
  },
];

const FIGURES = ["aufrufe", "likes", "antworten", "reposts", "rate", "kosten"] as const;

export const CHANNEL_ITEMS: DatabaseItem[] = CHANNELS.map((channel) => {
  const values: Record<string, string | number | null> = {
    projekt: channel.projekt,
    plattform: channel.plattform,
  };
  for (const key of FIGURES) {
    const figures = channel[key];
    if (!figures) continue;
    values[key] = figures[0];
    values[`${key}Davor`] = figures[1];
  }
  return { id: channel.id, title: channel.title, values, pending: channel.pending };
});

export const CHANNEL_VIEWS: DatabaseViewConfig[] = [
  {
    id: "tabelle",
    label: "Kanäle",
    type: "table",
    shown: ["plattform", "aufrufe", "likes", "antworten", "reposts", "rate", "kosten"],
  },
  {
    id: "liste",
    label: "Liste",
    type: "list",
    shown: ["plattform", "aufrufe", "likes", "rate"],
  },
  {
    id: "board",
    label: "Nach Projekt",
    type: "board",
    groupBy: "projekt",
    shown: ["plattform", "aufrufe", "rate", "kosten"],
  },
];

/** The pages of the sites with what Lighthouse says about them. */
export const DEVICE: DatabaseProperty = {
  id: "geraet",
  label: "Gerät",
  type: "select",
  readOnly: true,
  options: [
    { id: "mobil", label: "Mobil", icon: SmartPhone01Icon },
    { id: "desktop", label: "Desktop", icon: ComputerIcon },
  ],
};
export const PERFORMANCE: DatabaseProperty = {
  id: "performance",
  label: "Performance",
  type: "number",
  icon: DashboardSpeed01Icon,
  readOnly: true,
  bands: [
    { from: 90, tone: "success", label: "Gut" },
    { from: 50, tone: "warning", label: "Ausbaufähig" },
    { tone: "danger", label: "Schlecht" },
  ],
  change: { from: "performanceDavor", context: "Gegenüber der Messung davor" },
};
export const ACCESSIBILITY: DatabaseProperty = {
  id: "a11y",
  label: "Barrierefreiheit",
  type: "number",
  readOnly: true,
  bands: lighthouseBands,
};
export const SEO: DatabaseProperty = {
  id: "seo",
  label: "SEO",
  type: "number",
  readOnly: true,
  bands: lighthouseBands,
};
/** A time in milliseconds, where less is better: the bands run the other way. */
export const LCP: DatabaseProperty = {
  id: "lcp",
  label: "LCP",
  type: "number",
  format: "duration",
  unit: "ms",
  icon: Timer02Icon,
  readOnly: true,
  bands: [
    { upTo: 2500, tone: "success", label: "Gut" },
    { upTo: 4000, tone: "warning", label: "Ausbaufähig" },
    { tone: "danger", label: "Schlecht" },
  ],
  change: { from: "lcpDavor", good: "down", context: "Gegenüber der Messung davor" },
};
export const MEASURED: DatabaseProperty = {
  id: "dauer",
  label: "Dauer der Messung",
  type: "number",
  format: "duration",
  readOnly: true,
};

export const PAGE_PROPERTIES: DatabaseProperty[] = [
  PROJECT,
  DEVICE,
  PERFORMANCE,
  ACCESSIBILITY,
  SEO,
  LCP,
  MEASURED,
];

type Page = [
  id: string,
  title: string,
  projekt: string,
  geraet: string,
  performance: Figures | null,
  a11y: number | null,
  seo: number | null,
  lcp: Figures | null,
  dauer: number | null,
];

const PAGES: Page[] = [
  ["p1", "studio.example", "studio", "mobil", [96, 91], 100, 100, [1480, 1730], 14],
  ["p2", "studio.example/projekte", "studio", "mobil", [74, 82], 96, 92, [3120, 2640], 19.4],
  ["p3", "merkheft.example", "merkheft", "mobil", [90, 90], 89, 100, [2500, 2510], 22],
  ["p4", "merkheft.example/preise", "merkheft", "desktop", [50, 38], 91, 85, [4000, 5300], 754],
  ["p5", "takt.example/karte", "takt", "mobil", [45, 61], 72, 49, [6840, 4900], 3900],
  // The page did not answer: nothing was measured.
  ["p6", "lot.example/login", "lot", "desktop", null, null, null, null, 0.85],
  ["p7", "fjord.example", "fjord", "desktop", [99, 99], 100, 97, [820, 910], 8.2],
];

export const PAGE_ITEMS: DatabaseItem[] = PAGES.map(
  ([id, title, projekt, geraet, performance, a11y, seo, lcp, dauer]) => ({
    id,
    title,
    values: {
      projekt,
      geraet,
      performance: performance?.[0] ?? null,
      performanceDavor: performance?.[1] ?? null,
      a11y,
      seo,
      lcp: lcp?.[0] ?? null,
      lcpDavor: lcp?.[1] ?? null,
      dauer,
    },
  }),
);

export const PAGE_VIEWS: DatabaseViewConfig[] = [
  {
    id: "tabelle",
    label: "Seiten",
    type: "table",
    shown: ["projekt", "geraet", "performance", "a11y", "seo", "lcp", "dauer"],
  },
  {
    id: "liste",
    label: "Liste",
    type: "list",
    shown: ["projekt", "performance", "lcp"],
  },
  {
    id: "board",
    label: "Nach Projekt",
    type: "board",
    groupBy: "projekt",
    shown: ["geraet", "performance", "a11y", "lcp"],
  },
];
