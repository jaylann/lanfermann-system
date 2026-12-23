"use client";

import { type ReactNode, useContext, useState } from "react";

import { Button } from "@/components/button/button";
import { ButtonGroup } from "@/components/button-group/button-group";
import { buttonGroupFieldStates } from "@/components/button-group/button-group-variants";
import { Calendar, type DateRange } from "@/components/calendar/calendar";
import { MonthCalendar } from "@/components/calendar/month-calendar";
import { InputGroup } from "@/components/input-group/input-group";
import { Popover } from "@/components/popover/popover";
import type { FieldSize } from "@/internal/field";
import { FieldDisabledContext, FieldJoinContext } from "@/internal/field-context";
import { ChevronLeftGlyph, ChevronRightGlyph } from "@/internal/glyphs";
import {
  type DateLimitLabels,
  DEFAULT_END_TIME,
  DEFAULT_TIME,
  exampleRange,
  exampleTimedRange,
  formatRange,
  type HourCycle,
  limitWords,
  outsideLimits,
  parseIsoDate,
  parseIsoInterval,
  parseMoment,
  parseRange,
  splitIsoMoment,
  toIsoInterval,
} from "@/internal/iso-date";
import {
  exampleMonth,
  exampleMonthRange,
  formatMonthRange,
  monthNumber,
  monthOf,
  monthsAsDays,
  monthsOf,
  outsideMonths,
  parseMonthRange,
  wholeMonths,
} from "@/internal/iso-month";
import { ListMark } from "@/internal/list-mark";
import {
  PickerButton,
  pickerRow,
  PickerSheet,
  PickerTime,
  usePickerSheet,
} from "@/internal/picker-sheet";
import { useToday } from "@/internal/today";
import { TypedInput, type TypedInputProps, useReport, useTypedValue } from "@/internal/typed-input";
import { worded, type Wording } from "@/internal/wording";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { chosenPreset, type DateRangePreset, presetById, presetId } from "./presets";
import { stepDays, type StepDirection, stepMonths } from "./steps";

/**
 * The words a `DateRangeField` says on its own. Each is the language's (`LocaleProvider`)
 * unless given; a message is a finished sentence, or a function that is handed what the default
 * names.
 */
export type DateRangeFieldLabels = {
  /** The text is not a range. Handed an example the field would read: "14.11. – 30.11.2026". */
  invalid: Wording<[example: string]>;
  /** With `time`: handed "14.11., 09:00 – 16.11., 17:00", on the field's clock. */
  invalidWithTime: Wording<[example: string]>;
  /** With `granularity="month"`: the text is not months. Handed „Sept. – Nov. 2026“. */
  invalidMonths: Wording<[example: string]>;
  /** With `singleMonth`: the text is not one month. Handed „Nov. 2026“. */
  invalidMonth: Wording<[example: string]>;
  /** With `calendar={false}`: the text is no preset's name. Handed the first one's. */
  invalidPreset: Wording<[example: string]>;
  /**
   * A day lies outside `min` and `max`. Handed the limits as the field writes them: as days, and
   * with `granularity="month"` as months („Sept. 2026“).
   */
  limits: Partial<DateLimitLabels>;
  /**
   * Names the button that opens the calendar, for assistive tech: „Kalender öffnen“; with
   * `calendar={false}` „Liste öffnen“.
   */
  open: string;
  /** With `time`: the button that closes the sheet, „Fertig“. */
  done: string;
  /**
   * With `steps`: the arrow before the field, „Vorheriger Zeitraum“; with `granularity="month"`
   * and one month chosen „Vorheriger Monat“. Given, it is said in every mode.
   */
  previous: string;
  /** With `steps`: the arrow after the field, „Nächster Zeitraum“ or „Nächster Monat“. */
  next: string;
  /**
   * With `steps`: names the arrows and the field together, „Zeitraum“. Two stepped fields on a
   * page each say what they show („Umsatz im Zeitraum“).
   */
  steps: string;
};

/** Days: the default. Each end may take a time of day. */
type DayRangeProps = {
  /** What is picked: days (the default), or whole calendar months (`"month"`). */
  granularity?: "day";
  /** Each end also takes a time of day: a booking, not only a span of days. */
  time?: boolean;
  /** With `time`: the clock they are written on, 24 hours (the default) or 12 with AM and PM. */
  hourCycle?: HourCycle;
  singleMonth?: never;
};

/** Whole calendar months. */
type MonthRangeProps = {
  /**
   * Whole calendar months, from a year's grid of twelve, for a figure that is only kept per
   * month (costs, a monthly report). The value stays a range of days, from the first day of
   * the first month to the last day of the last; a value given that is not whole months is
   * shown and submitted as the months it touches. The field writes the months („Sept. – Nov.
   * 2026“, the year once; „Nov. 2026 – Jan. 2027“ across years) and reads them typed („Sept. –
   * Nov. 2026“, „11.2026“).
   */
  granularity: "month";
  /**
   * One month per press, for a report of one month. Without it a second press extends the
   * month to a range of months.
   */
  singleMonth?: boolean;
  time?: never;
  hourCycle?: never;
};

export type DateRangeFieldProps = Omit<
  TypedInputProps,
  "text" | "onTextChange" | "onCommit" | "formValue" | "problem" | "size" | "min" | "max"
> &
  (DayRangeProps | MonthRangeProps) & {
    /** Classes for the field as a whole, e.g. its width. */
    className?: string;
    /**
     * The range as two ISO strings (`{ from: "2026-11-14", to: "2026-11-30" }`, with `time`
     * `2026-11-14T09:00`), both `""` for none (controlled).
     */
    value?: DateRange;
    /** The range at first (uncontrolled). */
    defaultValue?: DateRange;
    /** Reports the range, both ends `""` when the field is empty or cannot be read. */
    onValueChange?: (value: DateRange) => void;
    /**
     * The first and the last day that can be chosen, as ISO dates. With `granularity="month"`
     * they leave out the months wholly outside them; a month they cut can still be chosen, and
     * the value then covers the whole month, past the limit (the running month with `max` set to
     * today). For whole months only, pass the first day of a month as `min` and the last as `max`.
     */
    min?: string;
    max?: string;
    /**
     * `false` offers the `presets` alone, without a calendar: for a page that keeps a fixed set
     * of windows and no free range. The sheet is the list, and the field says the chosen one's
     * name and reads only names. `time` does not apply then.
     *
     * `"preview"` offers the presets alone as well, and keeps a calendar beside the list that
     * only shows: the days of the preset under the pointer or with the keyboard focus, else
     * of the chosen one. Nothing in it can be pressed, the keyboard stays in the list, and its
     * month keys turn the months. With `granularity="month"` it is taken as `false`.
     */
    calendar?: boolean | "preview";
    /**
     * With `calendar="preview"`: how many months the calendar shows, one (the default) or two
     * side by side, for windows that cross the end of a month („Letzte 30 Tage“).
     */
    previewMonths?: 1 | 2;
    /** The size of the field, from the density. */
    size?: FieldSize;
    /**
     * Arrows joined to the field's edges, one raised fitting with it (`‹ [ Letzte 7 Tage ] ›`:
     * the field gives up its socket for the fitting's face, and its focus stands around all
     * three), that move the range by its own length: a range of days by its number of days
     * (seven days to the seven before or after; a whole month too, by its days), and with
     * `granularity="month"` months by their number (a month to the month before or after). A
     * preset steps by its own
     * length too (a rolling window to the window before; „Dieser Monat“ in a field of days by its
     * days) and is a plain range from then on. A step stops at `min` or `max`, keeping the length
     * where there is room: give `max` (today, as a rule), or a rolling window steps on into the
     * future. The arrow at a limit, and both without a range, cannot be pressed but stay in the
     * Tab order and keep their names. For a page that reads one period after another (costs per
     * month, a week of sales).
     */
    steps?: boolean;
    /** The day that counts as today, as an ISO date. The real one unless given. */
    today?: string;
    /**
     * Ranges to take with one press, worked out from today: `[lastDays(7), lastDays(28),
     * lastDays(90)]`. They stand in a column at the left of the calendar (above it on a phone),
     * and the one the range is carries the disc. The field then says its name („Letzte 28 Tage“)
     * and reads the name back when it is typed; with `time` it says the dates. Without `preset`
     * a preset is told by its days: two presets with the same days on a day (a day and „Letzte
     * 24 Stunden“ made of the same two days) are the same to the field, which names the first.
     */
    presets?: readonly DateRangePreset[];
    /**
     * Which preset `value` stands for, by its `presetId` (controlled, with `onPresetChange`): the
     * field names and marks that one whatever its days are. For a page that narrows a preset
     * („Alles“ from the project's first day on), or offers two that cover the same days. `null`
     * says that these are days of their own: the field writes them, also where they are a
     * preset's. Without it, or with an id none of the `presets` has, the field compares the days.
     * An empty range is no preset, and with `time` the field still writes the dates.
     *
     * Set it together with `value`: over days that arrive first, the old name stands until the
     * new id is there. A pick hands over the preset's own days: narrow them again, or narrow
     * them in its `range`.
     */
    preset?: string | null;
    /**
     * What is chosen is no longer what `preset` says. Handed the `presetId` of the preset taken,
     * or `null` where it was left for days of one's own: typed, picked in the calendar, stepped
     * to, or the field emptied. It is called also where the days stay the same and
     * `onValueChange` is silent, and before that one where both are. A new time of day set
     * in the sheet keeps the preset. Without `preset` it tells of every such choice.
     */
    onPresetChange?: (id: string | null) => void;
    /**
     * A preset was taken: pressed in the sheet, or its name typed and the text read. Handed
     * its `presetId` (`"last-28"`). It is called for every pick, also of the preset the field
     * already shows, where `onValueChange` stays silent because the range did not change; when
     * both are called, this comes first. Days that happen to be a preset's, typed or picked in
     * the calendar, are no pick, and neither is a step of the arrows.
     */
    onPresetPick?: (id: string) => void;
    /** Names the presets for assistive tech. */
    presetsLabel?: string;
    /** Any of the field's other words, in place of the language's (`DateRangeFieldLabels`). */
    labels?: Partial<DateRangeFieldLabels>;
  };

type End = { date: string; time: string };

/** What a field's text is read as: a preset's name, one month, months, moments or days. */
type TextKind = "preset" | "month" | "months" | "moments" | "days";

/** Both ends as they are stored: with their times, in order, or as days only. */
function settle(from: End, to: End, time: boolean): DateRange {
  if (!time) return { from: from.date, to: to.date };
  const start = from.time || DEFAULT_TIME;
  // On one day the end is not before the start.
  const end =
    to.time || (from.date === to.date && start > DEFAULT_END_TIME ? start : DEFAULT_END_TIME);
  const first = `${from.date}T${start}`;
  const last = `${to.date}T${end}`;
  return first <= last ? { from: first, to: last } : { from: last, to: first };
}

/**
 * A span of days: "Urlaub vom … bis", "Leistungszeitraum". With `time`, from a moment to a
 * moment: a booking.
 *
 * It is typed the German way and read when the field is left: `14.11. – 30.11.2026`,
 * `14.–30.11.`, `14.11.2026 bis 30.11.2026`; with times `14.11., 9:00 – 16.11., 17:00` or, on one
 * day, `14.11. 9–17 Uhr`. One date alone is a range of that day. In the calendar the first press
 * sets one end and the second the other; with times, each end has a small `TimeField` under it.
 *
 * A press into the text opens the sheet (the presets and the calendar) as well and leaves the
 * focus in the text, so the range can be typed or picked, whichever comes first; ArrowDown goes
 * into the calendar, Escape and Tab close it. A field that cannot be changed opens nothing.
 *
 * Under a `LocaleProvider` with `en` it is typed and written the American way, month first:
 * `11/14 – 11/30/2026`, `11/14/2026 to 11/30/2026`, `11/14-11/30`; with times `11/14, 9:00 –
 * 11/16, 17:00` or `11/14 9 am – 5 pm`. Dates with dots are not read there.
 *
 * The value is `{ from, to }` in ISO strings. Inside a `Form`, `name` submits both as one ISO
 * interval, `2026-11-14/2026-11-30`: split it at the slash.
 *
 * On a dashboard it carries `presets`: „Letzte 7 Tage“, 28, 90 (`lastDays`), taken with one
 * press. They are worked out from today, which the browser knows and a server does not: pass
 * `today` where the page is rendered ahead of time, so the field reads the same before and
 * after it has started.
 *
 * A page that knows which preset it shows says so by its id, `preset="last-28"`, and hears of
 * another choice through `onPresetChange` (`null`: days of one's own). The field then goes by
 * that and not by the days.
 *
 * With `granularity="month"` it picks whole months, for figures kept per month (costs, a
 * monthly report): the sheet shows a year of months, one press takes a month and a second the
 * range up to another (`singleMonth`: one month per press). With `calendar={false}` it offers
 * the presets alone, for a page with a fixed set of windows („Letzte 24 Stunden“, 7 Tage, 30
 * Tage) and no free range; with `calendar="preview"` a calendar beside that list shows the
 * days of the window one looks at, and lets nobody choose a day.
 */
export function DateRangeField({
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  time = false,
  granularity = "day",
  singleMonth = false,
  calendar = true,
  previewMonths = 1,
  hourCycle = 24,
  size,
  className,
  steps = false,
  today,
  presets,
  preset: presetGiven,
  onPresetChange,
  onPresetPick,
  presetsLabel,
  labels,
  disabled,
  onPointerUp,
  onKeyDown,
  onBlur,
  ...props
}: DateRangeFieldProps) {
  const { locale, messages } = useLocale();
  const words = messages.dateRangeField;
  const months = granularity === "month";
  // The presets are all there is to take: the sheet is their list, or their list beside a
  // calendar that only shows them (days; a year of months has no such calendar).
  const alone = calendar !== true;
  const preview = calendar === "preview" && !months;
  const withTime = time && !months && !alone;
  const limits = limitWords(labels?.limits, messages.dateField.limits);
  const monthLimits = limitWords(labels?.limits, words.monthLimits);
  /** Why a day cannot be chosen; with months, why its month cannot. */
  const outside = (date: string) => {
    if (!months) return outsideLimits(date, min, max, limits, locale);
    const month = monthOf(date);
    return month && outsideMonths(month, min, max, monthLimits, locale);
  };
  const todayIso = useToday(today);
  const now = parseIsoDate(todayIso);
  /** What a preset is called: as `lastDays` counts it, in the field's language, or its label. */
  const nameOf = (preset: DateRangePreset) =>
    preset.days === undefined ? preset.label : words.lastDays(preset.days);
  // What the text is read as, which decides the example the field gives and the message for
  // text it cannot read.
  const reads: TextKind = alone
    ? "preset"
    : months
      ? singleMonth
        ? "month"
        : "months"
      : withTime
        ? "moments"
        : "days";
  const { example, invalid } = ((): { example: string; invalid: Wording<[string]> } => {
    switch (reads) {
      case "preset":
        return {
          example: presets?.[0] ? nameOf(presets[0]) : "",
          invalid: labels?.invalidPreset ?? words.invalidPreset,
        };
      case "month":
        return {
          example: exampleMonth(locale),
          invalid: labels?.invalidMonth ?? words.invalidMonth,
        };
      case "months":
        return {
          example: exampleMonthRange(locale),
          invalid: labels?.invalidMonths ?? words.invalidMonths,
        };
      case "moments":
        return {
          example: exampleTimedRange(locale, hourCycle),
          invalid: labels?.invalidWithTime ?? words.invalidWithTime,
        };
      case "days":
        return { example: exampleRange(locale), invalid: labels?.invalid ?? words.invalid };
      default: {
        const never: never = reads;
        return never;
      }
    }
  })();
  // A preset is named in the field (Justin, 2026-11-21); a booking's times are not in a name.
  const named = !withTime;
  /** A preset's days on a day; with months, the whole months they touch, as the field holds. */
  const widen = months ? wholeMonths : (days: DateRange) => days;
  const daysOf = (preset: DateRangePreset, on: string) => widen(preset.range(on));
  /** The preset a range stands for: the page's (`preset`), else the one with its days. */
  const presetFor = (range: DateRange) =>
    chosenPreset(presets, presetGiven, range, todayIso, widen);
  /**
   * The range as the field writes it: a preset's name, or its two ends (its months). The browser
   * learns the day after its first render: a range that is a preset by its days is named from
   * then on, one named by the page at once.
   */
  const show = (interval: string) => {
    const range = parseIsoInterval(interval);
    const preset = named ? presetFor(range) : undefined;
    if (preset) return nameOf(preset);
    return months ? formatMonthRange(range, locale) : formatRange(range, locale, hourCycle);
  };
  /** The preset whose name the text is, typed in any case; none on a day not known yet. */
  const presetNamed = (text: string) =>
    named && todayIso
      ? presets?.find((each) => nameOf(each).toLowerCase() === text.trim().toLowerCase())
      : undefined;
  const typed = useTypedValue({
    // Inside, the range is its interval string: one value to compare and to submit.
    value: value && toIsoInterval(value),
    defaultValue: toIsoInterval(defaultValue),
    onValueChange: onValueChange && ((interval) => onValueChange(parseIsoInterval(interval))),
    show,
    writtenIn: locale,
    // The presets alone and one month at a time read less than they write (a range given from
    // outside): what the field shows of the value stays the value. So does the name of a preset
    // the page names, whose own days may be others.
    keepsShown: alone || singleMonth || (named && presetById(presets, presetGiven) !== undefined),
    read: (text) => {
      // A preset's name, typed, is that preset.
      const preset = presetNamed(text);
      if (preset) {
        const range = daysOf(preset, todayIso);
        const problem = outside(range.from) ?? outside(range.to);
        if (problem) return { problem, outside: true };
        return toIsoInterval(range);
      }
      if (alone) return { problem: worded(invalid, example) };
      if (months) {
        const read = parseMonthRange(text, locale, now);
        if (!read || (singleMonth && monthNumber(read.from) !== monthNumber(read.to))) {
          return { problem: worded(invalid, example) };
        }
        const days = monthsAsDays(read.from, read.to);
        const problem = outside(days.from) ?? outside(days.to);
        if (problem) return { problem, outside: true };
        return toIsoInterval(days);
      }
      const day = parseMoment(text, locale, now);
      const read = parseRange(text, locale, now) ?? (day && { from: day, to: day });
      if (!read) return { problem: worded(invalid, example) };
      const problem = outside(read.from.date) ?? outside(read.to.date);
      if (problem) return { problem, outside: true };
      return toIsoInterval(settle(read.from, read.to, withTime));
    },
  });
  // The presets alone, and none given: there is nothing to open.
  const nothingToOpen = alone && !(presets && presets.length > 0);
  const picker = usePickerSheet({ disabled: disabled || nothingToOpen, readOnly: props.readOnly });
  // On its own: a `ref` read off `picker` would make React's compiler take all of it for a ref.
  const { setAnchor } = picker;
  const range = parseIsoInterval(typed.value);
  const from = splitIsoMoment(range.from);
  const to = splitIsoMoment(range.to);
  // Times set before the days were picked wait here.
  const [waiting, setWaiting] = useState({ from: DEFAULT_TIME, to: DEFAULT_END_TIME });
  const clock = { from: from?.time || waiting.from, to: to?.time || waiting.to };

  const setClock = (end: "from" | "to", next: string) => {
    const times = { ...clock, [end]: next };
    setWaiting(times);
    if (!from || !to) return;
    typed.set(
      toIsoInterval(
        settle({ date: from.date, time: times.from }, { date: to.date, time: times.to }, true),
      ),
    );
  };

  const chosen = presetFor(range);
  const reportPreset = useReport<string | null>(presetGiven, onPresetChange);
  /** A preset was taken. Told before its days: they may stay the same, and it is still a pick. */
  const reportPick = (preset: DateRangePreset) => {
    onPresetPick?.(presetId(preset));
    reportPreset(presetId(preset));
  };
  /** Days of one's own, picked or stepped to: whatever they are, they are no preset. */
  const setOwn = (days: DateRange) => {
    reportPreset(null);
    typed.set(toIsoInterval(days));
  };
  /** A preset is the whole answer: its days, with the times the sheet holds, and the sheet goes. */
  const pick = (preset: DateRangePreset) => {
    const days = daysOf(preset, todayIso);
    reportPick(preset);
    typed.set(
      toIsoInterval(
        settle({ date: days.from, time: clock.from }, { date: days.to, time: clock.to }, withTime),
      ),
    );
    picker.close();
  };
  /** A preset that reaches past `min` or `max`, or on a day not known yet, cannot be taken. */
  const unavailable = (preset: DateRangePreset) => {
    const days = daysOf(preset, todayIso);
    if (days.from === "") return true;
    return (outside(days.from) ?? outside(days.to)) !== undefined;
  };
  /**
   * Typing has ended. A preset's name typed over what the field showed is a pick, and anything
   * else typed over it leaves the preset; both are told before the text is read and the value
   * reported. The shown text committed again (leaving the field, Enter in it) is neither, and
   * text that could not be read has left the preset once, however often the field is passed.
   */
  const commit = () => {
    if (typed.text !== typed.written) {
      const preset = presetNamed(typed.text);
      if (preset && !unavailable(preset)) reportPick(preset);
      else if (!typed.refused) reportPreset(null);
    }
    return typed.commit();
  };
  const list = presets &&
    presets.length > 0 && {
      presets,
      chosen,
      label: presetsLabel ?? words.presets,
      nameOf,
      unavailable,
      onPick: pick,
    };

  // A disabled field disables its group, and with it the arrows (`Button` reads the group).
  const off = useContext(FieldDisabledContext) || Boolean(disabled);
  // A range of one month is stepped by the month, and its arrows say so.
  const spanned = steps && months ? monthsOf(range) : undefined;
  const oneMonth = spanned && monthNumber(spanned.from) === monthNumber(spanned.to);
  /** An arrow: where it takes the range, or disabled at a limit, without a range or read-only. */
  const stepKey = (direction: StepDirection, slot: string, label: string, glyph: ReactNode) => {
    const next = props.readOnly
      ? undefined
      : (months ? stepMonths : stepDays)(range, direction, min, max);
    return (
      <Button
        iconOnly
        data-slot={slot}
        aria-label={label}
        disabled={!next}
        // At a limit it stays in the Tab order with its name, and the key just pressed keeps
        // the focus when its step reached the limit. A disabled field takes its arrows out too.
        focusableWhenDisabled={!off}
        // Its target reaches 12px outward on a touch screen, to 44px; nothing stands there,
        // and the field's target on the inner side keeps its own.
        className={direction < 0 ? "pointer-coarse:after:-start-3" : "pointer-coarse:after:-end-3"}
        onClick={() => next && setOwn(next)}
      >
        {glyph}
      </Button>
    );
  };

  const field = (
    <Popover open={picker.open} onOpenChange={picker.onOpenChange}>
      <FieldJoinContext value={steps}>
        <InputGroup
          ref={setAnchor}
          data-slot="date-range-field"
          size={size}
          className={steps ? undefined : className}
        >
          <TypedInput
            placeholder={example ? messages.dateField.example(example) : undefined}
            text={typed.text}
            onTextChange={typed.setText}
            onCommit={commit}
            // A value given that is not whole months is submitted as the months it is shown as.
            formValue={months ? toIsoInterval(wholeMonths(range)) : typed.value}
            problem={typed.problem}
            outside={typed.outside}
            disabled={disabled}
            className="tabular-nums"
            {...props}
            {...picker.inputHandlers({ onPointerUp, onKeyDown, onBlur })}
            data-slot="date-range-field-input"
          />
          <PickerButton
            size={size}
            disabled={disabled || props.readOnly || nothingToOpen}
            label={labels?.open ?? (alone ? words.openPresets : undefined)}
          />
        </InputGroup>
      </FieldJoinContext>
      <PickerSheet picker={picker} label={words.sheet} done={withTime} doneLabel={labels?.done}>
        <div className="flex flex-col gap-3 sm:flex-row">
          {list &&
            (preview ? (
              <PresetPreview
                {...list}
                value={{ from: from?.date ?? "", to: to?.date ?? "" }}
                daysOf={(preset) => daysOf(preset, todayIso)}
                months={previewMonths}
                min={min}
                max={max}
                today={today}
              />
            ) : (
              <PresetList {...list} alone={alone} />
            ))}
          {alone ? null : months ? (
            <MonthCalendar
              value={{ from: from?.date ?? "", to: to?.date ?? "" }}
              singleMonth={singleMonth}
              min={min}
              max={max}
              today={today}
              onValueChange={(days, done) => {
                setOwn(days);
                // A month waits for a second press, which makes the range and is the answer.
                if (done) picker.close();
              }}
            />
          ) : (
            <Calendar
              mode="range"
              value={{ from: from?.date ?? "", to: to?.date ?? "" }}
              min={min}
              max={max}
              today={today}
              onValueChange={(days) => {
                setOwn(
                  settle(
                    { date: days.from, time: clock.from },
                    { date: days.to, time: clock.to },
                    withTime,
                  ),
                );
                // Two days are the whole answer; with times there is more to set.
                if (!withTime) picker.close();
              }}
            />
          )}
        </div>
        {withTime && (
          <div className={pickerRow}>
            <PickerTime
              label={messages.dateRangeField.from}
              hourCycle={hourCycle}
              value={clock.from}
              // Text that is no time is not taken: the field goes back to the time it had.
              onValueChange={(next) => next !== "" && setClock("from", next)}
            />
            <PickerTime
              label={messages.dateRangeField.to}
              hourCycle={hourCycle}
              value={clock.to}
              onValueChange={(next) => next !== "" && setClock("to", next)}
              onKeyDown={(event) => {
                if (event.key === "Enter") picker.close();
              }}
            />
          </div>
        )}
      </PickerSheet>
    </Popover>
  );
  if (!steps) return field;
  return (
    <ButtonGroup
      aria-label={labels?.steps ?? words.steps}
      size={size}
      disabled={off}
      data-slot="date-range-field-steps"
      // The fitting wears the field's focus and invalid edge around all three parts.
      className={cn("flex w-full min-w-0 shrink", buttonGroupFieldStates, className)}
    >
      {stepKey(
        -1,
        "date-range-field-previous",
        labels?.previous ?? (oneMonth ? words.previousMonth : words.previous),
        <ChevronLeftGlyph />,
      )}
      {field}
      {stepKey(
        1,
        "date-range-field-next",
        labels?.next ?? (oneMonth ? words.nextMonth : words.next),
        <ChevronRightGlyph />,
      )}
    </ButtonGroup>
  );
}

type PresetListProps = {
  presets: readonly DateRangePreset[];
  chosen: DateRangePreset | undefined;
  label: string;
  nameOf: (preset: DateRangePreset) => string;
  unavailable: (preset: DateRangePreset) => boolean;
  onPick: (preset: DateRangePreset) => void;
};

/**
 * The presets beside a calendar that only shows (`calendar="preview"`): the calendar draws the
 * days of the preset under the pointer, else of the one with the keyboard focus, else the
 * field's range, which is also what the chosen preset shows (a page may have narrowed its days).
 * Looking picks nothing; a press on a preset does, as in the list alone. What
 * is looked at is kept here, inside the sheet, so each opening starts on the field's range.
 */
function PresetPreview({
  value,
  daysOf,
  months,
  min,
  max,
  today,
  ...list
}: PresetListProps & {
  /** The field's range, as days. */
  value: DateRange;
  /** A preset's days today. */
  daysOf: (preset: DateRangePreset) => DateRange;
  months: 1 | 2;
  min?: string;
  max?: string;
  today?: string;
}) {
  // Kept by the id: a page may write its presets anew on every render.
  const [looked, setLooked] = useState<{ pointer?: string; focus?: string }>({});
  const seen = presetById(list.presets, looked.pointer ?? looked.focus);
  const preset = seen === list.chosen ? undefined : seen;
  return (
    <>
      <PresetList
        {...list}
        alone={false}
        onLook={(by, next) => setLooked((before) => ({ ...before, [by]: next && presetId(next) }))}
      />
      <Calendar
        mode="range"
        readOnly
        months={months}
        value={preset ? daysOf(preset) : value}
        min={min}
        max={max}
        today={today}
      />
    </>
  );
}

/**
 * The presets in the sheet: a column at the left of the calendar behind a hairline, from `sm`
 * up, and above it on a phone, where the calendar takes the sheet's width. Each is a row of a
 * list with the disc at its right end for the one the range is, the chosen-row rule of every
 * list (Justin, 2026-11-21, over a row of quiet keys above the calendar, which wrapped).
 */
function PresetList({
  presets,
  alone,
  chosen,
  label,
  nameOf,
  unavailable,
  onPick,
  onLook,
}: PresetListProps & {
  /** Without a calendar beside it: no hairline, and at least as wide as the field. */
  alone: boolean;
  /**
   * Which preset is looked at, and how: under the pointer, or with the keyboard focus;
   * `undefined` once the pointer or the focus has left it.
   */
  onLook?: (by: "pointer" | "focus", preset: DateRangePreset | undefined) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="date-range-field-presets"
      className={cn(
        "flex flex-col gap-0.5",
        alone
          ? // The sheet's padding is taken off the field's width.
            "min-w-[calc(var(--anchor-width)-1.5rem)]"
          : "border-b border-hairline pb-3 sm:w-40 sm:border-r sm:border-b-0 sm:pr-3 sm:pb-0",
      )}
    >
      {presets.map((preset) => {
        const on = preset === chosen;
        return (
          <button
            key={preset.label}
            type="button"
            data-slot="date-range-field-preset"
            aria-pressed={on}
            disabled={unavailable(preset)}
            onClick={() => onPick(preset)}
            onPointerEnter={onLook && (() => onLook("pointer", preset))}
            onPointerLeave={onLook && (() => onLook("pointer", undefined))}
            onFocus={onLook && (() => onLook("focus", preset))}
            onBlur={onLook && (() => onLook("focus", undefined))}
            className={cn(
              "group flex min-h-(--control-item) items-center gap-2.5 rounded-md px-2.5 text-left text-control whitespace-nowrap text-fg select-none",
              "transition-colors spring-settle hover:bg-hover hover:spring-snap",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              "disabled:pointer-events-none disabled:text-on-disabled",
            )}
          >
            {nameOf(preset)}
            <ListMark on={on} className="ml-auto" />
          </button>
        );
      })}
    </div>
  );
}
