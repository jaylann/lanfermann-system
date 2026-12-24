import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, waitFor, within } from "storybook/test";

import { MaskProvider } from "@/components/masked/mask-context";

import { OutlierList } from "./outlier-list";
import { OutlierPlot } from "./outlier-plot";
import {
  alikeArgs,
  courseArgs,
  courses,
  feeArgs,
  kinds,
  longNames,
  many,
  manyArgs,
  onTheEdge,
  seats,
  seedArgs,
} from "./outlier-story-data";
import type { OutlierPart } from "./outliers";

// How an `OutlierPlot` and an `OutlierList` behave, as tests: nothing here is meant to be looked at.

const meta = {
  title: "Components/OutlierPlot behaviour",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const { title: label, period: _period, ...course } = courseArgs;
const shared = { ...course, label };

const went = fn();
/** Links that say where they were followed to, and stay on the page. */
const linked = (parts: readonly OutlierPart[]) =>
  parts.map((part): OutlierPart => ({
    ...part,
    render: (
      <a
        onClick={(event) => {
          event.preventDefault();
          went(part.name);
        }}
      />
    ),
  }));

const slot = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
const litMarks = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>("[data-mark][data-lit]")].map(
    ({ dataset }) => dataset.mark,
  );
const markOf = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`[data-mark="${name}"]`)!;
const shownBoxes = (root: HTMLElement, selector: string) =>
  [...root.querySelectorAll<HTMLElement>(selector)].filter(
    (element) => element.checkVisibility({ visibilityProperty: true }) && element.offsetWidth > 0,
  );
const middleOf = (element: HTMLElement) => {
  const box = element.getBoundingClientRect();
  return { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
};

/** The names are the stops, most worth first; each lights its disc and reads it. Escape closes that. */
export const Keyboard: Story = {
  render: () => (
    <div className="w-[52rem]">
      <OutlierPlot {...shared} data={linked(courses)} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    went.mockClear();
    await expect(canvas.getByRole("figure", { name: shared.label })).toBeVisible();
    const names = [
      "Yoga am Morgen",
      "Fotografieren mit dem Smartphone",
      "Italienisch für die Reise",
      "Buchhaltung am Abend",
      "Töpfern",
      "Schwimmen für Erwachsene",
      "Kochen ohne Fleisch",
    ];
    await expect(
      within(canvas.getByRole("list", { name: shared.label })).getAllByRole("listitem"),
    ).toHaveLength(names.length);
    for (const name of names) {
      await userEvent.tab();
      await expect(document.activeElement).toHaveTextContent(name);
      await waitFor(() => expect(litMarks(canvasElement)).toEqual([name]));
    }
    await expect(slot(canvasElement, "chart-readout")).toHaveTextContent("Kochen ohne Fleisch");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(litMarks(canvasElement)).toEqual([]));
    await expect(slot(canvasElement, "chart-readout")).toBeNull();
    await userEvent.keyboard("{Enter}");
    await expect(went).toHaveBeenCalledWith("Kochen ohne Fleisch");

    await userEvent.tab();
    const key = canvas.getByRole("button", { name: "47 weitere anzeigen" });
    await expect(key).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(canvas.getByRole("list", { name: "Im Rahmen des Zufalls" })).toBeVisible(),
    );
    await expect(canvas.getByRole("list", { name: "Nicht zu beurteilen" })).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Weniger anzeigen" })).toHaveFocus();
  },
};

/** What assistive tech hears of a name in the plot and of a row in the list: the same figures. */
export const Spoken: Story = {
  render: () => (
    <div className="flex w-[52rem] flex-col gap-8">
      <OutlierPlot {...shared} label="Als Bild" data={kinds} />
      <OutlierList {...shared} label="Als Liste" data={kinds} />
    </div>
  ),
  play: async ({ canvas }) => {
    const plot = within(canvas.getByRole("list", { name: "Als Bild" })).getAllByRole("link")[0]!;
    await expect(plot).toHaveAccessibleName(
      /^Yoga am Morgen ?, Unterschied in Buchungen: −206 Buchungen ?, Belegt: 31,0\s% statt 48,5\s%$/,
    );
    const row = within(canvas.getByRole("list", { name: "Als Liste" })).getAllByRole("link")[0]!;
    await expect(row).toHaveAccessibleName(
      /^Yoga am Morgen ?, Belegt: 31,0\s% statt 48,5\s% ?, Unterschied in Buchungen: −206$/,
    );
  },
};

/** A mouse reads the mark it is nearest to, and a press there follows its link. */
export const Mouse: Story = {
  render: () => (
    <div className="w-[52rem]">
      <OutlierPlot {...shared} data={linked(courses)} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    went.mockClear();
    const area = slot(canvasElement, "outlier-plot-area");
    const dot = middleOf(markOf(canvasElement, "Gitarre"));
    const near = { clientX: dot.clientX - 3, clientY: dot.clientY - 7, pointerType: "mouse" };
    await fireEvent.pointerMove(area, near);
    await waitFor(() => expect(litMarks(canvasElement)).toEqual(["Gitarre"]));
    const readout = slot(canvasElement, "chart-readout");
    await expect(readout).toHaveTextContent("Gitarre");
    // What is within chance is worth nothing that could be told from it.
    await expect(readout).not.toHaveTextContent("Unterschied");
    await fireEvent.pointerDown(area, near);
    await fireEvent.click(area, near);
    await expect(went).toHaveBeenCalledWith("Gitarre");

    const disc = middleOf(markOf(canvasElement, "Töpfern"));
    await fireEvent.pointerMove(area, { ...disc, pointerType: "mouse" });
    await waitFor(() => expect(litMarks(canvasElement)).toEqual(["Töpfern"]));
    await expect(slot(canvasElement, "chart-readout")).toHaveTextContent("+39");

    // Over nothing it is let go of, also while the pointer keeps moving, and a press leads nowhere.
    went.mockClear();
    const { left, top } = area.getBoundingClientRect();
    const nothing = { clientX: left + 4, clientY: top + 300, pointerType: "mouse" };
    await fireEvent.pointerMove(area, nothing);
    await fireEvent.click(area, nothing);
    await expect(went).not.toHaveBeenCalled();
    for (let step = 1; step <= 8; step++) {
      await new Promise((resolve) => setTimeout(resolve, 40));
      await fireEvent.pointerMove(area, { ...nothing, clientY: nothing.clientY + step });
    }
    await expect(litMarks(canvasElement)).toEqual([]);

    await fireEvent.pointerMove(area, { ...disc, pointerType: "mouse" });
    await waitFor(() => expect(litMarks(canvasElement)).toEqual(["Töpfern"]));
    // React hears of a pointer that leaves by the one that goes out to another element.
    await fireEvent.pointerOut(area, { pointerType: "mouse", relatedTarget: document.body });
    await waitFor(() => expect(litMarks(canvasElement)).toEqual([]));
  },
};

/** A finger reads a mark and stays on the page; a touch elsewhere lets go of it. */
export const Touch: Story = {
  render: () => (
    <div className="w-[21rem]">
      <OutlierPlot {...shared} data={linked(courses)} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    went.mockClear();
    const disc = markOf(canvasElement, "Töpfern");
    const beside = middleOf(disc);
    const at = { ...beside, clientX: beside.clientX + 24, pointerType: "touch" };
    const area = slot(canvasElement, "outlier-plot-area");
    await fireEvent.pointerDown(area, at);
    await waitFor(() => expect(litMarks(canvasElement)).toEqual(["Töpfern"]));
    await fireEvent.pointerDown(disc, { ...beside, pointerType: "touch" });
    await fireEvent.click(disc, beside);
    await expect(went).not.toHaveBeenCalled();
    await expect(slot(canvasElement, "chart-readout")).toHaveTextContent("Töpfern");

    const row = within(canvas.getByRole("list", { name: shared.label })).getByRole("link", {
      name: /Yoga am Morgen/,
    });
    await fireEvent.pointerDown(row, { pointerType: "touch" });
    await waitFor(() => expect(litMarks(canvasElement)).toEqual([]));
    await fireEvent.click(row);
    await expect(went).toHaveBeenCalledWith("Yoga am Morgen");
  },
};

const { title: seedLabel, period: _spring, ...seedsShared } = seedArgs;
/** Whether two boxes share more than an edge. */
const meet = (a: DOMRect, b: DOMRect) =>
  a.left < b.right - 0.5 &&
  b.left < a.right - 0.5 &&
  a.top < b.bottom - 0.5 &&
  b.top < a.bottom - 0.5;

/**
 * A name that stands off its disc on a thread is a stop like any other, in the order of what they are
 * worth, and what is read of it lies on neither the name nor its disc.
 */
export const Threads: Story = {
  render: () => (
    <div className="w-[52rem] pt-40">
      <OutlierPlot {...seedsShared} label={seedLabel} data={linked(seedArgs.data)} drawIn={false} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await document.fonts.ready;
    const names = shownBoxes(canvasElement, '[data-slot="outlier-plot-names"] a');
    await expect(names).toHaveLength(5);
    // All of them have a name in the plot, so no list says it again.
    await expect(shownBoxes(canvasElement, '[data-slot="outlier-plot-list"]')).toHaveLength(0);
    await expect(canvas.getAllByRole("list", { name: seedLabel })).toHaveLength(1);
    const threads = names.filter((name) => name.parentElement!.querySelector("svg"));
    await expect(threads).toHaveLength(3);
    for (const name of names) {
      await userEvent.tab();
      await expect(name).toHaveFocus();
      const part = name.dataset.part!;
      await waitFor(() => expect(litMarks(canvasElement)).toEqual([part]));
      const readout = slot(canvasElement, "chart-readout");
      await expect(readout).toHaveTextContent(part);
      const path = name.parentElement!.querySelector("path");
      for (const other of [name, markOf(canvasElement, part), ...(path ? [path] : [])]) {
        // It glides there from the one that was read before.
        await waitFor(() =>
          expect(meet(readout.getBoundingClientRect(), other.getBoundingClientRect())).toBe(false),
        );
      }
    }
  },
};

/**
 * On a tablet the part that is worth the most has no place for its large name. It is written like the
 * others, without its rates: all are named in the plot, and the list under it stays, which has them.
 */
export const FirstLikeTheOthers: Story = {
  render: () => (
    <div className="w-[700px]">
      <OutlierPlot {...shared} data={linked(courses)} drawIn={false} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await document.fonts.ready;
    const named = shownBoxes(canvasElement, '[data-slot="outlier-plot-names"] li');
    await expect(named).toHaveLength(7);
    await expect(named[0]).toHaveTextContent("Yoga am Morgen");
    await expect(shownBoxes(named[0]!, ".text-lg")).toHaveLength(0);

    // Read out and reached by Tab once: in the list, and not in the plot as well.
    const lists = canvas.getAllByRole("list", { name: shared.label });
    await expect(lists).toEqual([slot(canvasElement, "outlier-plot-list")]);
    await expect(lists[0]).toBeVisible();
    const rows = within(lists[0]!).getAllByRole("link");
    await expect(rows).toHaveLength(7);
    await expect(canvas.getAllByRole("link")).toEqual(rows);
    await expect(rows[0]).toHaveTextContent(/Yoga am Morgen.*31,0\s% statt 48,5\s%/);
    for (const row of rows) {
      await userEvent.tab();
      await expect(row).toHaveFocus();
    }
  },
};

/**
 * Narrower than `plotFrom` the figure is its list and nothing else: for the eye, the Tab key and
 * assistive tech. It is the `OutlierList` with the plot's own fold, and a page that grows wider keeps
 * what was unfolded.
 */
export const NarrowIsAList: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      <div data-room="plot" style={{ width: 447 }}>
        <OutlierPlot {...shared} data={linked(courses)} plotFrom="@md" drawIn={false} />
      </div>
      <div data-room="list" style={{ width: 447 }}>
        <OutlierList {...shared} data={courses} minRows={0} drawIn={false} />
      </div>
    </div>
  ),
  play: async ({ canvasElement, userEvent }) => {
    await document.fonts.ready;
    const [room, twin] = ["plot", "list"].map((name) =>
      canvasElement.querySelector<HTMLElement>(`[data-room="${name}"]`)!,
    ) as [HTMLElement, HTMLElement];
    const figure = within(room);
    const hasPlot = () => shownBoxes(room, '[data-slot="outlier-plot-area"]').length > 0;
    const spoken = (root: HTMLElement) =>
      within(root)
        .getAllByRole("listitem")
        .map((row) => row.textContent);

    await expect(hasPlot()).toBe(false);
    await expect(figure.getAllByRole("list")).toHaveLength(1);
    await expect(spoken(room)).toEqual(spoken(twin));
    await expect(spoken(room)).toHaveLength(7);
    await expect(room.getBoundingClientRect().height).toBe(twin.getBoundingClientRect().height);
    for (const link of within(figure.getByRole("list")).getAllByRole("link")) {
      await userEvent.tab();
      await expect(link).toHaveFocus();
    }
    await userEvent.tab();
    await expect(figure.getByRole("button", { name: "47 weitere anzeigen" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(figure.getByRole("list", { name: "Im Rahmen des Zufalls" })).toBeVisible(),
    );
    await expect(figure.getAllByRole("listitem")).toHaveLength(54);

    // A px wider it is the plot, with the same rows unfolded under it, and no list of its own twice.
    room.style.width = "448px";
    await waitFor(() => expect(hasPlot()).toBe(true));
    await expect(figure.getAllByRole("listitem")).toHaveLength(54);
    const quiet = figure.getByRole("list", { name: "Im Rahmen des Zufalls" });
    await waitFor(() =>
      expect(
        slot(room, "outlier-plot-list").checkVisibility() && quiet.offsetHeight,
      ).toBeGreaterThan(300),
    );
    const [last] = within(quiet).getAllByRole("listitem").slice(-1);
    // Nothing of it is cut off by a panel that measured its height while it was not there.
    await waitFor(() => {
      const panel = quiet.closest<HTMLElement>('[data-slot="outliers-rest"]')!;
      return expect(panel.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(
        last!.getBoundingClientRect().bottom - 1,
      );
    });
    await userEvent.click(figure.getByRole("button", { name: "Weniger anzeigen" }));
    room.style.width = "447px";
    await waitFor(() => expect(hasPlot()).toBe(false));
    await waitFor(() => expect(figure.getAllByRole("listitem")).toHaveLength(7));
  },
};

/**
 * Beside a list or an open pane the figure is narrower than any column's step, and the plot is still
 * there from 18rem on: at 310px with a name for every part that differs.
 */
export const SmallStep: Story = {
  render: () => (
    <div data-room="plot" style={{ width: 310 }}>
      <OutlierPlot {...shared} data={linked(courses)} plotFrom="@2xs" drawIn={false} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const room = canvasElement.querySelector<HTMLElement>('[data-room="plot"]')!;
    const hasPlot = () => shownBoxes(room, '[data-slot="outlier-plot-area"]').length > 0;
    await expect(hasPlot()).toBe(true);
    const names = shownBoxes(slot(room, "outlier-plot-area"), "[data-part]");
    await expect(new Set(names.map(({ dataset }) => dataset.part))).toEqual(
      new Set(
        shownBoxes(room, '[data-slot="outlier-plot-list"] [data-part]').map(
          ({ dataset }) => dataset.part,
        ),
      ),
    );
    await expect(names).toHaveLength(7);
    room.style.width = "288px";
    await waitFor(() => expect(hasPlot()).toBe(true));
    room.style.width = "287px";
    await waitFor(() => expect(hasPlot()).toBe(false));
    await expect(within(room).getAllByRole("listitem")).toHaveLength(7);
  },
};

/**
 * What the page calls unusual is so in both forms, also right on the edge of its range: a disc in the
 * plot, and in the list a bar of which something is seen past the ground.
 */
export const OwnVerdict: Story = {
  render: () => (
    <div className="flex w-[760px] flex-col gap-8">
      <OutlierPlot {...shared} data={linked(onTheEdge)} drawIn={false} />
      <OutlierList {...shared} data={onTheEdge} drawIn={false} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const differing = ["Yoga am Morgen", "Töpfern", "Gitarre", "Englisch"].sort();
    const discs = shownBoxes(canvasElement, "[data-mark]")
      .filter(({ offsetWidth }) => offsetWidth >= 8)
      .map(({ dataset }) => dataset.mark!);
    await expect(discs.sort()).toEqual(differing);
    const list = slot(canvasElement, "outlier-list");
    const rows = within(list)
      .getAllByRole("listitem")
      .filter((row) => differing.some((name) => row.textContent.includes(name)));
    await expect(rows).toHaveLength(4);
    for (const row of rows) {
      const name = row.textContent;
      const [ground] = [...row.querySelectorAll<HTMLElement>('[class*="bg-chance"]')];
      const bar = [...row.querySelectorAll<HTMLElement>("span[style]")].find(
        (span) => span.style.backgroundColor !== "",
      );
      const [quiet, loud] = [ground!, bar!].map((span) => span.getBoundingClientRect());
      const past = Math.max(loud!.right - quiet!.right, quiet!.left - loud!.left);
      await expect(past, name).toBeGreaterThan(1.9);
    }
  },
};

/** On a phone the figures of the longest name stay inside the figure: the name wraps. */
export const LongReadout: Story = {
  render: () => (
    <div className="w-[18rem]">
      <OutlierPlot {...shared} data={longNames} drawIn={false} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const area = slot(canvasElement, "outlier-plot-area");
    const figure = area.getBoundingClientRect();
    for (const { name } of longNames.slice(0, 4)) {
      const at = middleOf(markOf(canvasElement, name));
      await fireEvent.pointerDown(area, { ...at, pointerType: "touch" });
      await waitFor(() => expect(litMarks(canvasElement)).toHaveLength(1));
      const box = slot(canvasElement, "chart-readout").getBoundingClientRect();
      await expect(box.left, name).toBeGreaterThanOrEqual(figure.left - 0.5);
      await expect(box.right, name).toBeLessThanOrEqual(figure.right + 0.5);
    }
  },
};

/** Hidden amounts are said to be hidden, and no word beside one tells that it is a single one. */
export const Hidden: Story = {
  render: () => (
    <div className="flex w-[52rem] flex-col gap-8">
      <OutlierPlot
        {...shared}
        masked
        label="Als Bild"
        data={kinds.map((part, at) => ({ ...part, worth: at === 0 ? 1 : 0.4 }))}
      />
      <OutlierPlot {...shared} label="Niemand" data={alikeArgs.data} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const [first] = within(canvas.getByRole("list", { name: "Als Bild" })).getAllByRole("link");
    await expect(first).toHaveAccessibleName(/Ausgeblendet Buchungen/);
    const figure = canvas.getByRole("figure", { name: "Als Bild" });
    await expect(within(figure).getByText(/viele Plätze, bis/)).toHaveTextContent("Ausgeblendet");
    // Nobody stands out there, so there is no list of who does.
    await expect(canvas.queryByRole("list", { name: "Niemand" })).toBeNull();
    await expect(canvasElement.querySelector("ul:empty")).toBeNull();
  },
};

const { title: _title, period: _year, ...fee } = feeArgs;

/**
 * Under one `MaskProvider` the money is hidden everywhere, and the seats only where nobody said that they
 * may be seen: at the ends of the plot, as they are read out as well, and at a mark, by pointer and by
 * keyboard. The list beside them says the same as it always does.
 */
export const CountsStay: Story = {
  render: () => (
    <MaskProvider masked>
      <div className="flex w-[52rem] flex-col gap-8">
        <OutlierPlot {...fee} label="Plätze offen" maskCount={false} drawIn={false} />
        <OutlierPlot {...fee} label="Alles verborgen" drawIn={false} />
        <OutlierList {...fee} label="Liste" maskCount={false} drawIn={false} />
      </div>
    </MaskProvider>
  ),
  play: async ({ canvas, userEvent }) => {
    const figure = (name: string) => canvas.getByRole("figure", { name });
    const readout = (name: string) => slot(figure(name), "chart-readout");
    for (const [name, count, many, few] of [
      ["Plätze offen", /1\.180 ?Plätze/, "viele Plätze, bis 1.180", "wenige Plätze, ab 71"],
      [
        "Alles verborgen",
        /Yoga am Morgen(?!.*1\.180).*Plätze/,
        "viele Plätze, bis Ausgeblendet",
        "wenige Plätze, ab Ausgeblendet",
      ],
    ] as const) {
      // The two ends are plain text, so what stands there is what is heard.
      const heard = [...figure(name).querySelectorAll("p")].map((end) => end.textContent.trim());
      await expect(heard).toEqual(expect.arrayContaining([many, few]));
      const area = slot(figure(name), "outlier-plot-area");
      const isHidden = async () => {
        await waitFor(() => expect(readout(name)).toHaveTextContent("Yoga am Morgen"));
        await expect(readout(name)).toHaveTextContent(count);
        await expect(readout(name)).toHaveTextContent("Unterschied in Einnahmen");
        await expect(figure(name)).not.toHaveTextContent(/\d ?€/);
      };
      const at = middleOf(markOf(figure(name), "Yoga am Morgen"));
      await fireEvent.pointerMove(area, { ...at, pointerType: "mouse" });
      await isHidden();
      await fireEvent.pointerOut(area, { pointerType: "mouse", relatedTarget: document.body });
      await waitFor(() => expect(readout(name)).toBeNull());
      const links = within(within(figure(name)).getByRole("list", { name })).getAllByRole("link");
      const first = links.find((link) => link.textContent.includes("Yoga am Morgen"))!;
      for (let step = 0; step < 60 && document.activeElement !== first; step++)
        await userEvent.tab();
      await expect(first).toHaveFocus();
      await expect(first).toHaveAccessibleName(/Unterschied in Einnahmen: Ausgeblendet ?,/);
      await isHidden();
    }
    await expect(figure("Liste")).not.toHaveTextContent(/1\.180|\d ?€/);
    await expect(figure("Liste")).toHaveTextContent("31,0 % statt 48,5 %");
  },
};

/**
 * With `maskScale` nobody finds a figure, wherever they look: not on the scale, not at a mark they point
 * at or a name the keyboard is on, not in what is read out.
 */
export const NothingToMeasure: Story = {
  render: () => (
    <div className="w-[52rem]">
      <OutlierPlot {...shared} data={kinds} masked maskScale defaultOpen drawIn={false} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const figure = canvas.getByRole("figure", { name: shared.label });
    const area = slot(canvasElement, "outlier-plot-area");
    const readout = () => slot(canvasElement, "chart-readout");
    // How many parts are within chance is no figure of theirs: they can be counted.
    const isBare = async () =>
      expect(figure.textContent.replace("1 im Rahmen des Zufalls", "")).not.toMatch(/\d/);
    await isBare();
    for (const [name, says] of [
      ["Yoga am Morgen", /Belegt ?niedriger/],
      ["Töpfern", /Belegt ?höher/],
      ["Gitarre", /Ausgeblendet|Belegt/],
    ] as const) {
      const at = middleOf(markOf(canvasElement, name));
      await fireEvent.pointerMove(area, { ...at, pointerType: "mouse" });
      await waitFor(() => expect(readout()).toHaveTextContent(name));
      await expect(readout()).toHaveTextContent(says);
      await isBare();
    }
    await fireEvent.pointerOut(area, { pointerType: "mouse", relatedTarget: document.body });
    await waitFor(() => expect(readout()).toBeNull());
    const [first] = within(canvas.getByRole("list", { name: shared.label })).getAllByRole("link");
    await userEvent.tab();
    await expect(first).toHaveFocus();
    await expect(first).toHaveAccessibleName(
      /^Yoga am Morgen ?, Unterschied in Buchungen: Ausgeblendet Buchungen ?, Belegt: niedriger$/,
    );
    await waitFor(() => expect(readout()).toHaveTextContent("Yoga am Morgen"));
    await isBare();
    for (const one of figure.querySelectorAll("[title], [aria-label], [alt]"))
      for (const name of ["title", "aria-label", "alt"])
        await expect(one.getAttribute(name) ?? "").not.toMatch(/\d/);
  },
};

/** One part of many that a page filtered down to is still held against the others it was. */
export const OneOfMany: Story = {
  render: () => (
    <div className="flex w-[52rem] flex-col gap-8">
      <OutlierPlot {...shared} label="Als Bild" data={courses.slice(0, 1)} />
      <OutlierList {...shared} label="Als Liste" data={courses.slice(0, 1)} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Es gibt nichts anderes zum Vergleich.")).toBeNull();
    for (const label of ["Als Bild", "Als Liste"]) {
      const row = within(canvas.getByRole("list", { name: label })).getByRole("link");
      await expect(row).toHaveTextContent("48,5");
      await expect(row).toHaveTextContent("−206");
    }
  },
};

/** The first course by a name that is one word, wider than the room beside its disc. */
const oneWord = courses.map((part) =>
  part.name === "Yoga am Morgen"
    ? { ...part, name: "Selbstverteidigungsfortgeschrittenenlehrgang" }
    : part,
);

/** No name lies on another one, on a disc or outside the figure, at any width, and nothing widens it. */
export const Room: Story = {
  render: () => (
    <div className="flex flex-col gap-10">
      {[288, 300, 310, 318, 420, 607, 608, 700, 752, 900].flatMap((width) =>
        [courses, longNames, many, oneWord, ...(width >= 608 ? [seedArgs.data] : [])].map(
          (data, at) => (
            <div key={`${width}-${at}`} data-room={`${width}, ${at}`} style={{ width }}>
              <OutlierPlot
                {...shared}
                label={`${width}, ${at}`}
                unit={at === 2 ? manyArgs.unit : seats}
                data={data}
                drawIn={false}
              />
            </div>
          ),
        ),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const room of canvasElement.querySelectorAll<HTMLElement>("[data-room]")) {
      const where = room.dataset.room!;
      const area = slot(room, "outlier-plot-area");
      const figure = area.getBoundingClientRect();
      const labels = shownBoxes(area, "[data-part]").map((element) => ({
        name: element.dataset.part!,
        element,
        // Its wash reaches 4px past the words of one that is a link.
        box: element.getBoundingClientRect(),
        air: element.tagName === "A" ? 4 : 0,
      }));
      await expect(labels.length, where).toBeGreaterThan(3);
      // Nothing unseen reaches past it, which would let the page scroll sideways: only the wash of
      // the rows does, by 8px, as in every list.
      await expect(room.scrollWidth, where).toBeLessThanOrEqual(room.clientWidth + 8);
      const discs = shownBoxes(area, "[data-mark]")
        .filter(({ offsetWidth }) => offsetWidth >= 8)
        .map((element) => ({ name: element.dataset.mark!, box: element.getBoundingClientRect() }));
      const wrong: string[] = [];
      labels.forEach(({ name, element, box, air }, at) => {
        const [left, right] = [box.left + air, box.right - air];
        // A line of a name is 4px higher than its letters, above and below them.
        const meets = (other: DOMRect, more = 0, leading = 0) =>
          left < other.right - more &&
          right > other.left + more &&
          box.top + leading < other.bottom &&
          box.bottom - leading > other.top;
        for (const other of labels.slice(at + 1)) {
          if (meets(other.box, other.air)) wrong.push(`${name} on ${other.name}`);
        }
        for (const disc of discs) {
          if (disc.name !== name && meets(disc.box, 0, 4))
            wrong.push(`${name} on the disc ${disc.name}`);
        }
        // The words themselves, which may be wider than the box they are laid out in.
        const words = [...element.children].map((child) => child.getBoundingClientRect());
        if (
          [{ left, right }, ...words].some(
            (box) => box.left < figure.left - 2 || box.right > figure.right + 2,
          )
        )
          wrong.push(`${name} outside`);
        if (box.top < figure.top || box.bottom > figure.bottom) wrong.push(`${name} over the end`);
      });
      await expect(wrong, where).toEqual([]);
    }
  },
};
