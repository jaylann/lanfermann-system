import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, fn, waitFor } from "storybook/test";

import type { TrackRecordActive } from "./reading";
import { awaited, donations, drives, luck, outliers, resultsIn, summed } from "./story-data";
import { TrackRecord } from "./track-record";

// How a `TrackRecord` behaves, as tests: nothing here is meant to be looked at.

const meta = {
  title: "Components/TrackRecord behaviour",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const blood = {
  data: drives,
  chance: luck,
  unit: donations,
  label: "Aktionen nach Art",
  drawIn: false,
} as const;

const plotOf = (root: HTMLElement) =>
  root.querySelector<HTMLElement>('[data-slot="track-record-plot"]')!;
const litIn = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>("[data-try][data-current]")].map(
    ({ dataset }) => dataset.try,
  );
const markOf = (root: HTMLElement, key: string) =>
  root.querySelector<HTMLElement>(`[data-try="${key}"]`)!;
/** The readout that shows; one that fades out is there a moment longer. */
const readoutIn = (root: HTMLElement) =>
  root.querySelector<HTMLElement>('[data-shown] [data-slot="chart-readout"]');
const at = (element: HTMLElement, pointerType: "mouse" | "touch" = "mouse", aside = 0) => {
  const box = element.getBoundingClientRect();
  return {
    pointerType,
    clientX: box.left + box.width / 2 + aside,
    clientY: box.top + box.height / 2,
    bubbles: true,
  };
};
/** The pointer goes somewhere else on the page, which React takes for a leave. */
const leave = (root: HTMLElement, pointerType: "mouse" | "touch" = "mouse") =>
  fireEvent.pointerOut(plotOf(root), { relatedTarget: document.body, pointerType, bubbles: true });

const named = (value: number) => ({ name: "Lindach", date: "2026-09-24", value });

/** A readout as wide as it gets, on marks at either end. */
const longNames = [
  {
    name: "Termin",
    tries: [48, 30, 20, -9, -24].map((value) => ({
      name: "Berufsschule für Holzbau und Technik am Weiher",
      date: "2026-09-24",
      value,
    })),
  },
];

/** One stop: the arrows walk the tries and lead to the next kind, and each is said. */
export const Keyboard: Story = {
  render: () => <TrackRecord className="w-[48rem]" {...blood} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const plot = canvas.getByRole("group", {
      name: "Aktionen nach Art. Mit den Pfeiltasten durch die Versuche gehen.",
    });
    const said = canvasElement.querySelector("[aria-live]")!;
    await userEvent.tab();
    await expect(plot).toHaveFocus();
    await expect(readoutIn(canvasElement)).toBeNull();

    // The lowest try of the kind that surely works, then along its row.
    await userEvent.keyboard("{ArrowDown}");
    await expect(said).toHaveTextContent(
      "Termin in der Berufsschule: Berufsschule Holzbau, 26. Juni 2026, +6 Spenden, kann Zufall sein",
    );
    await expect(readoutIn(canvasElement)).toHaveTextContent(/\+6 Spenden\s*kann Zufall sein/);
    await userEvent.keyboard("{End}");
    await expect(said).toHaveTextContent(/\+74 Spenden, gewirkt$/);
    await userEvent.keyboard("{ArrowRight}");
    await expect(said).toHaveTextContent(/\+74 Spenden, gewirkt$/);
    await expect(litIn(canvasElement)).toHaveLength(1);

    // Down leads to the nearest one of the next kind, and to a kind behind the break as well.
    await userEvent.keyboard("{ArrowDown}");
    await expect(said).toHaveTextContent(/^Brief an frühere Spender: .*\+48 Spenden, gewirkt$/);
    await userEvent.keyboard("{Control>}{End}{/Control}");
    await expect(said).toHaveTextContent(/^Termin bis Mitternacht: .*\+23 Spenden, noch offen$/);
    await userEvent.keyboard("{Control>}{Home}{/Control}");
    await expect(said).toHaveTextContent(/^Termin in der Berufsschule: .*\+6 Spenden/);

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(readoutIn(canvasElement)).toBeNull());
    await expect(litIn(canvasElement)).toEqual([]);
    await expect(plot).toHaveFocus();
    // It goes on from the start, and leaving the figure lets go.
    await userEvent.keyboard("{ArrowRight}");
    await expect(litIn(canvasElement)).toHaveLength(1);
    await userEvent.tab();
    await expect(litIn(canvasElement)).toEqual([]);
  },
};

const chosen = fn<(kind: string, value: number | null) => void>();
const read = fn<(value: number | null) => void>();

/** The pointer reads the nearest try of its row, a click and Enter choose it. */
export const PointerAndClick: Story = {
  render: () => (
    <TrackRecord
      className="w-[48rem]"
      {...blood}
      onTryClick={({ kind, tried }) => chosen(kind.name, tried.value)}
      onActiveChange={(active) => read(active?.tried.value ?? null)}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    chosen.mockClear();
    read.mockClear();
    const plot = plotOf(canvasElement);
    // The radio's one hit, behind the break.
    const lucky = markOf(canvasElement, "Aufruf im Radio/2");
    await fireEvent.pointerMove(lucky, at(lucky, "mouse", 9));
    await expect(litIn(canvasElement)).toEqual(["Aufruf im Radio/2"]);
    await expect(read).toHaveBeenLastCalledWith(262);
    await fireEvent.click(lucky, at(lucky, "mouse", 9));
    await expect(chosen).toHaveBeenLastCalledWith("Aufruf im Radio", 262);

    // Far from every mark nothing is read, and a click there chooses nothing.
    const name = canvasElement.querySelector<HTMLElement>("[data-row]")!.firstElementChild!;
    await fireEvent.pointerMove(name, at(name as HTMLElement));
    await expect(litIn(canvasElement)).toEqual([]);
    await expect(read).toHaveBeenLastCalledWith(null);
    await fireEvent.click(name, at(name as HTMLElement));
    await expect(chosen).toHaveBeenCalledTimes(1);

    plot.focus();
    await expect(canvas.getByRole("group", { name: /mit der Eingabetaste/ })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(chosen).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{ArrowRight}{End}{Enter}");
    await expect(chosen).toHaveBeenLastCalledWith("Termin in der Berufsschule", 74);
  },
};

/** What a finger reads stays read until it touches something else. */
export const Touch: Story = {
  render: () => (
    <div>
      <TrackRecord className="w-[20rem]" {...blood} />
      <p>Daneben</p>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const mark = markOf(canvasElement, "Spendenmobil vor dem Betrieb/5");
    await fireEvent.pointerDown(mark, at(mark, "touch", 6));
    await fireEvent.pointerUp(mark, at(mark, "touch", 6));
    await leave(canvasElement, "touch");
    await expect(litIn(canvasElement)).toEqual(["Spendenmobil vor dem Betrieb/5"]);

    // On a phone the readout hangs under its row, so the row's own name stays in sight.
    const readout = readoutIn(canvasElement)!;
    const row = mark.closest<HTMLElement>("[data-row]")!;
    await expect(readout).toHaveTextContent("+56 Spenden");
    await expect(readout.getBoundingClientRect().top).toBeGreaterThan(
      mark.getBoundingClientRect().bottom,
    );
    await expect(row.firstElementChild!.getBoundingClientRect().bottom).toBeLessThan(
      readout.getBoundingClientRect().top,
    );

    const beside = canvas.getByText("Daneben");
    await fireEvent.pointerDown(beside, at(beside, "touch"));
    await expect(litIn(canvasElement)).toEqual([]);

    // The same for a finger that came down beside the marks and slid onto one.
    await fireEvent.pointerDown(plotOf(canvasElement), { ...at(mark, "touch"), clientY: 0 });
    await fireEvent.pointerMove(mark, at(mark, "touch"));
    await expect(litIn(canvasElement)).toEqual(["Spendenmobil vor dem Betrieb/5"]);
    await fireEvent.pointerDown(beside, at(beside, "touch"));
    await expect(litIn(canvasElement)).toEqual([]);
  },
};

/** Where a try can be opened, a finger reads it with its first tap and opens it with the second. */
export const TouchThenOpen: Story = {
  render: () => (
    <div>
      <TrackRecord
        className="w-[20rem]"
        {...blood}
        onTryClick={({ kind, tried }) => chosen(kind.name, tried.value)}
      />
      <p>Daneben</p>
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    chosen.mockClear();
    const tap = async (key: string) => {
      const mark = markOf(canvasElement, key);
      await fireEvent.pointerDown(mark, at(mark, "touch"));
      await fireEvent.pointerUp(mark, at(mark, "touch"));
      await leave(canvasElement, "touch");
      await fireEvent.click(mark, at(mark, "touch"));
    };
    await step("The first tap says what it was", async () => {
      await tap("Kinogutschein/2");
      await expect(readoutIn(canvasElement)).toHaveTextContent("−29 Spenden");
      await expect(chosen).not.toHaveBeenCalled();
    });
    await step("One on another try reads that one", async () => {
      await tap("Kinogutschein/1");
      await expect(readoutIn(canvasElement)).toHaveTextContent("+6 Spenden");
      await expect(chosen).not.toHaveBeenCalled();
    });
    await step("The second one opens it", async () => {
      await tap("Kinogutschein/1");
      await expect(chosen).toHaveBeenCalledTimes(1);
      await expect(chosen).toHaveBeenLastCalledWith("Kinogutschein", 6);
    });
    await step("After a tap beside the figure it begins again", async () => {
      const beside = canvas.getByText("Daneben");
      await fireEvent.pointerDown(beside, at(beside, "touch"));
      await tap("Kinogutschein/1");
      await expect(chosen).toHaveBeenCalledTimes(1);
    });
    await step("A mouse on the same machine opens with one click", async () => {
      const mark = markOf(canvasElement, "Kinogutschein/2");
      await fireEvent.pointerMove(mark, at(mark));
      await fireEvent.pointerDown(mark, at(mark));
      await fireEvent.click(mark, at(mark));
      await expect(chosen).toHaveBeenCalledTimes(2);
      await expect(chosen).toHaveBeenLastCalledWith("Kinogutschein", -29);
    });
  },
};

/** Every readout stays within the figure, at its widest and its narrowest. */
export const ReadoutStaysInside: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-24 pt-16">
      <TrackRecord className="w-[48rem]" {...blood} data={outliers} label="Weit" />
      <TrackRecord className="w-[20rem]" {...blood} data={outliers} label="Schmal" />
      <TrackRecord className="w-[15rem]" {...blood} data={outliers} label="Am schmalsten" />
      {["15rem", "18rem", "20rem", "24.4rem", "43rem", "48.5rem", "75rem"].map((width) => (
        <TrackRecord key={width} style={{ width }} {...blood} data={longNames} label={width} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const figure of canvas.getAllByRole("figure")) {
      for (const mark of figure.querySelectorAll<HTMLElement>("[data-try]")) {
        await fireEvent.pointerMove(mark, at(mark));
        // It glides there and eases to its new size.
        await waitFor(() => {
          const { left, right } = readoutIn(figure)!.getBoundingClientRect();
          const box = figure.getBoundingClientRect();
          return expect([left - box.left >= -1, box.right - right >= -1]).toEqual([true, true]);
        });
      }
      await leave(figure);
    }
  },
};

/** A figure with a long unit is not cut off either: it wraps. */
export const LongUnit: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-24 pt-16">
      {["15rem", "48rem"].map((width) => (
        <TrackRecord
          key={width}
          style={{ width }}
          {...blood}
          unit={{ one: "Anmeldung zum Newsletter", other: "Anmeldungen zum Newsletter" }}
          label={width}
        />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const figure of canvas.getAllByRole("figure")) {
      const mark = figure.querySelector<HTMLElement>("[data-try]")!;
      await fireEvent.pointerMove(mark, at(mark));
      const sheet = readoutIn(figure)!;
      await expect(sheet).toHaveTextContent("Anmeldungen zum Newsletter");
      await waitFor(() => expect(sheet.scrollWidth).toBeLessThanOrEqual(sheet.clientWidth));
    }
  },
};

/** Under its count a sum keeps to its column, however long the word for what is counted. */
export const SumKeepsToItsColumn: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-24 pt-16">
      {["Anmeldungen zum Newsletter", "Erstspendetermine"].flatMap((other) =>
        ["20rem", "42rem", "48rem"].map((width) => (
          <TrackRecord
            key={`${other} ${width}`}
            style={{ width }}
            {...blood}
            data={summed}
            unit={{ one: other, other }}
            label={`${other}, ${width}`}
          />
        )),
      )}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const figure of canvas.getAllByRole("figure"))
      for (const sum of figure.querySelectorAll<HTMLElement>('[data-slot="track-record-sum"]')) {
        const [own, column] = [sum, sum.parentElement!].map((one) => one.getBoundingClientRect());
        await expect(sum.scrollWidth).toBeLessThanOrEqual(sum.clientWidth);
        await expect(own!.right).toBeLessThanOrEqual(column!.right + 0.5);
        await expect(own!.left).toBeGreaterThanOrEqual(column!.left - 0.5);
      }
  },
};

/** What is read in one figure is ringed in another, and nothing is read out twice. */
export const PointedAtElsewhere: Story = {
  render: function Render() {
    const [active, setActive] = useState<TrackRecordActive | null>(null);
    const keyed = drives.map((kind) => ({
      ...kind,
      tries: kind.tries.map((tried, index) => ({ ...tried, key: `${kind.name} ${index}` })),
    }));
    return (
      <div className="flex w-[48rem] flex-col gap-8">
        <TrackRecord {...blood} data={keyed} label="Eins" onActiveChange={setActive} />
        <TrackRecord {...blood} data={keyed} label="Zwei" active={active?.key} />
      </div>
    );
  },
  play: async ({ canvas }) => {
    const [one, two] = ["Eins", "Zwei"].map((name) => canvas.getByRole("figure", { name }));
    const mark = markOf(one!, "Kinogutschein 2");
    await fireEvent.pointerMove(mark, at(mark));
    await expect(litIn(two!)).toEqual(["Kinogutschein 2"]);
    await expect(readoutIn(one!)).toHaveTextContent("−29 Spenden");
    await expect(readoutIn(two!)).toBeNull();
    await leave(one!);
    await expect(litIn(two!)).toEqual([]);
  },
};

/** Two figures that share what is read: one of them is read at a time, whichever way it came to that. */
export const Linked: Story = {
  render: function Render() {
    const [active, setActive] = useState<TrackRecordActive | null>(null);
    const shared = { ...blood, active: active?.key, onActiveChange: setActive };
    return (
      <div className="flex w-[48rem] flex-col gap-8">
        <TrackRecord {...shared} label="Eins" />
        <TrackRecord {...shared} label="Zwei" />
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const [one, two] = ["Eins", "Zwei"].map((name) => canvas.getByRole("figure", { name }));
    const isRead = async (figure: HTMLElement, key: string) => {
      await expect(litIn(one!)).toEqual([key]);
      await expect(litIn(two!)).toEqual([key]);
      await expect(readoutIn(figure)).not.toBeNull();
      await expect(readoutIn(figure === one ? two! : one!)).toBeNull();
    };
    const tap = async (figure: HTMLElement, key: string) => {
      const mark = markOf(figure, key);
      await fireEvent.pointerDown(mark, at(mark, "touch"));
      await isRead(figure, key);
    };
    await tap(one!, "Kinogutschein/2");
    await tap(two!, "Aufruf im Radio/4");
    await tap(one!, "Kinogutschein/1");
    await fireEvent.pointerDown(document.body, { pointerType: "touch" });
    await expect(litIn(two!)).toEqual([]);

    // By the keys in one, then by the mouse in the other, where a click takes the focus along.
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    await isRead(one!, "Termin in der Berufsschule/9");
    const mark = markOf(two!, "Kinogutschein/2");
    await fireEvent.pointerMove(mark, at(mark));
    await isRead(two!, "Kinogutschein/2");
    plotOf(two!).focus();
    await isRead(two!, "Kinogutschein/2");
  },
};

/** Two far outliers on one side: reading one leaves the other in sight. */
const farOff = [{ name: "Aufruf im Radio", tries: [5, -3, 8, 240, 262, -20].map(named) }];
/** So many alike that they stand in columns, beside their value. */
const crowded = [{ name: "Aushang", tries: Array.from({ length: 12 }, () => named(20)) }];

/** What stands at its edges stays within the figure and apart: figures of the scale, readouts, outliers. */
export const Edges: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-24 pt-16">
      {["15rem", "20rem", "24.4rem", "48rem"].map((width) => (
        <div key={width} className="contents">
          <TrackRecord
            style={{ width }}
            data={[{ name: "Rabatt", tries: [205000, -96000, 48000].map(named) }]}
            chance={[-30000, 30000]}
            format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
            label={`Geld, ${width}`}
          />
          <TrackRecord style={{ width }} {...blood} data={farOff} label={`Weit weg, ${width}`} />
          <TrackRecord style={{ width }} {...blood} data={crowded} label={`Gleich, ${width}`} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const figure of canvas.getAllByRole("figure")) {
      const { left, right } = figure.getBoundingClientRect();
      const inside = (element: Element) => {
        const box = element.getBoundingClientRect();
        return box.width === 0 || (box.left >= left - 0.5 && box.right <= right + 0.5);
      };
      for (const word of figure.querySelectorAll('[data-slot="track-record-plot"] .bottom-0'))
        if (word.textContent) await expect(inside(word)).toBe(true);

      const marks = [...figure.querySelectorAll<HTMLElement>("[data-try]")];
      const far = [markOf(figure, "Aufruf im Radio/3"), markOf(figure, "Aufruf im Radio/4")];
      for (const mark of far[0] ? far : marks.slice(-3)) {
        await fireEvent.pointerMove(mark, at(mark));
        await waitFor(() => expect(inside(readoutIn(figure)!)).toBe(true));
        const other = far.find((one) => one && one !== mark)?.getBoundingClientRect();
        const box = readoutIn(figure)!.getBoundingClientRect();
        if (other) await expect(box.bottom <= other.top || box.top >= other.bottom).toBe(true);
      }
      await leave(figure);
    }
  },
};

/** An amount that fades out is gone as soon as amounts are hidden. */
export const MaskedWhileRead: Story = {
  render: function Render() {
    const [masked, setMasked] = useState(false);
    return (
      <div className="w-[48rem]">
        <button type="button" onClick={() => setMasked(true)}>
          Ausblenden
        </button>
        <TrackRecord {...blood} masked={masked} />
      </div>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    for (const key of ["Aufruf im Radio/4", "Aufruf im Radio/0"]) {
      const mark = markOf(canvasElement, key);
      await fireEvent.pointerMove(mark, at(mark));
    }
    const sheet = () => plotOf(canvasElement).textContent;
    await expect(sheet()).toContain("+15 Spenden");
    await fireEvent.click(canvas.getByRole("button", { name: "Ausblenden" }));
    await expect(sheet()).not.toMatch(/[+−]\d/);
  },
};

/** A try that is gone is read no longer, and a new one joins the others. */
export const DataChanges: Story = {
  render: function Render() {
    const [all, setAll] = useState(true);
    return (
      <div className="w-[48rem]">
        <button type="button" onClick={() => setAll((old) => !old)}>
          Nur geurteilte
        </button>
        <TrackRecord
          {...blood}
          data={all ? drives : drives.filter(({ tries }) => tries.length > 1)}
          onActiveChange={(active) => read(active?.tried.value ?? null)}
        />
      </div>
    );
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const mark = markOf(canvasElement, "Fußball auf der Leinwand/0");
    await fireEvent.pointerMove(mark, at(mark));
    await expect(readoutIn(canvasElement)).toHaveTextContent("+41 Spenden");
    await userEvent.click(canvas.getByRole("button"));
    await expect(readoutIn(canvasElement)).toBeNull();
    await expect(read).toHaveBeenLastCalledWith(null);
    await expect(canvas.queryByText("Noch kein Urteil")).toBeNull();
    await userEvent.click(canvas.getByRole("button"));
    await expect(canvas.getByText("Noch kein Urteil")).toBeVisible();
    await expect(litIn(canvasElement)).toEqual([]);
  },
};

/** The marks are uncovered once; a row that takes another place later is not drawn in again. */
export const DrawsInOnce: Story = {
  render: function Render() {
    const [counted, setCounted] = useState(false);
    return (
      <div className="w-[48rem]">
        <button type="button" onClick={() => setCounted(true)}>
          Ergebnisse eintragen
        </button>
        <TrackRecord {...blood} drawIn data={counted ? resultsIn : awaited} />
      </div>
    );
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const drawing = () =>
      canvasElement
        .getAnimations({ subtree: true })
        .filter((one) => one instanceof CSSAnimation && one.animationName === "chart-draw").length;
    const first = () => canvasElement.querySelector("[data-row]");
    await expect(first()).toHaveTextContent("Brief an frühere Spender");
    await waitFor(() => expect(drawing()).toBe(0), { timeout: 3000 });
    await userEvent.click(canvas.getByRole("button"));
    await expect(first()).toHaveTextContent("Stand auf dem Stadtfest");
    await expect(drawing()).toBe(0);
  },
};
