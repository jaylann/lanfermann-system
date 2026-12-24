import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { Slider, SliderControl, SliderLabel, type SliderProps, SliderValue } from "./slider";
import type { SliderMark } from "./use-slider-marks";

// Invented: what an old house needs before a heat pump can warm it, and other everyday scales.

export const whole = { maximumFractionDigits: 0 } as const;
export const percent = { style: "percent", maximumFractionDigits: 0 } as const;
export const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
const unit = (name: string) => ({ style: "unit", unit: name, maximumFractionDigits: 0 }) as const;

export type Setting = Omit<SliderProps<number>, "marks"> & {
  name: string;
  marks: readonly SliderMark[];
};

/** What it takes lies above, and two others stand around it. */
export const roof: Setting = {
  name: "Dämmung auf dem Dach",
  defaultValue: 8,
  max: 30,
  format: unit("centimeter"),
  marks: [
    { value: 8, label: "heute", origin: true },
    { value: 14, label: "Vorschrift" },
    { value: 20, label: "mindestens", goal: true },
    { value: 26, label: "Passivhaus" },
  ],
};

/** What it takes lies below. */
export const flow: Setting = {
  name: "Vorlauf der Heizung",
  defaultValue: 65,
  max: 80,
  format: unit("celsius"),
  marks: [
    { value: 65, label: "heute", origin: true },
    { value: 50, label: "höchstens", goal: true },
  ],
};

/** Five marks, four of them with about twenty letters, two of them 2 % apart. */
export const hour: Setting = {
  name: "Preis einer Stunde",
  defaultValue: 68,
  max: 120,
  format: euro,
  marks: [
    { value: 52, label: "Kosten ohne Gewinn" },
    { value: 68, label: "heute", origin: true },
    { value: 70, label: "üblich in der Stadt" },
    { value: 84, label: "deckt auch den Urlaub", goal: true },
    { value: 112, label: "teuerster Mitbewerber" },
  ],
};

/** A mark at each end, and one under the thumb. */
export const equity: Setting = {
  name: "Eigenkapital",
  defaultValue: 0.15,
  max: 1,
  step: 0.01,
  format: percent,
  marks: [
    { value: 0, label: "volle Finanzierung" },
    { value: 0.15, label: "heute", origin: true },
    { value: 0.2, label: "günstigerer Zins", goal: true },
    { value: 1, label: "ohne Bank" },
  ],
};

/** Two next to each other, and one at the end. */
export const quality: Setting = {
  name: "Bildqualität",
  defaultValue: 84,
  format: whole,
  marks: [
    { value: 82, label: "empfohlen", goal: true },
    { value: 84, label: "bisher", origin: true },
    { value: 100, label: "Original" },
  ],
};

/** None so far, and what it would take lies past the end of the scale. */
export const courses: Setting = {
  name: "Kurse im Monat",
  defaultValue: 0,
  max: 40,
  format: whole,
  marks: [
    { value: 0, label: "heute", origin: true },
    { value: 64, label: "decken die Miete", goal: true },
  ],
};

/** What it would take lies far past the end, with others on the scale. */
export const seats: Setting = {
  name: "Karten für den Sommer",
  defaultValue: 24,
  max: 150,
  format: whole,
  marks: [
    { value: 24, label: "heute", origin: true },
    { value: 110, label: "letztes Jahr" },
    { value: 480, label: "decken den Saal", goal: true },
  ],
};

/** The scale runs in multiples of today, and the amounts are hidden. */
export const hidden: Setting = {
  name: "Einnahmen gegenüber heute",
  defaultValue: 1,
  max: 3,
  step: 0.1,
  format: { minimumFractionDigits: 1, maximumFractionDigits: 1 },
  marks: [
    { value: 1, label: "heute", origin: true },
    { value: 2.2, label: "letztes Jahr" },
    { value: 9.4, label: "decken den Saal", goal: true },
  ].map((mark) => ({ ...mark, text: "•••\u00a0€" })),
};

/** Long words close to each other, which stand on rows, the last of them past the end. */
export const rent: Setting = {
  name: "Miete für den Saal",
  defaultValue: 620,
  max: 900,
  step: 10,
  format: euro,
  marks: [
    { value: 620, label: "heute", origin: true },
    { value: 700, label: "üblich in der Stadt" },
    { value: 840, label: "teuerster Saal am Ort" },
    { value: 1450, label: "deckt auch die Heizung", goal: true },
  ],
};

/** One that lies before the start of the scale. */
export const cooling: Setting = {
  name: "Kühlraum",
  defaultValue: 6,
  min: 2,
  max: 12,
  format: unit("celsius"),
  marks: [
    { value: -18, label: "für Tiefkühlware" },
    { value: 6, label: "heute", origin: true },
  ],
};

/** Past the end of the scale: alone with today, beside others, on rows, hidden, before its start. */
export const past = [courses, seats, rent, hidden, cooling];

export const discount: Setting = {
  name: "Rabatt für Stammkunden",
  defaultValue: 0.1,
  max: 0.3,
  step: 0.01,
  format: percent,
  marks: [{ value: 0.1, label: "üblich" }],
};

export const overtime: Setting = {
  name: "Überstunden im Monat",
  defaultValue: 21,
  max: 40,
  format: unit("hour"),
  marks: [
    { value: 28, label: "heute", origin: true },
    { value: 12, label: "im Vertrag", goal: true },
  ],
};

/** Marks without a name. */
export const loudness: Setting = {
  name: "Lautstärke",
  defaultValue: 35,
  marks: [{ value: 0 }, { value: 50 }, { value: 100 }],
};

/** One of them lies between two steps. */
export const warmth: Setting = {
  name: "Raumtemperatur",
  defaultValue: 21,
  min: 14,
  max: 26,
  format: { style: "unit", unit: "celsius", maximumFractionDigits: 1 },
  marks: [
    { value: 18.5, label: "nachts" },
    { value: 21, label: "tagsüber", origin: true },
  ],
};

/** A slider with its name and its value over it, as a form has it. */
export function Marked({ name, ...props }: Setting) {
  return (
    <Slider {...props}>
      <SliderLabel>{name}</SliderLabel>
      <SliderValue />
      <SliderControl />
    </Slider>
  );
}

export const Column = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn("flex flex-col gap-9", className)}>{children}</div>
);
