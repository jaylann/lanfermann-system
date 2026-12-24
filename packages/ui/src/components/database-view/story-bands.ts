/**
 * The records the stories with bands show: the rooms of a collection of old instruments, each with
 * the humidity and the warmth its sensor measured. The humidity a cell shows is the first of three
 * measurements, and the worst of the three says what the room is worth to a harpsichord. Some rooms
 * have too few measurements, or a sensor that failed.
 */
import { DropletIcon, TemperatureIcon } from "@hugeicons/core-free-icons";

import type {
  DatabaseItem,
  DatabaseNumberProperty,
  DatabaseProperty,
  DatabaseViewConfig,
} from "./types";

const VERDICTS = ["gut", "grenzwertig", "schlecht"] as const;

/** What one measurement is worth: 0 is good, 2 is poor. */
function judged(humidity: number): number {
  if (humidity >= 0.4 && humidity <= 0.6) return 0;
  return humidity >= 0.35 && humidity <= 0.65 ? 1 : 2;
}

/** Humidity: the first measurement stands in the cell, the worst of all three is its band. */
export const HUMIDITY: DatabaseNumberProperty = {
  id: "feuchte",
  label: "Luftfeuchte",
  type: "number",
  format: "percent",
  icon: DropletIcon,
  hint: "Erste von drei Messungen",
  bands: [
    { id: "gut", tone: "success", label: "Gut" },
    { id: "grenzwertig", tone: "warning", label: "Grenzwertig" },
    { id: "schlecht", tone: "danger", label: "Schlecht" },
  ],
  band: ({ values }) => {
    const measured = [values.feuchte, values.zweite, values.dritte].filter(
      (value) => typeof value === "number",
    );
    return VERDICTS[Math.max(...measured.map(judged))] ?? null;
  },
  unknown: ({ values }) => {
    if (values.grund === "wenige") {
      return { word: "zu wenige", reason: "Weniger als drei Messungen" };
    }
    return values.grund === "ausfall"
      ? { word: "k. A.", reason: "Der Fühler ist ausgefallen" }
      : null;
  },
};

/** Warmth, judged by the number alone: good in the middle, and poor on either side of it. */
export const WARMTH: DatabaseNumberProperty = {
  id: "temperatur",
  label: "Temperatur in °C",
  type: "number",
  decimals: 1,
  icon: TemperatureIcon,
  bands: [
    { from: 18, upTo: 22, tone: "success", label: "Passend" },
    { from: 16, upTo: 24, tone: "warning", label: "Noch erlaubt" },
    { upTo: 16, tone: "danger", label: "Zu kalt" },
    { from: 24, tone: "danger", label: "Zu warm" },
  ],
};

/** Every room has a sensor of some kind: the filter offers no „Ohne Angabe“. */
export const SENSOR: DatabaseProperty = {
  id: "fuehler",
  label: "Fühler",
  type: "select",
  required: true,
  options: [
    { id: "haar", label: "Haarhygrometer", color: "brown" },
    { id: "kapazitiv", label: "Kapazitiv", color: "blue" },
    { id: "spiegel", label: "Taupunktspiegel", color: "purple" },
  ],
};

export const FLOOR: DatabaseProperty = {
  id: "etage",
  label: "Etage",
  type: "select",
  options: [
    { id: "unten", label: "Erdgeschoss", color: "gray" },
    { id: "oben", label: "Obergeschoss", color: "orange" },
  ],
};

export const ROOM_PROPERTIES: DatabaseProperty[] = [HUMIDITY, WARMTH, SENSOR, FLOOR];

type Room = [
  id: string,
  title: string,
  measured: readonly number[] | "wenige" | "ausfall" | null,
  temperatur: number | null,
  fuehler: string,
  etage: string | null,
];

const ROOMS: Room[] = [
  ["r1", "Cembalosaal", [0.48, 0.51, 0.5], 20.4, "spiegel", "oben"],
  // The first measurement alone would be good.
  ["r2", "Lautenkabinett", [0.52, 0.58, 0.71], 21.8, "kapazitiv", "oben"],
  ["r3", "Orgelwerkstatt", [0.44, 0.38, 0.41], 17.2, "haar", "unten"],
  ["r4", "Flötendepot", "wenige", 19.5, "kapazitiv", "unten"],
  ["r5", "Geigenzimmer", [0.55, 0.53, 0.49], 22, "kapazitiv", "oben"],
  ["r6", "Trommelkeller", [0.68, 0.7, 0.66], 14.6, "haar", "unten"],
  ["r7", "Glockenspielturm", "ausfall", null, "haar", "oben"],
  ["r8", "Harfensaal", [0.63, 0.59, 0.57], 24.6, "spiegel", "oben"],
  // Not measured yet, and nobody has said why.
  ["r9", "Leihdepot", null, null, "kapazitiv", null],
  ["r10", "Notenarchiv", "wenige", 18.9, "spiegel", "unten"],
];

export const ROOM_ITEMS: DatabaseItem[] = ROOMS.map(
  ([id, title, measured, temperatur, fuehler, etage]) => {
    const reason = typeof measured === "string" ? measured : null;
    const [first = null, second = null, third = null] =
      typeof measured === "string" || measured === null ? [] : measured;
    return {
      id,
      title,
      values: {
        feuchte: first,
        zweite: second,
        dritte: third,
        grund: reason,
        temperatur,
        fuehler,
        etage,
      },
    };
  },
);

const ALL = ["feuchte", "temperatur", "fuehler", "etage"];

export const ROOM_VIEWS: DatabaseViewConfig[] = [
  { id: "raeume", label: "Räume", type: "table", shown: ALL },
  { id: "liste", label: "Liste", type: "list", shown: ALL },
  { id: "nach-feuchte", label: "Nach Feuchte", type: "table", groupBy: "feuchte", shown: ALL },
  {
    id: "feuchtetafel",
    label: "Feuchte als Tafel",
    type: "board",
    groupBy: "feuchte",
    shown: ["feuchte", "temperatur", "fuehler"],
  },
  { id: "tafel", label: "Nach Fühler", type: "board", groupBy: "fuehler", shown: ALL.slice(0, 2) },
];
