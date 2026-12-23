import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, startTransition, useState } from "react";
import { expect, screen, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import type { DateRange } from "@/components/calendar/calendar";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/field/field";
import { LocaleProvider } from "@/locale/locale";

import { DateRangeField, type DateRangeFieldProps } from "./date-range-field";
import { lastDays } from "./presets";

const meta = {
  title: "Components/DateRangeField",
  component: DateRangeField,
  // A fixed "today", so the pictures do not change from day to day.
  args: { today: "2026-11-14" },
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 420, height: 150 },
      target: '[data-slot="date-range-field"]',
    },
  },
} satisfies Meta<typeof DateRangeField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Opens the calendar as soon as the story stands, for a picture of the open sheet. */
function Opened({ children }: { children: ReactNode }) {
  return (
    <div
      ref={(node) => {
        const button = node?.querySelector<HTMLButtonElement>('[data-slot="input-group-button"]');
        if (button && button.getAttribute("aria-expanded") !== "true") button.click();
      }}
    >
      {children}
    </div>
  );
}

/**
 * A span of days, typed ("14.–30.11.", "14.11. bis 30.11.2026") or picked with two presses in
 * the calendar.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [{ name: "open", click: '[data-slot="input-group-button"]', frames: 8 }],
    },
  },
  render: (args) => (
    <Field className="w-72">
      <FieldLabel>Betriebsurlaub</FieldLabel>
      <DateRangeField {...args} defaultValue={{ from: "2026-12-21", to: "2027-01-04" }} />
      <FieldDescription>In dieser Zeit nehmen wir keine Aufträge an.</FieldDescription>
    </Field>
  ),
};

export const Empty: Story = {
  render: (args) => (
    <Field className="w-72">
      <FieldLabel>Leistungszeitraum</FieldLabel>
      <DateRangeField {...args} />
    </Field>
  ),
};

/** With `time`, each end is a moment: a booking. One day is typed as "14.11. 9–17 Uhr". */
export const WithTimes: Story = {
  parameters: { visual: { viewport: { width: 480, height: 150 } } },
  render: (args) => (
    <Field className="w-96 max-w-full">
      <FieldLabel>Hebebühne gebucht</FieldLabel>
      <DateRangeField
        today={args.today}
        time
        defaultValue={{ from: "2026-11-16T08:00", to: "2026-11-18T16:30" }}
      />
    </Field>
  ),
};

/** The calendar, open: the range is one raised shape over its days. */
export const Open: Story = {
  parameters: { visual: { viewport: { width: 420, height: 470 }, clip: "viewport" } },
  render: (args) => (
    <Opened>
      <Field className="w-72">
        <FieldLabel>Leistungszeitraum</FieldLabel>
        <DateRangeField {...args} defaultValue={{ from: "2026-11-16", to: "2026-11-27" }} />
      </Field>
    </Opened>
  ),
};

/** With times, the sheet carries a time field for the start and one for the end, and "Fertig". */
export const OpenWithTimes: Story = {
  parameters: { visual: { viewport: { width: 480, height: 570 }, clip: "viewport" } },
  render: (args) => (
    <Opened>
      <Field className="w-96 max-w-full">
        <FieldLabel>Hebebühne gebucht</FieldLabel>
        <DateRangeField
          today={args.today}
          time
          defaultValue={{ from: "2026-11-16T08:00", to: "2026-11-18T16:30" }}
        />
      </Field>
    </Opened>
  ),
};

export const Disabled: Story = {
  render: (args) => (
    <Field disabled className="w-72">
      <FieldLabel>Betriebsurlaub</FieldLabel>
      <DateRangeField {...args} defaultValue={{ from: "2026-12-21", to: "2027-01-04" }} />
    </Field>
  ),
};

const iso = (range: DateRange) => (range.from === "" ? "leer" : `${range.from}/${range.to}`);

const lookBack = [lastDays(7), lastDays(28), lastDays(90)];

/**
 * On a dashboard: „Letzte 7 Tage“, 28 and 90, taken with one press. The field names the preset
 * the range is.
 */
export const Presets: Story = {
  render: (args) => (
    <Field className="w-72">
      <FieldLabel>Zeitraum</FieldLabel>
      <DateRangeField
        {...args}
        presets={lookBack}
        defaultValue={{ from: "2026-10-18", to: "2026-11-14" }}
      />
    </Field>
  ),
};

/** The presets as a column at the left of the calendar, the disc by the one the range is. */
export const PresetsOpen: Story = {
  parameters: {
    visual: {
      viewport: { width: 700, height: 470 },
      clip: "viewport",
    },
  },
  render: (args) => (
    <Opened>
      <Field className="w-72">
        <FieldLabel>Zeitraum</FieldLabel>
        <DateRangeField
          {...args}
          presets={lookBack}
          defaultValue={{ from: "2026-10-18", to: "2026-11-14" }}
        />
      </Field>
    </Opened>
  ),
};

/** On a phone the column stands above the calendar. */
export const PresetsOpenPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 640 }, clip: "viewport" } },
  render: PresetsOpen.render,
};

function ReportedPresets() {
  const [value, setValue] = useState<DateRange>({ from: "2026-11-02", to: "2026-11-06" });
  return (
    <Field className="w-96 max-w-full">
      <FieldLabel>Zeitraum</FieldLabel>
      <DateRangeField
        value={value}
        onValueChange={setValue}
        today="2026-11-14"
        min="2026-09-01"
        presets={lookBack}
      />
      <FieldError />
      <FieldDescription>
        Wert: <span data-testid="value">{iso(value)}</span>
      </FieldDescription>
    </Field>
  );
}

/**
 * As a test: a preset is taken with one press and closes the sheet, the field names it, the
 * disc stands by it when the sheet opens again, a preset past `min` cannot be taken, and a
 * preset's name typed is that preset.
 */
export const KeyboardPresets: Story = {
  render: () => <ReportedPresets />,
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Zeitraum");
    const value = canvas.getByTestId("value");

    await step("A preset is taken with one press", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Kalender öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      const presets = within(sheet).getByRole("group", { name: "Schnellauswahl" });
      await userEvent.click(within(presets).getByRole("button", { name: "Letzte 28 Tage" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(value).toHaveTextContent("2026-10-18/2026-11-14");
      await expect(input).toHaveValue("Letzte 28 Tage");
    });

    await step("The chosen preset carries the disc; one past min cannot be taken", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Kalender öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await expect(within(sheet).getByRole("button", { name: "Letzte 28 Tage" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(within(sheet).getByRole("button", { name: "Letzte 7 Tage" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      await expect(within(sheet).getByRole("button", { name: "Letzte 90 Tage" })).toBeDisabled();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    await step(
      "Days typed that are a preset are named; a preset's name typed is read",
      async () => {
        await userEvent.clear(input);
        await userEvent.type(input, "8.-14.11.{Enter}");
        await expect(input).toHaveValue("Letzte 7 Tage");
        await expect(value).toHaveTextContent("2026-11-08/2026-11-14");
        await userEvent.clear(input);
        await userEvent.type(input, "letzte 28 tage{Enter}");
        await expect(value).toHaveTextContent("2026-10-18/2026-11-14");
        await userEvent.clear(input);
        await userEvent.type(input, "10.-12.11.{Enter}");
        await expect(input).toHaveValue("10.11.2026 – 12.11.2026");
      },
    );
  },
};

/** A field with presets that writes down what it reports, in the order it reports it. */
function PickedPresets() {
  const [value, setValue] = useState<DateRange>({ from: "2026-11-02", to: "2026-11-06" });
  const [log, setLog] = useState<string[]>([]);
  return (
    <Field className="w-96 max-w-full">
      <FieldLabel>Zeitraum</FieldLabel>
      <DateRangeField
        value={value}
        onValueChange={(next) => {
          setValue(next);
          setLog((before) => [...before, `Wert ${iso(next)}`]);
        }}
        onPresetPick={(id) => setLog((before) => [...before, `Gewählt ${id}`])}
        today="2026-11-14"
        presets={lookBack}
      />
      <FieldDescription>
        Gemeldet: <span data-testid="log">{log.join(", ")}</span>
      </FieldDescription>
    </Field>
  );
}

/**
 * As a test of `onPresetPick`: a preset pressed is reported by its id before the value, a
 * press on the preset already shown is reported although the value stays, a preset's name
 * typed is a pick, and days that are a preset's, or the shown name left as it is, are not.
 */
export const KeyboardPresetPick: Story = {
  render: () => <PickedPresets />,
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Zeitraum");
    const log = canvas.getByTestId("log");
    const press = async (name: string) => {
      await userEvent.click(canvas.getByRole("button", { name: "Kalender öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await userEvent.click(within(sheet).getByRole("button", { name }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    };

    await step("A pressed preset is told by its id, before the value", async () => {
      await press("Letzte 28 Tage");
      await expect(log).toHaveTextContent(/^Gewählt last-28, Wert 2026-10-18\/2026-11-14$/);
    });

    await step("The preset already shown, pressed again, is told; the value is not", async () => {
      await press("Letzte 28 Tage");
      await expect(log).toHaveTextContent(
        /^Gewählt last-28, Wert 2026-10-18\/2026-11-14, Gewählt last-28$/,
      );
    });

    await step("A preset's name typed is a pick; the shown name left alone is not", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "letzte 7 tage{Enter}");
      await expect(input).toHaveValue("Letzte 7 Tage");
      await expect(log).toHaveTextContent(/Gewählt last-7, Wert 2026-11-08\/2026-11-14$/);
      await userEvent.click(input);
      await userEvent.keyboard("{Escape}");
      await userEvent.tab();
      await expect(log).toHaveTextContent(/Gewählt last-7, Wert 2026-11-08\/2026-11-14$/);
    });

    await step("Days typed that are a preset's are no pick", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "18.10.-14.11.{Enter}");
      await expect(input).toHaveValue("Letzte 28 Tage");
      await expect(log).toHaveTextContent(
        /Gewählt last-7, Wert 2026-11-08\/2026-11-14, Wert 2026-10-18\/2026-11-14$/,
      );
    });
  },
};

/**
 * As a test: a press into the text opens the sheet, presets and calendar, and leaves the focus
 * in the text, so the range can still be typed; a second press keeps it open, Enter reads the
 * text and closes it, a preset is taken and closes it, ArrowDown goes into the calendar and
 * Escape comes back to the text.
 */
export const KeyboardPressIntoField: Story = {
  render: () => <ReportedPresets />,
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Zeitraum");
    const value = canvas.getByTestId("value");

    await step("A press into the text opens the sheet and leaves the focus there", async () => {
      await userEvent.click(input);
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await waitFor(() =>
        expect(within(sheet).getByRole("group", { name: "Schnellauswahl" })).toBeVisible(),
      );
      await expect(input).toHaveFocus();
    });

    await step("Typing goes on; Enter reads the text and the sheet makes room", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "1.-12.11.");
      await expect(screen.getByRole("dialog", { name: "Zeitraum wählen" })).toHaveAttribute(
        "data-open",
      );
      await userEvent.keyboard("{Enter}");
      await expect(input).toHaveValue("01.11.2026 – 12.11.2026");
      await expect(value).toHaveTextContent("2026-11-01/2026-11-12");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(input).toHaveFocus();
    });

    await step("A second press keeps it open; a preset is taken and closes it", async () => {
      await userEvent.click(input);
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await userEvent.click(input);
      await expect(sheet).toHaveAttribute("data-open");
      await expect(input).toHaveFocus();
      await userEvent.click(within(sheet).getByRole("button", { name: "Letzte 7 Tage" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(input).toHaveValue("Letzte 7 Tage");
      await expect(value).toHaveTextContent("2026-11-08/2026-11-14");
      await waitFor(() => expect(input).toHaveFocus());
    });

    await step("ArrowDown goes into the calendar; Escape comes back to the text", async () => {
      await userEvent.keyboard("{ArrowDown}");
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await waitFor(() =>
        expect(document.activeElement?.getAttribute("data-slot")).toBe("calendar-day"),
      );
      await expect(sheet.contains(document.activeElement)).toBe(true);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await waitFor(() => expect(input).toHaveFocus());
    });
  },
};

/** What cannot be changed opens no sheet, as a test: read-only, and disabled by its field. */
export const Locked: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      <Field className="w-72">
        <FieldLabel>Leistungszeitraum</FieldLabel>
        <DateRangeField
          {...args}
          readOnly
          defaultValue={{ from: "2026-11-02", to: "2026-11-06" }}
        />
      </Field>
      <Field disabled className="w-72">
        <FieldLabel>Betriebsurlaub</FieldLabel>
        <DateRangeField {...args} defaultValue={{ from: "2026-12-21", to: "2027-01-04" }} />
      </Field>
      <Field className="w-72">
        <FieldLabel>Zeitfenster</FieldLabel>
        {/* The presets alone, and none (yet): nothing to open. */}
        <DateRangeField {...args} calendar={false} presets={[]} />
      </Field>
    </div>
  ),
  play: async ({ canvas }) => {
    for (const name of ["Leistungszeitraum", "Betriebsurlaub", "Zeitfenster"]) {
      const input = canvas.getByLabelText(name);
      // A browser sends no pointer events to a disabled input; the field must not count on that.
      input.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0 }));
      input.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowDown" }));
    }
    for (const button of canvas.getAllByRole("button", { name: "Kalender öffnen" })) {
      await expect(button).toBeDisabled();
    }
    await expect(canvas.getByRole("button", { name: "Liste öffnen" })).toBeDisabled();
    await expect(screen.queryByRole("dialog")).toBeNull();
  },
};

function Reported({ time = false }: { time?: boolean }) {
  const [value, setValue] = useState<DateRange>(
    time
      ? { from: "2026-11-16T08:00", to: "2026-11-18T16:30" }
      : { from: "2026-11-16", to: "2026-11-27" },
  );
  return (
    <Field className="w-96 max-w-full">
      <FieldLabel>Zeitraum</FieldLabel>
      <DateRangeField time={time} value={value} onValueChange={setValue} today="2026-11-14" />
      <FieldError />
      <FieldDescription>
        Wert: <span data-testid="value">{iso(value)}</span>
      </FieldDescription>
    </Field>
  );
}

/**
 * As a test: a typed range is read when the field is left, in its short forms too, and reported
 * as two ISO dates in order; in the calendar the first press sets one end and the second the
 * other.
 */
export const Keyboard: Story = {
  render: () => <Reported />,
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Zeitraum");
    const value = canvas.getByTestId("value");

    await step("The range is shown the German way", async () => {
      await expect(input).toHaveValue("16.11.2026 – 27.11.2026");
      await expect(value).toHaveTextContent("2026-11-16/2026-11-27");
    });

    await step("A short form is read: the start takes month and year from the end", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "1.-12.12.");
      await userEvent.tab();
      await expect(input).toHaveValue("01.12.2026 – 12.12.2026");
      await expect(value).toHaveTextContent("2026-12-01/2026-12-12");
    });

    await step("Ends typed the wrong way round are put in order", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "20.12.2026 bis 18.12.2026{Enter}");
      await expect(input).toHaveValue("18.12.2026 – 20.12.2026");
    });

    await step("One date alone is a range of that day", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "24.12.{Enter}");
      await expect(value).toHaveTextContent("2026-12-24/2026-12-24");
    });

    await step("What is not a range is flagged, explained and not reported", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "nächste Woche{Enter}");
      await expect(input).toHaveAttribute("aria-invalid", "true");
      await expect(value).toHaveTextContent("leer");
      await waitFor(() => expect(canvas.getByText(/Gib einen Zeitraum ein/)).toBeVisible());
    });

    await step("In the calendar two presses make the range, later day first or not", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Kalender öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await userEvent.click(within(sheet).getByRole("button", { name: /26\. November 2026/ }));
      // One end alone changes nothing yet.
      await expect(value).toHaveTextContent("leer");
      await userEvent.click(within(sheet).getByRole("button", { name: /17\. November 2026/ }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(input).toHaveValue("17.11.2026 – 26.11.2026");
      await expect(input).not.toHaveAttribute("aria-invalid");
      await expect(value).toHaveTextContent("2026-11-17/2026-11-26");
    });
  },
};

/**
 * As a test, with times: both ends are read with their times, one day takes "9–17 Uhr", and the
 * time fields under the calendar set the two times.
 */
export const KeyboardWithTimes: Story = {
  render: () => <Reported time />,
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Zeitraum");
    const value = canvas.getByTestId("value");

    await step("Both ends are shown and reported with their times", async () => {
      await expect(input).toHaveValue("16.11.2026, 08:00 – 18.11.2026, 16:30");
      await expect(value).toHaveTextContent("2026-11-16T08:00/2026-11-18T16:30");
    });

    await step("One day with two times", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "20.11. 9-17 Uhr");
      await userEvent.tab();
      await expect(input).toHaveValue("20.11.2026, 09:00 – 20.11.2026, 17:00");
      await expect(value).toHaveTextContent("2026-11-20T09:00/2026-11-20T17:00");
    });

    await step("Days without times get the working day", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "23.-25.11.{Enter}");
      await expect(value).toHaveTextContent("2026-11-23T09:00/2026-11-25T17:00");
    });

    await step(
      "The time fields under the calendar set the times; Enter closes the sheet",
      async () => {
        await userEvent.click(canvas.getByRole("button", { name: "Kalender öffnen" }));
        const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
        const from = within(sheet).getByLabelText("Von");
        await userEvent.clear(from);
        await userEvent.type(from, "730");
        await userEvent.tab();
        await expect(value).toHaveTextContent("2026-11-23T07:30/2026-11-25T17:00");
        const to = within(sheet).getByLabelText("bis");
        await userEvent.clear(to);
        await userEvent.type(to, "12{Enter}");
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        await expect(input).toHaveValue("23.11.2026, 07:30 – 25.11.2026, 12:00");
      },
    );
  },
};

/**
 * Under a `LocaleProvider` with `en` both ends are written and typed the American way, month
 * first. What it submits is the same ISO interval.
 */
export const English: Story = {
  render: (args) => (
    <LocaleProvider locale="en">
      <Field className="w-72">
        <FieldLabel>Service period</FieldLabel>
        <DateRangeField {...args} defaultValue={{ from: "2026-11-16", to: "2026-11-27" }} />
      </Field>
    </LocaleProvider>
  ),
};

/** Empty in English: the placeholder is an example the field reads. */
export const EnglishEmpty: Story = {
  render: (args) => (
    <LocaleProvider locale="en">
      <Field className="w-72">
        <FieldLabel>Service period</FieldLabel>
        <DateRangeField {...args} />
      </Field>
    </LocaleProvider>
  ),
};

/**
 * The sheet in English, with presets: `lastDays` names them in the field's language, and the
 * field says the name of the one the range is.
 */
export const EnglishOpen: Story = {
  parameters: { visual: { viewport: { width: 700, height: 470 }, clip: "viewport" } },
  render: (args) => (
    <LocaleProvider locale="en">
      <Opened>
        <Field className="w-72">
          <FieldLabel>Period</FieldLabel>
          <DateRangeField
            {...args}
            presets={lookBack}
            defaultValue={{ from: "2026-10-18", to: "2026-11-14" }}
          />
        </Field>
      </Opened>
    </LocaleProvider>
  ),
};

/** The sheet in English with times: "From", "to" and "Done" under the calendar. */
export const EnglishOpenWithTimes: Story = {
  parameters: { visual: { viewport: { width: 480, height: 570 }, clip: "viewport" } },
  render: (args) => (
    <LocaleProvider locale="en">
      <Opened>
        <Field className="w-96 max-w-full">
          <FieldLabel>Booking</FieldLabel>
          <DateRangeField
            today={args.today}
            time
            hourCycle={12}
            defaultValue={{ from: "2026-11-16T08:00", to: "2026-11-18T16:30" }}
          />
        </Field>
      </Opened>
    </LocaleProvider>
  ),
};

function ReportedEnglish() {
  const [value, setValue] = useState<DateRange>({ from: "2026-11-16", to: "2026-11-27" });
  return (
    <LocaleProvider locale="en">
      <Field className="w-96 max-w-full">
        <FieldLabel>Period</FieldLabel>
        <DateRangeField
          value={value}
          onValueChange={setValue}
          today="2026-11-14"
          presets={lookBack}
        />
        <FieldError />
        <FieldDescription>
          Value:{" "}
          <span data-testid="value">
            {value.from === "" ? "empty" : `${value.from}/${value.to}`}
          </span>
        </FieldDescription>
      </Field>
    </LocaleProvider>
  );
}

/**
 * As a test, in English: American ranges are read with a dash, a hyphen or "to" and reported as
 * two ISO dates in order; a German range is flagged, and the message names the American format;
 * a preset is named and read in English; the calendar speaks English.
 */
export const KeyboardEnglish: Story = {
  render: () => <ReportedEnglish />,
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Period");
    const value = canvas.getByTestId("value");

    await step("The range is shown the American way", async () => {
      await expect(input).toHaveValue("11/16/2026 – 11/27/2026");
      await expect(value).toHaveTextContent("2026-11-16/2026-11-27");
    });

    await step("A short form is read: the start takes its year from the end", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "12/1-12/12/26");
      await userEvent.tab();
      await expect(input).toHaveValue("12/01/2026 – 12/12/2026");
      await expect(value).toHaveTextContent("2026-12-01/2026-12-12");
    });

    await step("Ends typed the wrong way round, with 'to', are put in order", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "12/20/2026 to 12/18/2026{Enter}");
      await expect(input).toHaveValue("12/18/2026 – 12/20/2026");
      await expect(value).toHaveTextContent("2026-12-18/2026-12-20");
    });

    await step("One date alone is a range of that day, with hyphens too", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "12-24-2026{Enter}");
      await expect(value).toHaveTextContent("2026-12-24/2026-12-24");
    });

    await step("A German range is not guessed: flagged, explained, not reported", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "14.11. – 30.11.2026{Enter}");
      await expect(input).toHaveAttribute("aria-invalid", "true");
      await expect(value).toHaveTextContent("empty");
      await waitFor(() =>
        expect(
          canvas.getByText("Enter a date range, for example 11/14 – 11/30/2026."),
        ).toBeVisible(),
      );
    });

    await step("A preset's English name, typed, is that preset", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "last 7 days{Enter}");
      await expect(input).toHaveValue("Last 7 days");
      await expect(value).toHaveTextContent("2026-11-08/2026-11-14");
    });

    await step("In the calendar two presses make the range, and it speaks English", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Open calendar" }));
      const sheet = await screen.findByRole("dialog", { name: "Choose a date range" });
      // The sheet eases in: it is there at once and seen a moment later.
      await waitFor(() =>
        expect(within(sheet).getByRole("group", { name: "Presets" })).toBeVisible(),
      );
      await expect(within(sheet).getByRole("button", { name: "Last 28 days" })).toBeVisible();
      await userEvent.click(within(sheet).getByRole("button", { name: /November 26, 2026/ }));
      await userEvent.click(within(sheet).getByRole("button", { name: /November 17, 2026/ }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(input).toHaveValue("11/17/2026 – 11/26/2026");
      await expect(input).not.toHaveAttribute("aria-invalid");
      await expect(value).toHaveTextContent("2026-11-17/2026-11-26");
    });
  },
};

/**
 * As a test: `labels` puts the caller's words in place of the language's, and without a
 * `LocaleProvider` the example in them is the German one.
 */
export const KeyboardOwnWords: Story = {
  render: () => (
    <Field className="w-96 max-w-full">
      <FieldLabel>Zeitraum</FieldLabel>
      <DateRangeField
        today="2026-11-14"
        max="2026-12-31"
        labels={{
          invalid: (example) => `So wird es gelesen: ${example}.`,
          limits: { until: "Dieses Jahr endet am 31.12." },
          open: "Kalender zeigen",
        }}
      />
      <FieldError />
    </Field>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Zeitraum");

    await step("The messages and the button's name are the caller's", async () => {
      await expect(input).toHaveAttribute("placeholder", "z. B. 14.11. – 30.11.2026");
      await userEvent.type(input, "nächste Woche{Enter}");
      await waitFor(() =>
        expect(canvas.getByText("So wird es gelesen: 14.11. – 30.11.2026.")).toBeVisible(),
      );
      await userEvent.clear(input);
      await userEvent.type(input, "28.12. – 3.1.2027{Enter}");
      await waitFor(() => expect(canvas.getByText("Dieses Jahr endet am 31.12.")).toBeVisible());
      await expect(canvas.getByRole("button", { name: "Kalender zeigen" })).toBeVisible();
    });
  },
};

/** A month in the grid, by the name it is said with („Juli 2026“). */
const month = (name: string) => `[data-slot="calendar-month"][aria-label^="${name}"]`;

/**
 * With `granularity="month"`: whole months, for costs that are only kept per month. The value
 * is still a range of days, from the 1st of September to the 30th of November.
 */
export const Months: Story = {
  parameters: {
    visual: {
      viewport: { width: 420, height: 170 },
      motion: [{ name: "open", click: '[data-slot="input-group-button"]', frames: 8 }],
    },
  },
  render: (args) => <MonthsField {...args} />,
};

function MonthsField({ today }: Pick<DateRangeFieldProps, "today">) {
  return (
    <Field className="w-72">
      <FieldLabel>Abrechnungszeitraum</FieldLabel>
      <DateRangeField
        today={today}
        granularity="month"
        min="2025-06-15"
        max="2026-11-14"
        defaultValue={{ from: "2026-09-01", to: "2026-11-30" }}
      />
      <FieldDescription>Kosten werden je Kalendermonat abgerechnet.</FieldDescription>
    </Field>
  );
}

/**
 * The year of months, open: the range is the calendar's raised shape over them, this month
 * wears the ring, and the months past `max` cannot be chosen.
 */
export const MonthsOpen: Story = {
  parameters: {
    visual: {
      viewport: { width: 420, height: 300 },
      clip: "viewport",
      motion: [
        // The first press of a range: the shape glides from September–November to July,
        // re-formed frame by frame (stepped by hand, as the days' selection is).
        { name: "glide", click: month("Juli 2026"), clock: 720, frames: 9 },
        { name: "press", press: month("Aug. 2026"), frames: 6 },
      ],
    },
  },
  render: (args) => (
    <Opened>
      <MonthsField {...args} />
    </Opened>
  ),
};

const windows = [lastDays(7), lastDays(30), lastDays(90)];

/**
 * With `calendar={false}`: the presets alone, for a page that keeps a fixed set of windows and
 * no free range. The field says the chosen one's name.
 */
export const PresetsOnly: Story = {
  render: (args) => <WindowsField {...args} />,
};

function WindowsField(args: DateRangeFieldProps) {
  return (
    <Field className="w-72">
      <FieldLabel>Zeitfenster</FieldLabel>
      <DateRangeField
        {...args}
        calendar={false}
        presets={windows}
        defaultValue={{ from: "2026-10-16", to: "2026-11-14" }}
      />
    </Field>
  );
}

/** The list alone, as wide as the field, the disc by the window the range is. */
export const PresetsOnlyOpen: Story = {
  parameters: { visual: { viewport: { width: 420, height: 240 }, clip: "viewport" } },
  render: (args) => (
    <Opened>
      <WindowsField {...args} />
    </Opened>
  ),
};

function PreviewField({
  previewMonths,
  today,
}: Pick<DateRangeFieldProps, "previewMonths" | "today">) {
  return (
    <Field className="w-72">
      <FieldLabel>Zeitfenster</FieldLabel>
      <DateRangeField
        today={today}
        calendar="preview"
        previewMonths={previewMonths}
        presets={windows}
        max="2026-11-14"
        defaultValue={{ from: "2026-10-16", to: "2026-11-14" }}
      />
      <FieldDescription>Die Auswertung kennt nur diese drei Fenster.</FieldDescription>
    </Field>
  );
}

/**
 * With `calendar="preview"`: the presets alone, and beside them a calendar that only shows the
 * days of the window one looks at (under the pointer or with the keyboard focus), else of the
 * chosen one. No day can be pressed. It stands on the month the window starts in: the last 30
 * days begin in October.
 */
export const PresetsPreviewOpen: Story = {
  // No motion to declare: a window that starts in another month is a new grid, drawn at once,
  // as when a month key turns the month.
  parameters: { visual: { viewport: { width: 560, height: 470 }, clip: "viewport" } },
  render: (args) => (
    <Opened>
      <PreviewField today={args.today} />
    </Opened>
  ),
};

/** `previewMonths={2}`: the window is seen whole, from the month it starts in to today's. */
export const PresetsPreviewTwoMonths: Story = {
  parameters: { visual: { viewport: { width: 840, height: 470 }, clip: "viewport" } },
  render: (args) => (
    <Opened>
      <PreviewField today={args.today} previewMonths={2} />
    </Opened>
  ),
};

/** On a phone the list stands above the calendar. */
export const PresetsPreviewPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 640 }, clip: "viewport" } },
  render: (args) => (
    <Opened>
      <PreviewField today={args.today} />
    </Opened>
  ),
};

function ReportedMonths({
  singleMonth = false,
  presets,
}: {
  singleMonth?: boolean;
  presets?: DateRangeFieldProps["presets"];
}) {
  const [value, setValue] = useState<DateRange>({ from: "2026-09-01", to: "2026-11-30" });
  return (
    <Field className="w-96 max-w-full">
      <FieldLabel>Monate</FieldLabel>
      <DateRangeField
        granularity="month"
        singleMonth={singleMonth}
        presets={presets}
        value={value}
        onValueChange={setValue}
        today="2026-11-14"
        min="2025-06-15"
        max="2026-11-14"
      />
      <FieldError />
      <FieldDescription>
        Wert: <span data-testid="value">{iso(value)}</span>
      </FieldDescription>
    </Field>
  );
}

const focusedName = () => document.activeElement?.getAttribute("aria-label");

/**
 * As a test: months are written and typed as months and reported as whole days; in the grid the
 * arrows move across the months and into the next year, Enter picks a month and a second Enter
 * the range, the months past the limits are passed over, and Escape after one press keeps that
 * month.
 */
export const KeyboardMonths: Story = {
  render: () => <ReportedMonths />,
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Monate");
    const value = canvas.getByTestId("value");

    await step("The months are shown; typed months are read as whole days", async () => {
      await expect(input).toHaveValue("Sept. – Nov. 2026");
      await userEvent.clear(input);
      await userEvent.type(input, "Okt. – Dez. 2025{Enter}");
      await expect(input).toHaveValue("Okt. – Dez. 2025");
      await expect(value).toHaveTextContent("2025-10-01/2025-12-31");
    });

    await step("A month past the limits and what is no month are flagged", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "Dez. 2026{Enter}");
      await expect(input).toHaveAttribute("aria-invalid", "true");
      await waitFor(() =>
        expect(
          canvas.getByText("Wähle einen Monat zwischen Juni 2025 und Nov. 2026."),
        ).toBeVisible(),
      );
      await userEvent.clear(input);
      await userEvent.type(input, "nächste Woche{Enter}");
      await waitFor(() =>
        expect(
          canvas.getByText(
            "Gib einen Monat oder einen Zeitraum ein, zum Beispiel Sept. – Nov. 2026.",
          ),
        ).toBeVisible(),
      );
      await userEvent.clear(input);
      await userEvent.type(input, "9.2026 bis 11.2026{Enter}");
      await expect(value).toHaveTextContent("2026-09-01/2026-11-30");
    });

    await step("The keys start on the first chosen month and go round the grid", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Kalender öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await waitFor(() => expect(within(sheet).getByRole("grid", { name: "2026" })).toBeVisible());
      await waitFor(() => expect(focusedName()).toBe("Sept. 2026, ausgewählt"));
      await userEvent.keyboard("{ArrowRight}");
      await expect(focusedName()).toBe("Okt. 2026, ausgewählt");
      // Below October is February of the next year, past `max`: the keys stay.
      await userEvent.keyboard("{ArrowDown}");
      await expect(focusedName()).toBe("Okt. 2026, ausgewählt");
      await userEvent.keyboard("{ArrowUp}{End}");
      await expect(focusedName()).toBe("Aug. 2026");
      await userEvent.keyboard("{Home}");
      await expect(focusedName()).toBe("Mai 2026");
    });

    await step("Enter picks a month; Page Up goes a year back; Enter makes the range", async () => {
      await userEvent.keyboard("{ArrowRight}{Enter}");
      await expect(value).toHaveTextContent("2026-06-01/2026-06-30");
      await expect(input).toHaveValue("Juni 2026");
      await expect(screen.getByRole("dialog", { name: "Zeitraum wählen" })).toHaveAttribute(
        "data-open",
      );
      await userEvent.keyboard("{PageUp}");
      await expect(focusedName()).toBe("Juni 2025, ausgewählt");
      await expect(screen.getByRole("grid", { name: "2025" })).toBeVisible();
      // Before June 2025 everything lies before `min`.
      await userEvent.keyboard("{ArrowLeft}");
      await expect(focusedName()).toBe("Juni 2025, ausgewählt");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(input).toHaveValue("Juni 2025 – Juni 2026");
      await expect(value).toHaveTextContent("2025-06-01/2026-06-30");
    });

    await step("The year keys turn the year; two presses make a range", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Kalender öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      // It opens on the year the range starts in, and there is no year before it to go to.
      await waitFor(() => expect(within(sheet).getByRole("grid", { name: "2025" })).toBeVisible());
      await expect(
        within(sheet).getByRole("button", { name: "Zum vorherigen Jahr" }),
      ).toHaveAttribute("aria-disabled", "true");
      await userEvent.click(within(sheet).getByRole("button", { name: "Zum nächsten Jahr" }));
      await waitFor(() => expect(within(sheet).getByRole("grid", { name: "2026" })).toBeVisible());
      await expect(
        within(sheet).getByRole("button", { name: "Zum nächsten Jahr" }),
      ).toHaveAttribute("aria-disabled", "true");
      await userEvent.click(within(sheet).getByRole("button", { name: /^März 2026/ }));
      await userEvent.click(within(sheet).getByRole("button", { name: /^Jan\. 2026/ }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(value).toHaveTextContent("2026-01-01/2026-03-31");
    });

    await step("One press and Escape keep that month", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Kalender öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await expect(within(sheet).getByRole("button", { name: /^Dez\. 2026/ })).toBeDisabled();
      await userEvent.click(within(sheet).getByRole("button", { name: /^Juli 2026/ }));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(input).toHaveValue("Juli 2026");
      await expect(value).toHaveTextContent("2026-07-01/2026-07-31");
    });
  },
};

/** As a test, with `singleMonth`: one press takes one month and closes; a range is flagged. */
export const KeyboardOneMonth: Story = {
  render: () => <ReportedMonths singleMonth />,
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Monate");
    const value = canvas.getByTestId("value");

    await step("A range of months given is kept when the field is passed through", async () => {
      await userEvent.click(input);
      await userEvent.tab();
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(input).toHaveValue("Sept. – Nov. 2026");
      await expect(input).not.toHaveAttribute("aria-invalid");
      await expect(value).toHaveTextContent("2026-09-01/2026-11-30");
    });

    await step("One press is the answer", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Kalender öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await expect(within(sheet).getByRole("grid", { name: "2026" })).not.toHaveAttribute(
        "aria-multiselectable",
      );
      await userEvent.click(within(sheet).getByRole("button", { name: /^Apr\. 2026/ }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(input).toHaveValue("Apr. 2026");
      await expect(value).toHaveTextContent("2026-04-01/2026-04-30");
    });

    await step("A range typed is not one month", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "Sept. – Nov. 2026{Enter}");
      await expect(input).toHaveAttribute("aria-invalid", "true");
      await waitFor(() =>
        expect(canvas.getByText("Gib einen Monat ein, zum Beispiel Nov. 2026.")).toBeVisible(),
      );
      await userEvent.clear(input);
      await userEvent.type(input, "august{Enter}");
      await expect(input).toHaveValue("Aug. 2026");
      await expect(value).toHaveTextContent("2026-08-01/2026-08-31");
    });
  },
};

function ReportedWindows({
  calendar = false,
  first = { from: "", to: "" },
}: {
  calendar?: false | "preview";
  first?: DateRange;
}) {
  const [value, setValue] = useState<DateRange>(first);
  return (
    <Field className="w-72">
      <FieldLabel>Zeitfenster</FieldLabel>
      <DateRangeField
        calendar={calendar}
        presets={windows}
        value={value}
        onValueChange={setValue}
        today="2026-11-14"
      />
      <FieldError />
      <FieldDescription>
        Wert: <span data-testid="value">{iso(value)}</span>
      </FieldDescription>
    </Field>
  );
}

/**
 * As a test, with `calendar={false}`: the key opens the list alone, a preset is taken with one
 * press and named, the focus goes to the chosen one, and only a preset's name is read.
 */
export const KeyboardPresetsOnly: Story = {
  render: () => <ReportedWindows />,
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Zeitfenster");
    const value = canvas.getByTestId("value");

    await step("The list stands alone; a preset is taken and named", async () => {
      await expect(input).toHaveAttribute("placeholder", "z. B. Letzte 7 Tage");
      await userEvent.click(canvas.getByRole("button", { name: "Liste öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await expect(within(sheet).queryByRole("grid")).toBeNull();
      await userEvent.click(within(sheet).getByRole("button", { name: "Letzte 30 Tage" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(input).toHaveValue("Letzte 30 Tage");
      await expect(value).toHaveTextContent("2026-10-16/2026-11-14");
    });

    await step("Opened again, the focus is on the chosen preset", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Liste öffnen" }));
      await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await waitFor(() => expect(document.activeElement).toHaveTextContent("Letzte 30 Tage"));
      await expect(document.activeElement).toHaveAttribute("aria-pressed", "true");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    await step("A preset's name is read; dates are not", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "letzte 90 tage{Enter}");
      await expect(value).toHaveTextContent("2026-08-17/2026-11-14");
      await userEvent.clear(input);
      await userEvent.type(input, "1.-12.11.{Enter}");
      await expect(input).toHaveAttribute("aria-invalid", "true");
      await expect(value).toHaveTextContent("leer");
      await waitFor(() =>
        expect(canvas.getByText("Wähle einen der Zeiträume aus der Liste.")).toBeVisible(),
      );
    });
  },
};

/**
 * As a test, with `calendar="preview"`: the focus stays in the list, the calendar shows the
 * window that is looked at (with the keyboard focus, or under the pointer, which counts first)
 * and goes back to the chosen one, its month keys turn the months, and only a press on a preset
 * takes anything.
 */
export const KeyboardPresetsPreview: Story = {
  render: () => (
    <ReportedWindows calendar="preview" first={{ from: "2026-10-16", to: "2026-11-14" }} />
  ),
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Zeitfenster");
    const value = canvas.getByTestId("value");
    const open = async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Liste öffnen" }));
      return within(await screen.findByRole("dialog", { name: "Zeitraum wählen" }));
    };
    /** The month the calendar stands on, as its grid is named. */
    const month = () =>
      within(screen.getByRole("dialog", { name: "Zeitraum wählen" }))
        .getByRole("grid")
        .getAttribute("aria-label");
    const untouched = async () => {
      await expect(value).toHaveTextContent("2026-10-16/2026-11-14");
      await expect(input).toHaveValue("Letzte 30 Tage");
    };

    await step("The focus is on the chosen window, the calendar on where it starts", async () => {
      const sheet = await open();
      await waitFor(() => expect(document.activeElement).toHaveTextContent("Letzte 30 Tage"));
      await expect(month()).toBe("Oktober 2026, Vorschau");
      await expect(sheet.getByRole("grid").querySelectorAll("button, [tabindex]")).toHaveLength(0);
      // The sheet fades in: it is seen once it has arrived.
      await waitFor(() =>
        expect(
          sheet.getByRole("gridcell", { name: "Freitag, 16. Oktober 2026, im Zeitraum" }),
        ).toBeVisible(),
      );
      await expect(
        sheet.getByRole("gridcell", { name: "Donnerstag, 15. Oktober 2026" }),
      ).toBeVisible();
    });

    await step("Tab stays in the list, and the calendar shows the window it lands on", async () => {
      const sheet = within(screen.getByRole("dialog", { name: "Zeitraum wählen" }));
      await userEvent.tab();
      await expect(sheet.getByRole("button", { name: "Letzte 90 Tage" })).toHaveFocus();
      await waitFor(() => expect(month()).toBe("August 2026, Vorschau"));
      await userEvent.tab({ shift: true });
      await userEvent.tab({ shift: true });
      await expect(sheet.getByRole("button", { name: "Letzte 7 Tage" })).toHaveFocus();
      await waitFor(() => expect(month()).toBe("November 2026, Vorschau"));
      await untouched();
    });

    await step("The pointer counts before the focus, and gives way to it again", async () => {
      const sheet = within(screen.getByRole("dialog", { name: "Zeitraum wählen" }));
      const quarter = sheet.getByRole("button", { name: "Letzte 90 Tage" });
      await userEvent.hover(quarter);
      await waitFor(() => expect(month()).toBe("August 2026, Vorschau"));
      await userEvent.unhover(quarter);
      await waitFor(() => expect(month()).toBe("November 2026, Vorschau"));
      await untouched();
    });

    await step("The month keys turn the months and take nothing", async () => {
      const sheet = within(screen.getByRole("dialog", { name: "Zeitraum wählen" }));
      // With the focus off the list, the calendar is back on the chosen window.
      sheet.getByRole("button", { name: "Zum vorherigen Monat" }).focus();
      await waitFor(() => expect(month()).toBe("Oktober 2026, Vorschau"));
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(month()).toBe("September 2026, Vorschau"));
      await expect(sheet.queryAllByRole("gridcell", { name: /im Zeitraum$/ })).toHaveLength(0);
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(month()).toBe("August 2026, Vorschau"));
      await expect(screen.getByRole("dialog", { name: "Zeitraum wählen" })).toBeVisible();
      await untouched();
    });

    await step("A press on a day takes nothing; a press on a window takes it", async () => {
      const sheet = within(screen.getByRole("dialog", { name: "Zeitraum wählen" }));
      await userEvent.click(sheet.getByRole("gridcell", { name: "Montag, 17. August 2026" }));
      await untouched();
      await userEvent.click(sheet.getByRole("button", { name: "Letzte 7 Tage" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(value).toHaveTextContent("2026-11-08/2026-11-14");
      await expect(input).toHaveValue("Letzte 7 Tage");
    });

    await step("Opened again, it starts on the window that was taken", async () => {
      const sheet = await open();
      await waitFor(() => expect(document.activeElement).toHaveTextContent("Letzte 7 Tage"));
      await expect(month()).toBe("November 2026, Vorschau");
      await expect(sheet.queryAllByRole("gridcell", { name: /im Zeitraum$/ })).toHaveLength(7);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });
  },
};

/**
 * As a test, with months and presets: a preset is taken as the whole months its days touch,
 * named in the field, and found again when the sheet opens.
 */
export const KeyboardMonthPresets: Story = {
  render: () => <ReportedMonths presets={[lastDays(28)]} />,
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Monate");
    const value = canvas.getByTestId("value");

    await step("A preset is whole months", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Kalender öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      // 18 October to 14 November: October and November.
      await userEvent.click(within(sheet).getByRole("button", { name: "Letzte 28 Tage" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(value).toHaveTextContent("2026-10-01/2026-11-30");
      await expect(input).toHaveValue("Letzte 28 Tage");
    });

    await step("It is found again, and its name typed is the same months", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Kalender öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await expect(within(sheet).getByRole("button", { name: "Letzte 28 Tage" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await userEvent.clear(input);
      await userEvent.type(input, "Sept. 2026{Enter}");
      await userEvent.clear(input);
      await userEvent.type(input, "letzte 28 tage{Enter}");
      await expect(value).toHaveTextContent("2026-10-01/2026-11-30");
    });
  },
};

/** The arrows of a field with `steps`, for the `states` capture under the pointer. */
const stepParts = {
  previous: '[data-slot="date-range-field-previous"]',
  next: '[data-slot="date-range-field-next"]',
};

/**
 * With `steps`: arrows joined to the field move the range by its own length, a week to the week
 * before or after. The three are one raised fitting: the field has no socket of its own, and a
 * seam divides it from each arrow.
 */
export const Steps: Story = {
  parameters: {
    visual: {
      viewport: { width: 420, height: 150 },
      target: stepParts.next,
      motion: [
        // A press on an arrow: the key goes down in the fitting; the field's text changes.
        { name: "press", press: stepParts.previous, frames: 6 },
        // A press into the text: the edge and the halo ease in around the fitting while the
        // sheet opens (cut off by the viewport), and the calendar symbol keeps its place.
        { name: "focus", click: '[data-slot="date-range-field-input"]', frames: 6 },
      ],
    },
  },
  render: (args) => (
    <Field className="w-80 max-w-full">
      <FieldLabel>Umsatz im Zeitraum</FieldLabel>
      <DateRangeField
        {...args}
        steps
        presets={lookBack}
        max="2026-11-14"
        defaultValue={{ from: "2026-11-02", to: "2026-11-08" }}
      />
    </Field>
  ),
};

/** The days of this month so far, which a field of months takes as the whole month. */
const thisMonth = {
  label: "Dieser Monat",
  range: (today: string) => ({ from: `${today.slice(0, 8)}01`, to: today }),
};

/** Costs per month: one month at a time, and the arrows go a month back or on. */
export const StepsMonths: Story = {
  parameters: { visual: { viewport: { width: 420, height: 170 }, target: stepParts.previous } },
  render: (args) => (
    <Field className="w-80 max-w-full">
      <FieldLabel>Kosten im Monat</FieldLabel>
      <DateRangeField
        today={args.today}
        steps
        granularity="month"
        singleMonth
        presets={[thisMonth]}
        min="2025-01-01"
        max="2026-11-14"
        defaultValue={{ from: "2026-10-01", to: "2026-10-31" }}
      />
      <FieldDescription>Kosten werden je Kalendermonat abgerechnet.</FieldDescription>
    </Field>
  ),
};

/**
 * The presets alone, with steps: „Letzte 30 Tage“ steps to the 30 days before, which the field
 * then writes as dates.
 */
export const StepsPresetsOnly: Story = {
  parameters: { visual: { viewport: { width: 420, height: 150 }, target: stepParts.previous } },
  render: (args) => (
    <Field className="w-80 max-w-full">
      <FieldLabel>Zeitfenster</FieldLabel>
      <DateRangeField
        {...args}
        steps
        calendar={false}
        presets={windows}
        defaultValue={{ from: "2026-10-16", to: "2026-11-14" }}
      />
    </Field>
  ),
};

/** At `max`: the range runs up to today, so the arrow after it cannot be pressed. */
export const StepsAtBound: Story = {
  parameters: { visual: { viewport: { width: 420, height: 150 }, target: stepParts.previous } },
  render: (args) => (
    <Field className="w-80 max-w-full">
      <FieldLabel>Umsatz im Zeitraum</FieldLabel>
      <DateRangeField
        {...args}
        steps
        presets={lookBack}
        max="2026-11-14"
        defaultValue={{ from: "2026-11-08", to: "2026-11-14" }}
      />
    </Field>
  ),
};

/** Puts the focus into the field's text as soon as the story stands, for a picture of it. */
function Focused({ children }: { children: ReactNode }) {
  return (
    <div
      ref={(node) => {
        // Only while nothing has the focus: it is not taken back from what was pressed since.
        if (document.activeElement !== document.body) return;
        node
          ?.querySelector<HTMLInputElement>('[data-slot="date-range-field-input"]')
          ?.focus({ preventScroll: true });
      }}
    >
      {children}
    </div>
  );
}

function WeekOfSales(args: DateRangeFieldProps) {
  return (
    <Field className="w-80 max-w-full">
      <FieldLabel>Umsatz im Zeitraum</FieldLabel>
      <DateRangeField
        {...args}
        steps
        presets={lookBack}
        max="2026-11-14"
        defaultValue={{ from: "2026-11-02", to: "2026-11-08" }}
      />
    </Field>
  );
}

/**
 * The text has the focus: the accent's edge and the field's halo stand around the whole
 * fitting and follow its corners, the arrows included. Nothing changes size.
 */
export const StepsFocused: Story = {
  parameters: { visual: { viewport: { width: 420, height: 150 }, target: stepParts.next } },
  render: (args) => (
    <Focused>
      <WeekOfSales {...args} />
    </Focused>
  ),
};

/** The sheet, open under a stepped field: the calendar key keeps its place in the field. */
export const StepsOpen: Story = {
  parameters: { visual: { viewport: { width: 520, height: 530 }, clip: "viewport" } },
  render: (args) => (
    <Opened>
      <WeekOfSales {...args} />
    </Opened>
  ),
};

/** Disabled by its field: one flat part, the arrows out of the Tab order. */
export const StepsDisabled: Story = {
  parameters: { visual: { viewport: { width: 420, height: 150 } } },
  render: (args) => (
    <Field disabled className="w-80 max-w-full">
      <FieldLabel>Umsatz im Zeitraum</FieldLabel>
      <DateRangeField
        {...args}
        steps
        presets={lookBack}
        max="2026-11-14"
        defaultValue={{ from: "2026-11-02", to: "2026-11-08" }}
      />
    </Field>
  ),
};

/** Where a part stands, to the hundredth of a pixel. */
const placeOf = (node: Element) => {
  const box = node.getBoundingClientRect();
  return [box.left, box.top, box.width, box.height].map((side) => Math.round(side * 100) / 100);
};

/**
 * As a test (#303): the calendar symbol, the text and the arrows stand where they stood, with
 * the focus in the text, with the sheet open from the text and with it open from the calendar
 * key. Open from the key, Base UI puts two hidden focus guards beside the key; they must not
 * count as parts of the field. And the focus is drawn on the fitting's layer, not on the field.
 */
export const StepsKeepTheirPlace: Story = {
  render: (args) => <WeekOfSales {...args} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const input = canvas.getByRole("textbox", { name: "Umsatz im Zeitraum" });
    const key = canvas.getByRole("button", { name: "Kalender öffnen" });
    const fitting = canvas.getByRole("group", { name: "Zeitraum" });
    const symbol = key.querySelector("svg");
    if (!symbol) throw new Error("the calendar key has no symbol");
    const places = () => ({
      fitting: placeOf(fitting),
      previous: placeOf(canvas.getByRole("button", { name: "Vorheriger Zeitraum" })),
      text: placeOf(input),
      key: placeOf(key),
      symbol: placeOf(symbol),
      next: placeOf(canvas.getByRole("button", { name: "Nächster Zeitraum" })),
    });
    const ring = () => getComputedStyle(fitting, "::after").boxShadow;
    const atRest = places();
    const unlit = ring();
    let lit = unlit;

    await step("The field has no socket of its own", async () => {
      const field = canvasElement.querySelector('[data-slot="date-range-field"]');
      if (!field) throw new Error("no field");
      await expect(getComputedStyle(field).boxShadow).toBe("none");
      await expect(getComputedStyle(field).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    });

    await step("With the focus in the text nothing moves, and the fitting wears it", async () => {
      await userEvent.tab();
      await userEvent.tab();
      await expect(input).toHaveFocus();
      await waitFor(() => expect(ring()).not.toBe(unlit));
      // Once the halo has eased in.
      await new Promise((resolve) => setTimeout(resolve, 300));
      lit = ring();
      await expect(places()).toEqual(atRest);
    });

    await step("Open from the text, nothing moves", async () => {
      await userEvent.click(input);
      await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await waitFor(() => expect(places()).toEqual(atRest));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    await step("Open from the calendar key, beside its focus guards, nothing moves", async () => {
      await userEvent.click(key);
      await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await expect(key).toHaveAttribute("aria-expanded", "true");
      await expect(
        key.parentElement?.querySelectorAll(":scope > [data-base-ui-focus-guard]").length,
      ).toBeGreaterThan(0);
      // The key seats back from its press first.
      await waitFor(() => expect(places()).toEqual(atRest));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    await step("Text that cannot be read turns the fitting's edge, not the field's", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "irgendwann{Enter}");
      await expect(input).toHaveAttribute("aria-invalid", "true");
      // Once the edge has turned: neither the ring at rest nor the accent's.
      await new Promise((resolve) => setTimeout(resolve, 300));
      await expect(ring()).not.toBe(unlit);
      await expect(ring()).not.toBe(lit);
      await expect(places()).toEqual(atRest);
    });
  },
};

function ReportedSteps() {
  const [value, setValue] = useState<DateRange>({ from: "2026-11-01", to: "2026-11-07" });
  return (
    <Field className="w-96 max-w-full">
      <FieldLabel>Zeitraum</FieldLabel>
      <DateRangeField
        steps
        name="zeitraum"
        value={value}
        onValueChange={setValue}
        today="2026-11-14"
        max="2026-11-14"
        presets={lookBack}
      />
      <FieldDescription>
        Wert: <span data-testid="value">{iso(value)}</span>
      </FieldDescription>
    </Field>
  );
}

/**
 * As a test: Tab goes from the arrow before the field to the field and on to the arrow after
 * it, each arrow moves the range by its length through the field's own change, and the arrow
 * at `max` cannot be pressed but stays in the Tab order with its name.
 */
export const KeyboardSteps: Story = {
  render: () => <ReportedSteps />,
  play: async ({ canvas, userEvent, step }) => {
    // The group of the arrows is named „Zeitraum“ as well.
    const input = canvas.getByRole("textbox", { name: "Zeitraum" });
    const value = canvas.getByTestId("value");
    const previous = canvas.getByRole("button", { name: "Vorheriger Zeitraum" });
    const next = canvas.getByRole("button", { name: "Nächster Zeitraum" });
    // The hidden input a form reads the range from.
    const submitted = () => input.parentElement?.querySelector('input[name="zeitraum"]');

    await step("Tab goes previous, field, next", async () => {
      await expect(canvas.getByRole("group", { name: "Zeitraum" })).toContainElement(input);
      await userEvent.tab();
      await expect(previous).toHaveFocus();
      await userEvent.tab();
      await expect(input).toHaveFocus();
      // The field's own key stands inside it, before the arrow after it.
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Kalender öffnen" })).toHaveFocus();
      await userEvent.tab();
      await expect(next).toHaveFocus();
    });

    await step("An arrow moves the range by its length", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(value).toHaveTextContent("2026-11-08/2026-11-14");
      // That is „Letzte 7 Tage“, and the field names it.
      await expect(input).toHaveValue("Letzte 7 Tage");
      await expect(submitted()).toHaveValue("2026-11-08/2026-11-14");
    });

    await step("At max the arrow after it cannot be pressed, and keeps the focus", async () => {
      await expect(next).toHaveAttribute("aria-disabled", "true");
      await expect(next).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await expect(value).toHaveTextContent("2026-11-08/2026-11-14");
    });

    await step(
      "The arrow before it steps a preset to the span before, written as dates",
      async () => {
        await userEvent.click(previous);
        await expect(value).toHaveTextContent("2026-11-01/2026-11-07");
        await expect(input).toHaveValue("01.11.2026 – 07.11.2026");
        await expect(next).not.toHaveAttribute("data-disabled");
      },
    );
  },
};

/** A page that moves to another range by itself, as a link does: in a transition. */
function NavigatedPresets() {
  const [value, setValue] = useState<DateRange>({ from: "2026-11-02", to: "2026-11-06" });
  const [picks, setPicks] = useState<string[]>([]);
  return (
    <Field className="w-96 max-w-full">
      <FieldLabel>Zeitraum</FieldLabel>
      <DateRangeField
        value={value}
        onValueChange={setValue}
        onPresetPick={(id) => setPicks((before) => [...before, id])}
        today="2026-11-14"
        presets={lookBack}
      />
      <FieldDescription>
        Wert: <span data-testid="value">{iso(value)}</span>, gewählt:{" "}
        <span data-testid="picks">{picks.join(", ")}</span>
      </FieldDescription>
      <Button
        onClick={() => startTransition(() => setValue({ from: "2026-10-01", to: "2026-10-09" }))}
      >
        Anfang Oktober
      </Button>
    </Field>
  );
}

/**
 * As a test: a range that comes from outside is written also after a preset was picked and the
 * field left, and leaving the field once more picks nothing.
 */
export const KeyboardFollowsThePage: Story = {
  render: () => <NavigatedPresets />,
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Zeitraum");

    await step("A preset is picked, and the field is left", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Kalender öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Zeitraum wählen" });
      await userEvent.click(within(sheet).getByRole("button", { name: "Letzte 28 Tage" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      input.focus();
      await userEvent.tab();
      await expect(input).toHaveValue("Letzte 28 Tage");
    });

    await step("The page moves on, and the field says so", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Anfang Oktober" }));
      await expect(canvas.getByTestId("value")).toHaveTextContent("2026-10-01/2026-10-09");
      await expect(input).toHaveValue("01.10.2026 – 09.10.2026");
    });

    await step("Leaving the field once more picks nothing", async () => {
      input.focus();
      await userEvent.tab();
      await expect(canvas.getByTestId("picks")).toHaveTextContent(/^last-28$/);
      await expect(canvas.getByTestId("value")).toHaveTextContent("2026-10-01/2026-10-09");
    });
  },
};

const sinceStart = {
  id: "start",
  label: "Seit dem Start",
  range: () => ({ from: "2026-10-18", to: "2026-11-14" }),
};
const everything = {
  id: "all",
  label: "Alles",
  range: () => ({ from: "2024-01-01", to: "2026-11-14" }),
};
/** „Seit dem Start“ covers the days of the last 28 here: the project is that old. */
const projectPresets = [lastDays(7), lastDays(28), sinceStart, everything];
const lastMonthDays: DateRange = { from: "2026-10-18", to: "2026-11-14" };
/** What a page makes of „Alles“ for a project that has figures since the third. */
const narrowed: DateRange = { from: "2026-11-03", to: "2026-11-14" };

/**
 * The page names the preset itself (`preset="all"`): here it shows „Alles“ from the first day
 * with figures on, so the days are not the preset's own, and the field still says its name.
 */
export const PresetById: Story = {
  render: (args) => (
    <Field className="w-72">
      <FieldLabel>Zeitraum</FieldLabel>
      <DateRangeField {...args} presets={projectPresets} value={narrowed} preset="all" />
    </Field>
  ),
};

/** Open, the disc is by the preset the page names, and the calendar shows the days it holds. */
export const PresetByIdOpen: Story = {
  parameters: PresetsOpen.parameters,
  render: (args, context) => <Opened>{PresetById.render?.(args, context)}</Opened>,
};

/** On a phone, with two presets of the same days: the disc is by the chosen one alone. */
export const PresetByIdPhone: Story = {
  parameters: PresetsOpenPhone.parameters,
  render: (args) => (
    <Opened>
      <Field className="w-72">
        <FieldLabel>Zeitraum</FieldLabel>
        <DateRangeField {...args} presets={projectPresets} value={lastMonthDays} preset="start" />
      </Field>
    </Opened>
  ),
};

/**
 * With `calendar="preview"` the calendar shows the chosen preset with the days the field holds,
 * here from the third on, and every other one with its own.
 */
export const PresetByIdPreview: Story = {
  parameters: PresetsOpen.parameters,
  render: (args) => (
    <Opened>
      <Field className="w-72">
        <FieldLabel>Zeitraum</FieldLabel>
        <DateRangeField
          {...args}
          calendar="preview"
          presets={projectPresets}
          value={narrowed}
          preset="all"
        />
      </Field>
    </Opened>
  ),
};

type NamedPeriodProps = Pick<
  DateRangeFieldProps,
  "calendar" | "granularity" | "singleMonth" | "steps" | "max"
> & {
  first: DateRange;
  named: string | null;
  /** The page takes the days it is told, and never the preset. */
  deaf?: boolean;
};

/** A page that holds a range and its preset, and writes down what the field tells it. */
function NamedPeriod({ first, named, deaf = false, ...props }: NamedPeriodProps) {
  const [value, setValue] = useState(first);
  const [preset, setPreset] = useState(named);
  const [log, setLog] = useState<string[]>([]);
  const write = (line: string) => setLog((before) => [...before, line]);
  return (
    <form className="flex flex-col items-start gap-4" onSubmit={(event) => event.preventDefault()}>
      <Field className="w-96 max-w-full">
        <FieldLabel>Zeitraum</FieldLabel>
        <DateRangeField
          {...(props as DateRangeFieldProps)}
          name="zeitraum"
          labels={{ steps: "Blättern" }}
          today="2026-11-14"
          presets={projectPresets}
          value={value}
          onValueChange={(next) => {
            setValue(next);
            write(iso(next));
          }}
          preset={preset}
          onPresetChange={(id) => {
            if (!deaf) setPreset(id);
            write(id ?? "eigene");
          }}
        />
        <FieldError />
        <FieldDescription>
          Gemeldet: <span data-testid="log">{log.join(", ")}</span>
        </FieldDescription>
      </Field>
      {/* As a link does: the page moves on in a transition. */}
      <Button onClick={() => startTransition(() => setPreset("start"))}>Seit dem Start</Button>
    </form>
  );
}

type Play = NonNullable<Story["play"]>;
type PlayContext = Pick<Parameters<Play>[0], "canvas" | "canvasElement" | "userEvent">;

/** What the tests of a named preset look at and press. */
function namedParts({ canvas, canvasElement, userEvent }: PlayContext) {
  const input = canvas.getByRole("textbox", { name: "Zeitraum" });
  const gone = () => waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  const open = async () => {
    await userEvent.click(canvas.getByRole("button", { name: /öffnen$/ }));
    return within(await screen.findByRole("dialog", { name: "Zeitraum wählen" }));
  };
  return {
    input,
    gone,
    open,
    log: canvas.queryByTestId("log"),
    submitted: () => canvasElement.querySelector('input[name="zeitraum"]'),
    /** The presets that carry the disc, as assistive tech hears them. */
    pressed: async () => {
      const sheet = await open();
      const on = sheet.getAllByRole("button", { pressed: true }).map((row) => row.textContent);
      await userEvent.keyboard("{Escape}");
      await gone();
      return on;
    },
    pick: async (name: string) => {
      await userEvent.click((await open()).getByRole("button", { name }));
      await gone();
    },
    type: async (text: string) => {
      await userEvent.clear(input);
      await userEvent.type(input, `${text}{Enter}`);
      await gone();
    },
    /** Into the field and out again, nothing typed. */
    pass: async () => {
      input.focus();
      await userEvent.tab();
    },
  };
}

/**
 * As a test, with a preset the page narrowed: the field names and marks it, passing through it
 * changes nothing, and a step, days typed (also a preset's) and an emptied field leave it. A
 * preset pressed or typed by its name is told by its id, before its days.
 */
export const KeyboardPresetById: Story = {
  render: () => <NamedPeriod first={narrowed} named="all" steps max="2026-11-14" />,
  play: async ({ step, ...context }) => {
    const { canvas, userEvent } = context;
    const { input, log, submitted, open, gone, pressed, pick, type, pass } = namedParts(context);

    await step("It is named and marked with the days it holds", async () => {
      await expect(input).toHaveValue("Alles");
      await expect(submitted()).toHaveValue("2026-11-03/2026-11-14");
      const sheet = await open();
      // From the third to the fourteenth, not from the preset's own first day on.
      await expect(sheet.getAllByRole("gridcell", { selected: true })).toHaveLength(12);
      await userEvent.keyboard("{Escape}");
      await gone();
      await expect(await pressed()).toEqual(["Alles"]);
    });

    await step("Leaving the field and Enter in it tell nothing", async () => {
      await pass();
      await userEvent.type(input, "{Enter}");
      await expect(input).toHaveValue("Alles");
      await expect(log).toHaveTextContent(/^$/);
    });

    await step("A step leaves the preset", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Vorheriger Zeitraum" }));
      await expect(input).toHaveValue("22.10.2026 – 02.11.2026");
      await expect(log).toHaveTextContent(/^eigene, 2026-10-22\/2026-11-02$/);
    });

    await step("Its name typed is a pick, told before its days", async () => {
      await type("alles");
      await expect(input).toHaveValue("Alles");
      await expect(log).toHaveTextContent(/, all, 2024-01-01\/2026-11-14$/);
    });

    await step("A pressed preset is told by its id", async () => {
      await pick("Letzte 28 Tage");
      await expect(input).toHaveValue("Letzte 28 Tage");
      await expect(log).toHaveTextContent(/, last-28, 2026-10-18\/2026-11-14$/);
    });

    await step("The same days typed are days of one's own, and stay so", async () => {
      await type("18.10.-14.11.");
      await expect(input).toHaveValue("18.10.2026 – 14.11.2026");
      await expect(log).toHaveTextContent(/, last-28, 2026-10-18\/2026-11-14, eigene$/);
      await pass();
      await expect(input).toHaveValue("18.10.2026 – 14.11.2026");
      const sheet = await open();
      await expect(sheet.queryAllByRole("button", { pressed: true })).toHaveLength(0);
      await userEvent.keyboard("{Escape}");
      await gone();
    });

    await step("An emptied field has no preset", async () => {
      await pick("Seit dem Start");
      await type(" ");
      await expect(input).toHaveValue("");
      await expect(submitted()).toHaveValue("");
      await expect(log).toHaveTextContent(/, start, eigene, leer$/);
    });

    await step("Text that is no range stays to be corrected", async () => {
      await pick("Alles");
      await type("neulich");
      await expect(input).toHaveValue("neulich");
      await expect(input).toHaveAttribute("aria-invalid", "true");
      await expect(log).toHaveTextContent(/, all, 2024-01-01\/2026-11-14, eigene, leer$/);
      await pick("Alles");
      await expect(input).toHaveValue("Alles");
      await expect(input).not.toHaveAttribute("aria-invalid");
    });
  },
};

/**
 * As a test, with two presets of the same days: only the name changes, by a pick or from the
 * page, the days are not told again, and leaving the field takes neither back.
 */
export const KeyboardPresetTwins: Story = {
  render: () => <NamedPeriod first={lastMonthDays} named="last-28" />,
  play: async ({ step, ...context }) => {
    const { canvas, userEvent } = context;
    const { input, log, submitted, open, gone, pressed, pick, pass } = namedParts(context);

    await step("The page names the other one, and the field follows", async () => {
      await expect(input).toHaveValue("Letzte 28 Tage");
      await pass();
      await userEvent.click(canvas.getByRole("button", { name: "Seit dem Start" }));
      await expect(input).toHaveValue("Seit dem Start");
      await pass();
      await expect(input).toHaveValue("Seit dem Start");
      await expect(log).toHaveTextContent(/^$/);
      await expect(await pressed()).toEqual(["Seit dem Start"]);
    });

    await step("Picked with the keys, the first is told, and its days are not", async () => {
      const sheet = await open();
      sheet.getByRole("button", { name: "Letzte 28 Tage" }).focus();
      await userEvent.keyboard("{Enter}");
      await gone();
      await expect(input).toHaveValue("Letzte 28 Tage");
      await expect(submitted()).toHaveValue("2026-10-18/2026-11-14");
      await expect(log).toHaveTextContent(/^last-28$/);
      await expect(await pressed()).toEqual(["Letzte 28 Tage"]);
    });

    await step("Text typed and taken back is no pick once the name has changed", async () => {
      await userEvent.type(input, "x{Backspace}");
      canvas.getByRole<HTMLButtonElement>("button", { name: "Seit dem Start" }).click();
      await waitFor(() => expect(input).toHaveValue("Seit dem Start"));
      await userEvent.tab();
      await expect(input).toHaveValue("Seit dem Start");
      await expect(log).toHaveTextContent(/^last-28$/);
      await pick("Letzte 28 Tage");
      await expect(log).toHaveTextContent(/^last-28, last-28$/);
    });

    await step("Text begun is not lost when the name changes under it", async () => {
      await userEvent.clear(input);
      await userEvent.type(input, "1.11");
      // Pressed by a script: a pointer would leave the field and end the typing.
      canvas.getByRole<HTMLButtonElement>("button", { name: "Seit dem Start" }).click();
      await userEvent.type(input, ".-5.11.{Enter}");
      await expect(input).toHaveValue("01.11.2026 – 05.11.2026");
      await expect(log).toHaveTextContent(/^last-28, last-28, eigene, 2026-11-01\/2026-11-05$/);
    });
  },
};

/**
 * As a test: a page that never takes what it is told of the preset keeps the one it names, and
 * is told again the next time.
 */
export const KeyboardPresetKept: Story = {
  render: () => <NamedPeriod first={lastMonthDays} named="all" deaf />,
  play: async ({ step, ...context }) => {
    const { input, log, pick, type, pressed } = namedParts(context);

    await step("Another preset is told each time, and the name stays", async () => {
      await pick("Letzte 28 Tage");
      await pick("Letzte 28 Tage");
      await expect(input).toHaveValue("Alles");
      await expect(log).toHaveTextContent(/^last-28, last-28$/);
      await expect(await pressed()).toEqual(["Alles"]);
    });

    await step("Days typed are taken, and the name stays", async () => {
      await type("1.-5.11.");
      await expect(input).toHaveValue("Alles");
      await expect(log).toHaveTextContent(/, eigene, 2026-11-01\/2026-11-05$/);
    });

    await step("Emptied, the field names nothing", async () => {
      await type(" ");
      await expect(input).toHaveValue("");
      await expect(log).toHaveTextContent(/, eigene, leer$/);
    });
  },
};

/** As a test, with whole months, one per press: the same, and a month pressed is one's own. */
export const KeyboardPresetByIdMonths: Story = {
  render: () => <NamedPeriod first={narrowed} named="all" granularity="month" singleMonth />,
  play: async ({ step, ...context }) => {
    const { userEvent } = context;
    const { input, log, submitted, open, gone, pick, pass } = namedParts(context);

    await step("The preset is named, and passing through keeps it", async () => {
      await expect(input).toHaveValue("Alles");
      await expect(submitted()).toHaveValue("2026-11-01/2026-11-30");
      await pass();
      await expect(input).toHaveValue("Alles");
      await expect(log).toHaveTextContent(/^$/);
    });

    await step("A month pressed is a month, and a preset the months it touches", async () => {
      const sheet = await open();
      await userEvent.click(sheet.getByRole("button", { name: /^Sept\. 2026/ }));
      await gone();
      await expect(input).toHaveValue("Sept. 2026");
      await pick("Seit dem Start");
      await expect(input).toHaveValue("Seit dem Start");
      await expect(log).toHaveTextContent(
        /^eigene, 2026-09-01\/2026-09-30, start, 2026-10-01\/2026-11-30$/,
      );
      await pass();
      await expect(input).toHaveValue("Seit dem Start");
    });
  },
};

/**
 * As a test, with `calendar="preview"`: the sheet opens on the chosen preset, the calendar shows
 * it with the days the field holds and another one with its own, and a press takes that.
 */
export const KeyboardPresetByIdPreview: Story = {
  render: () => <NamedPeriod first={narrowed} named="all" calendar="preview" />,
  play: async ({ step, ...context }) => {
    const { userEvent } = context;
    const { input, log, open, gone, pass } = namedParts(context);
    const inRange = () => screen.queryAllByRole("gridcell", { name: /im Zeitraum$/ });

    await step("The chosen preset is shown as the page narrowed it", async () => {
      await pass();
      await expect(log).toHaveTextContent(/^$/);
      const sheet = await open();
      await waitFor(() => expect(sheet.getByRole("button", { name: "Alles" })).toHaveFocus());
      await expect(sheet.getByRole("grid")).toHaveAccessibleName("November 2026, Vorschau");
      await expect(inRange()).toHaveLength(12);
    });

    await step("Another one with its own days, and Enter takes it", async () => {
      await userEvent.tab({ shift: true });
      await waitFor(() =>
        expect(screen.getByRole("grid")).toHaveAccessibleName("Oktober 2026, Vorschau"),
      );
      // From 18 October on, with the days of November that fill the last rows of the month.
      await expect(inRange()).toHaveLength(22);
      await userEvent.keyboard("{Enter}");
      await gone();
      await expect(input).toHaveValue("Seit dem Start");
      await expect(log).toHaveTextContent(/^start, 2026-10-18\/2026-11-14$/);
    });
  },
};

/**
 * As a test, with `calendar={false}`: the presets alone, one of them named by the page with days
 * past the field's limits. It cannot be taken again, so the sheet's focus is on the first that can.
 */
export const KeyboardPresetByIdAlone: Story = {
  render: () => (
    <LocaleProvider locale="en">
      <Field className="w-72">
        <FieldLabel>Period</FieldLabel>
        <DateRangeField
          calendar={false}
          today="2026-11-14"
          min="2026-10-18"
          presets={projectPresets}
          value={narrowed}
          preset="all"
        />
      </Field>
    </LocaleProvider>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByLabelText("Period");

    await step("Leaving the field keeps the name and finds nothing wrong", async () => {
      input.focus();
      await userEvent.tab();
      await expect(input).toHaveValue("Alles");
      await expect(input).not.toHaveAttribute("aria-invalid");
    });

    await step("The sheet's focus is on a preset that can be taken", async () => {
      input.focus();
      await userEvent.keyboard("{ArrowDown}");
      const sheet = within(await screen.findByRole("dialog"));
      await expect(sheet.getByRole("button", { name: "Alles", pressed: true })).toBeDisabled();
      await waitFor(() => expect(sheet.getByRole("button", { name: "Last 7 days" })).toHaveFocus());
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    await step("So it is with ArrowDown into a sheet that stands open", async () => {
      await userEvent.click(input);
      const sheet = within(await screen.findByRole("dialog"));
      await expect(input).toHaveFocus();
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() => expect(sheet.getByRole("button", { name: "Last 7 days" })).toHaveFocus());
    });
  },
};

/** A page that hears of the preset and does not name it. */
function UnnamedPeriod() {
  const [log, setLog] = useState<string[]>([]);
  return (
    <Field className="w-96 max-w-full">
      <FieldLabel>Zeitraum</FieldLabel>
      <DateRangeField
        today="2026-11-14"
        presets={projectPresets}
        defaultValue={lastMonthDays}
        onPresetChange={(id) => setLog((before) => [...before, id ?? "eigene"])}
      />
      <FieldError />
      <FieldDescription>
        Gemeldet: <span data-testid="log">{log.join(", ")}</span>
      </FieldDescription>
    </Field>
  );
}

/**
 * As a test: text that cannot be read leaves the preset once, not again on every pass through
 * the field, and is told anew once someone types on.
 */
export const KeyboardPresetUnreadable: Story = {
  render: () => <UnnamedPeriod />,
  play: async ({ step, ...context }) => {
    const { userEvent } = context;
    const { input, log, type, pass } = namedParts(context);

    await step("Passed through, it is told once", async () => {
      await type("neulich");
      await pass();
      await pass();
      await expect(input).toHaveValue("neulich");
      await expect(input).toHaveAttribute("aria-invalid", "true");
      await expect(log).toHaveTextContent(/^eigene$/);
    });

    await step("Typed on, it is told again, and a name typed is a pick", async () => {
      await userEvent.type(input, "er{Enter}");
      await expect(log).toHaveTextContent(/^eigene, eigene$/);
      await type("alles");
      await expect(input).toHaveValue("Alles");
      await expect(log).toHaveTextContent(/^eigene, eigene, all$/);
    });
  },
};

/** A page that takes what it is told only once „Laden“ is pressed, as one that loads first. */
function SlowPeriod() {
  const [shown, setShown] = useState<{ value: DateRange; preset: string | null }>({
    value: lastMonthDays,
    preset: "last-28",
  });
  const [next, setNext] = useState(shown);
  return (
    <Field className="w-96 max-w-full">
      <FieldLabel>Zeitraum</FieldLabel>
      <DateRangeField
        today="2026-11-14"
        // Written anew on every render, as a page does.
        presets={[...projectPresets]}
        value={shown.value}
        onValueChange={(value) => setNext((before) => ({ ...before, value }))}
        preset={shown.preset}
        onPresetChange={(preset) => setNext((before) => ({ ...before, preset }))}
      />
      <Button onClick={() => setShown(next)}>Laden</Button>
    </Field>
  );
}

/**
 * As a test: while the page has not yet taken a choice, going back to the preset it still shows
 * is told as well, name and days, and passing through the field takes nothing back.
 */
export const KeyboardPresetUnderWay: Story = {
  render: () => <SlowPeriod />,
  play: async ({ step, ...context }) => {
    const { canvas, userEvent } = context;
    const { input, pick, pass } = namedParts(context);
    const load = () => userEvent.click(canvas.getByRole("button", { name: "Laden" }));

    await step("Back to the one still shown", async () => {
      await pick("Letzte 7 Tage");
      await pick("Letzte 28 Tage");
      await load();
      await expect(input).toHaveValue("Letzte 28 Tage");
    });

    await step("Another one, and the field passed through before it is there", async () => {
      await pick("Letzte 7 Tage");
      await pass();
      await expect(input).toHaveValue("Letzte 28 Tage");
      await load();
      await expect(input).toHaveValue("Letzte 7 Tage");
    });
  },
};
