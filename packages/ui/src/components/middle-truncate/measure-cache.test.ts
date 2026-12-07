import { describe, expect, it, vi } from "vitest";

import { fitName } from "@/components/attachment/kinds";

import { cachedMeasure } from "./measure-cache";

/** The drawn width of a text: a unit a letter and two for a wide one, so cuts differ by letter. */
const drawn = (text: string) =>
  Array.from(text).reduce((width, letter) => width + (/[mwMW_]/.test(letter) ? 2 : 1), 0);

const spy = () => vi.fn<(text: string) => number>(drawn);

describe("cachedMeasure", () => {
  it("measures each text once and keeps its width", () => {
    const measure = spy();
    const widths = cachedMeasure(measure);

    expect(widths.measure("Angebot.pdf")).toBe(11);
    expect(widths.measure("Angebot.pdf")).toBe(11);
    expect(widths.measure("Mahnung.pdf")).toBe(12);
    expect(measure.mock.calls).toEqual([["Angebot.pdf"], ["Mahnung.pdf"]]);
  });

  it("keeps a width of nothing as a width", () => {
    const measure = spy();
    const widths = cachedMeasure(measure);

    expect(widths.measure("")).toBe(0);
    expect(widths.measure("")).toBe(0);
    expect(measure).toHaveBeenCalledTimes(1);
  });

  it("measures again after it was cleared", () => {
    const measure = spy();
    const widths = cachedMeasure(measure);

    widths.measure("Angebot.pdf");
    widths.clear();
    widths.measure("Angebot.pdf");
    expect(measure).toHaveBeenCalledTimes(2);
  });

  it("keeps its widths while the drawing stays, and drops them when it changes", () => {
    const measure = spy();
    const widths = cachedMeasure(measure);

    widths.drawnWith("14px Inter");
    widths.measure("Angebot.pdf");
    widths.drawnWith("14px Inter");
    widths.measure("Angebot.pdf");
    expect(measure).toHaveBeenCalledTimes(1);

    widths.drawnWith("16px Inter");
    widths.measure("Angebot.pdf");
    expect(measure).toHaveBeenCalledTimes(2);
  });

  describe("with fitName, while a column eases open beside the name", () => {
    const name = "Angebot_Kowalski_Herbst.pdf";
    // The room in each frame, from the whole name (30 units) down to one.
    const rooms = Array.from({ length: 30 }, (_, frame) => drawn(name) - frame);

    it("cuts as measuring every string afresh does", () => {
      const widths = cachedMeasure(drawn);
      expect(rooms.map((room) => fitName(name, room, widths.measure))).toEqual(
        rooms.map((room) => fitName(name, room, drawn)),
      );
    });

    it("measures each string it is asked for once over all the frames", () => {
      const measure = spy();
      const widths = cachedMeasure(measure);
      for (const room of rooms) fitName(name, room, widths.measure);

      const asked = new Set(measure.mock.calls.map(([text]) => text));
      expect(measure).toHaveBeenCalledTimes(asked.size);
    });

    it("measures nothing for a room it fitted, and only unseen strings for a new one", () => {
      /** The strings a fit for `room` asks for, in order. */
      const asks = (room: number) => {
        const asked: string[] = [];
        fitName(name, room, (text) => {
          asked.push(text);
          return drawn(text);
        });
        return asked;
      };
      const measure = spy();
      const widths = cachedMeasure(measure);
      fitName(name, 20, widths.measure);
      expect(measure).toHaveBeenCalledTimes(asks(20).length);

      fitName(name, 20, widths.measure);
      expect(measure).toHaveBeenCalledTimes(asks(20).length);

      fitName(name, 18, widths.measure);
      const seen = new Set(asks(20));
      const unseen = asks(18).filter((text) => !seen.has(text));
      expect(unseen.length).toBeGreaterThan(0);
      expect(unseen.length).toBeLessThan(asks(18).length);
      expect(measure.mock.calls.slice(asks(20).length).map(([text]) => text)).toEqual(unseen);
    });
  });
});
