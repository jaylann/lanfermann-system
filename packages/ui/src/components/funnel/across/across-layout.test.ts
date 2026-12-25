import { describe, expect, it } from "vitest";

import { de } from "@/locale/messages";

import type { FunnelRiverProps } from "../funnel-river";
import { notes } from "../river-across-data";
import { layoutOf, needOf } from "./across-layout";
import { planRiver } from "./across-plan";
import { dropWide, textWide, TYPE } from "./across-text";
import { readRiver } from "./across-view";

type Flow = Pick<FunnelRiverProps, "doors" | "data" | "ends" | "mark">;

/** The closer form of a flow, and how wide it has to be. */
function closer({ doors = [], ...flow }: Flow) {
  const view = readRiver(
    {
      ...{ doors, ...flow },
      ...{ rate: "previous", locale: "de-DE" },
      ...{ format: undefined, rateLabels: undefined, words: undefined },
    },
    de.charts,
  );
  const plan = planRiver(view.flow(dropWide), 160, "close");
  const layout = layoutOf(view, plan, true);
  return { layout, need: needOf(view, plan, layout, false) };
}

describe("how wide the closer form has to be", () => {
  /** The steps without what stands under them and under who leaves, but for one of them. */
  const bare = (but = -1) =>
    notes.data.map(({ remark, left, ...step }, at) => ({
      ...step,
      remark: at === but ? remark : undefined,
      left: left?.map((loss) => (at === but ? loss : { ...loss, remark: undefined })),
    }));
  const { need } = closer({ data: bare() });

  it("has a column for the longest word of what stands under a step or under who left", () => {
    // Under the first three steps, and under who left at the last one.
    for (const at of [0, 1, 2, 3]) {
      expect(closer({ data: bare(at) }).need, `${at}`).toBeGreaterThan(need);
    }
    const mark = { step: "Geprüft", label: "Werkstattgutschein" };
    expect(closer({ data: bare(), mark }).need).toBeGreaterThan(need);
    // So it does under steps nobody has counted yet, which share the word for that.
    const [first, ...rest] = bare();
    const silent = (remark?: string) => {
      const waiting = ["Offen", "Gelegt"].map((name) => ({ name, value: null, remark }));
      return closer({ data: [first!, ...waiting, ...rest] }).need;
    };
    expect(silent("ohne Doppelbestellungen")).toBeGreaterThan(silent());
  });

  it("has one at either end for the longest word under a name", () => {
    const word = textWide("Samstagssprechstunden", TYPE.small);
    const { doors } = closer({ ...notes, ends: undefined }).layout.lanes;
    expect(doors.room).toBe(word);
    const data = notes.ends!.data;
    const { ends } = closer({ data: notes.data, ends: { data } }).layout.lanes;
    expect(ends.room).toBe(textWide("Nabendynamowechsel", TYPE.small));
  });

  it("is as wide at its end as what stands over it, which then is one line", () => {
    const data = notes.ends!.data.map((end) => ({ ...end, remark: undefined }));
    const whole = closer({ data: notes.data, ends: { ...notes.ends, data } });
    expect(whole.layout.lanes.ends.wide).toBe(textWide("12 Monate 14 Tage", TYPE.count));
    expect(whole.need).toBeGreaterThan(closer({ data: notes.data, ends: { data } }).need);
  });
});
