/**
 * Sample figures and milestones for the milestone boards. The milestones have the shape of a real
 * project's: few, in clusters (three on one day, two on another, neighbours a day apart), one long
 * campaign, and titles too long to stand on a chart. `dense` adds the deploys.
 */

import {
  Alert02Icon,
  CloudUploadIcon,
  Coins01Icon,
  Exchange01Icon,
  FileEditIcon,
  HelpCircleIcon,
  Megaphone01Icon,
  News01Icon,
  Rocket01Icon,
  Tag01Icon,
} from "@hugeicons/core-free-icons";

import type { IconSvgElement } from "@/components/icon/icon";

export const KINDS = {
  release: { name: "Release", icon: Tag01Icon },
  launch: { name: "Start", icon: Rocket01Icon },
  press: { name: "Presse", icon: News01Icon },
  campaign: { name: "Kampagne", icon: Megaphone01Icon },
  price: { name: "Preis", icon: Coins01Icon },
  content: { name: "Inhalt", icon: FileEditIcon },
  outage: { name: "Ausfall", icon: Alert02Icon },
  change: { name: "Änderung", icon: Exchange01Icon },
  unexplained: { name: "Ungeklärt", icon: HelpCircleIcon },
  deploy: { name: "Deploy", icon: CloudUploadIcon },
} as const satisfies Record<string, { name: string; icon: IconSvgElement }>;

export type Kind = keyof typeof KINDS;

export type Milestone = {
  id: string;
  kind: Kind;
  title: string;
  at: string;
  until?: string;
  quiet?: boolean;
  href?: string;
};

export type Day = { day: string; besucher: number; davor: number };

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LAST = "2026-12-22";
const dayBefore = (count: number) =>
  new Date(Date.parse(`${LAST}T00:00:00Z`) - count * 86_400_000).toISOString().slice(0, 10);

/** What a day got on top: the press article above all, and the releases a little. */
const LIFT: Record<string, number> = {
  "2026-10-03": 160,
  "2026-10-04": 120,
  "2026-10-19": 130,
  "2026-11-30": 760,
  "2026-12-01": 520,
  "2026-12-02": 290,
  "2026-12-03": 170,
  "2026-12-07": 140,
  "2026-12-19": 240,
  "2026-12-20": 210,
};

export function visitorDays(count: number): Day[] {
  const random = seeded(23);
  const all = Array.from({ length: 90 }, (_, index) => {
    const day = dayBefore(89 - index);
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
    const weekend = weekday === 0 || weekday === 6 ? 0.78 : 1;
    const rise = 1 + index / 210;
    return {
      day,
      besucher: Math.round((330 + random() * 120) * weekend * rise + (LIFT[day] ?? 0)),
      davor: Math.round((270 + random() * 110) * weekend),
    };
  });
  return all.slice(-count);
}

const SPARSE: Milestone[] = [
  {
    id: "event",
    kind: "campaign",
    title: "Herbstaktion im App Store",
    at: "2026-10-02",
    until: "2026-11-02",
  },
  {
    id: "r120",
    kind: "release",
    title: "Version 2.0: neuer Editor, Vorlagen und Kurzbefehle",
    at: "2026-10-03",
  },
  {
    id: "r121",
    kind: "release",
    title: "Version 2.1: Ortszeiten und ein Pass je Flug",
    at: "2026-10-19",
  },
  {
    id: "jump",
    kind: "unexplained",
    title: "Sprung, bisher ohne Erklärung",
    at: "2026-11-11",
    quiet: true,
  },
  {
    id: "wired",
    kind: "press",
    title: "Bericht im Technikmagazin: Fast alles in die Wallet legen",
    at: "2026-11-30",
    href: "#bericht",
  },
  {
    id: "quotes",
    kind: "change",
    title: "Pressestimmen mit Logos auf der Startseite",
    at: "2026-11-30",
  },
  {
    id: "r123",
    kind: "release",
    title: "Version 2.3: sichere Importe, QR-Codes direkt in die Wallet",
    at: "2026-12-06",
  },
  { id: "price", kind: "price", title: "Jahresabo für 19,99 € statt 24,99 €", at: "2026-12-08" },
  {
    id: "landing",
    kind: "launch",
    title: "Neue Startseite mit Beispielpässen online",
    at: "2026-12-19",
  },
  {
    id: "langs",
    kind: "change",
    title: "Hilfe, Neuigkeiten und alle Anleitungen auf Spanisch und Französisch",
    at: "2026-12-19",
  },
  {
    id: "learn",
    kind: "content",
    title: "60 Anleitungen: Karten aus Frankreich und Lateinamerika",
    at: "2026-12-19",
  },
  {
    id: "consent",
    kind: "change",
    title: "Seiten stehen sofort; wer zugestimmt hatte, wird neu gefragt",
    at: "2026-12-22",
  },
];

const DEPLOYS: Milestone[] = [
  86, 84, 83, 78, 74, 71, 70, 69, 63, 58, 55, 49, 48, 47, 41, 38, 33, 30, 29, 25, 22, 17, 15, 12, 9,
  7, 6, 2, 1,
].map((ago) => ({
  id: `deploy-${ago}`,
  kind: "deploy",
  title: "Produktion aktualisiert",
  at: dayBefore(ago),
}));

const OUTAGE: Milestone = {
  id: "outage",
  kind: "outage",
  title: "Anmeldung für zwei Stunden ausgefallen",
  at: "2026-11-20",
};

export const milestones = {
  sparse: SPARSE,
  dense: [...SPARSE, OUTAGE, ...DEPLOYS],
} as const;
