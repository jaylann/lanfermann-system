/**
 * The records of an office's agents, as the hub keeps them: the runs (Läufe) and the profiles
 * they run with (Profile), two databases of one page. Story code only; not exported.
 */
import { AiBrain01Icon, PlayCircleIcon } from "@hugeicons/core-free-icons";

import type { DatabaseItem, DatabaseProperty, DatabaseViewConfig } from "./types";

export const PROFILE_MODEL: DatabaseProperty = {
  id: "modell",
  label: "Modell",
  type: "select",
  options: [
    { id: "schnell", label: "Schnell", color: "blue" },
    { id: "gruendlich", label: "Gründlich", color: "purple" },
    { id: "lokal", label: "Lokal", color: "green" },
  ],
};

export const PROFILE_TOOLS: DatabaseProperty = {
  id: "werkzeuge",
  label: "Werkzeuge",
  type: "multiSelect",
  options: [
    { id: "web", label: "Websuche", color: "blue" },
    { id: "mail", label: "Postfach", color: "orange" },
    { id: "kalender", label: "Kalender", color: "pink" },
    { id: "dateien", label: "Dateien", color: "brown" },
  ],
};

export const ORIGIN: DatabaseProperty = {
  id: "herkunft",
  label: "Herkunft",
  type: "select",
  options: [
    { id: "system", label: "System", color: "gray" },
    { id: "eigen", label: "Eigen", color: "default" },
  ],
};

export const PROFILE_PROPERTIES: DatabaseProperty[] = [
  PROFILE_MODEL,
  PROFILE_TOOLS,
  ORIGIN,
  { id: "geaendert", label: "Geändert", type: "date" },
];

const profile = (
  id: string,
  title: string,
  modell: string,
  werkzeuge: string[],
  herkunft: string,
  geaendert: string,
): DatabaseItem => ({ id, title, values: { modell, werkzeuge, herkunft, geaendert } });

export const PROFILES: DatabaseItem[] = [
  profile("p1", "Rechnungen prüfen", "schnell", ["mail", "dateien"], "eigen", "2026-12-18"),
  profile("p2", "Angebote schreiben", "gruendlich", ["web", "dateien"], "eigen", "2026-12-17"),
  profile("p3", "Postfach sortieren", "schnell", ["mail"], "system", "2026-12-02"),
  profile("p4", "Termine abstimmen", "lokal", ["kalender", "mail"], "eigen", "2026-12-20"),
  profile("p5", "Wochenbericht", "gruendlich", ["dateien", "web"], "system", "2026-11-28"),
];

export const PROFILE_VIEWS: DatabaseViewConfig[] = [
  { id: "alle", label: "Alle", type: "list", shown: ["modell", "werkzeuge", "geaendert"] },
  { id: "tabelle", label: "Tabelle", type: "table" },
];

export const RUN_STATUS: DatabaseProperty = {
  id: "status",
  label: "Status",
  type: "status",
  options: [
    { id: "wartet", label: "Wartet", color: "gray", phase: "todo" },
    { id: "laeuft", label: "Läuft", color: "orange", phase: "doing" },
    { id: "fertig", label: "Fertig", color: "green", phase: "done" },
    { id: "fehler", label: "Fehlgeschlagen", color: "red", phase: "done" },
  ],
};

export const RUN_PROPERTIES: DatabaseProperty[] = [
  RUN_STATUS,
  {
    id: "profil",
    label: "Profil",
    type: "select",
    options: PROFILES.map((item) => ({ id: item.id, label: item.title })),
  },
  { id: "gestartet", label: "Gestartet", type: "date", time: true },
  { id: "kosten", label: "Kosten", type: "number", format: "money" },
];

const run = (
  id: string,
  title: string,
  status: string,
  profil: string,
  gestartet: string,
  kosten: number,
): DatabaseItem => ({ id, title, values: { status, profil, gestartet, kosten } });

export const RUNS: DatabaseItem[] = [
  run("r1", "Rechnungen vom Dezember prüfen", "laeuft", "p1", "2026-12-21T09:12", 0.42),
  run("r2", "Angebot für Familie Brandl", "fertig", "p2", "2026-12-21T08:40", 1.18),
  run("r3", "Postfach vom Wochenende", "fertig", "p3", "2026-12-21T07:00", 0.09),
  run("r4", "Termin mit Herrn Aigner finden", "fehler", "p4", "2026-12-20T16:25", 0.03),
  run("r5", "Wochenbericht KW 51", "wartet", "p5", "2026-12-21T16:00", 0),
  run("r6", "Belege der Barkasse", "fehler", "p1", "2026-12-19T11:05", 0.21),
  run("r7", "Angebot Treppe Weiß", "laeuft", "p2", "2026-12-21T09:30", 0.64),
  run("r8", "Rückfragen zur Küche", "fertig", "p4", "2026-12-20T10:15", 0.05),
];

export const RUN_VIEWS: DatabaseViewConfig[] = [
  {
    id: "alle",
    label: "Alle",
    type: "list",
    sort: { property: "gestartet", direction: "desc" },
  },
  {
    id: "laufend",
    label: "Laufend",
    type: "list",
    filters: [{ property: "status", values: ["laeuft", "wartet"] }],
  },
  {
    id: "fehlgeschlagen",
    label: "Fehlgeschlagen",
    type: "list",
    filters: [{ property: "status", values: ["fehler"] }],
  },
  { id: "tafel", label: "Tafel", type: "board", groupBy: "status", shown: ["profil", "kosten"] },
];

/** The symbols of the two databases: a play for the runs, a mind for the profiles. */
export const RUNS_ICON = PlayCircleIcon;
export const PROFILES_ICON = AiBrain01Icon;
