import { describe, expect, it } from "vitest";

import { columnRooms, textRoom } from "./column-room";
import type { DatabaseItem, DatabaseProperty } from "./types";

const options = { locale: "de-DE", points: (amount: string) => `${amount} Pkt.` };
const item = (value: DatabaseItem["values"][string], more: Partial<DatabaseItem> = {}) => ({
  id: String(value),
  title: "Eintrag",
  values: { wert: value },
  ...more,
});
const room = (property: DatabaseProperty, ...items: DatabaseItem[]) =>
  columnRooms(options)(property, items);

const note: DatabaseProperty = { id: "wert", label: "Notiz", type: "text" };
const views: DatabaseProperty = { id: "wert", label: "Aufrufe", type: "number", readOnly: true };
const state: DatabaseProperty = {
  id: "wert",
  label: "Stand",
  type: "status",
  options: [
    { id: "idee", label: "Idee", color: "gray", phase: "todo" },
    { id: "warten", label: "Wartet auf Rückmeldung", color: "yellow", phase: "doing" },
  ],
};

describe("textRoom", () => {
  it("counts narrow letters as narrow and wide ones as wide", () => {
    expect(textRoom("illi")).toBeLessThan(textRoom("mmmm") / 2);
  });

  it("gives tabular figures one width", () => {
    expect(textRoom("111", true)).toBe(textRoom("888", true));
  });

  it("counts letters it has no width for", () => {
    expect(textRoom("日本")).toBe(28);
    expect(textRoom("ж")).toBeGreaterThan(0);
  });
});

describe("columnRooms", () => {
  it("is the widest value's, whatever the order", () => {
    const short = item("Offen");
    const long = item("Bildrechte mit der Fotografin klären");
    expect(room(note, short, long)).toBe(room(note, long));
    expect(room(note, long, short)).toBe(room(note, long));
    expect(room(note, long)).toBeGreaterThan(room(note, short));
  });

  it("keeps the room of the plus where a value can be filled in, and none where it cannot", () => {
    expect(room(note, item(null))).toBeGreaterThan(room({ ...note, readOnly: true }, item(null)));
    expect(room({ ...note, readOnly: true }, item(null))).toBeLessThanOrEqual(1);
    expect(room(note)).toBeLessThanOrEqual(1);
  });

  it("counts a number's change", () => {
    const changed: DatabaseProperty = {
      ...views,
      change: { from: "davor", context: "Gegenüber dem Vormonat" },
    };
    const values = { wert: 1200, davor: 1000 };
    expect(room(changed, { id: "a", title: "A", values })).toBeGreaterThan(
      room(views, { id: "a", title: "A", values }) + 40,
    );
  });

  it("counts a chip by its label, and every chip of several", () => {
    expect(room(state, item("warten"))).toBeGreaterThan(room(state, item("idee")) + 60);
    const several: DatabaseProperty = { ...state, type: "multiSelect" };
    expect(room(several, item(["idee", "warten"]))).toBeGreaterThan(room(several, item("warten")));
  });

  it("holds three faces at most", () => {
    const who: DatabaseProperty = {
      id: "wert",
      label: "Zuständig",
      type: "person",
      multiple: true,
      people: [],
    };
    expect(room(who, item(["a", "b", "c", "d", "e"]))).toBe(room(who, item(["a", "b", "c"])));
    expect(room(who, item(["a", "b"]))).toBeLessThan(room(who, item(["a", "b", "c"])));
  });

  it("adds a changed record up again", () => {
    const measure = columnRooms(options);
    const old = item("Offen");
    const before = measure(note, [old]);
    expect(measure(note, [old])).toBe(before);
    expect(measure(note, [{ ...old, values: { wert: "Offen seit dem Herbst" } }])).toBeGreaterThan(
      before,
    );
  });

  it("does not add a record up again for the same property", () => {
    let reads = 0;
    const counted: DatabaseItem = {
      id: "a",
      title: "A",
      get values() {
        reads += 1;
        return { wert: "Offen" };
      },
    };
    const measure = columnRooms(options);
    measure(note, [counted]);
    const once = reads;
    measure(note, [counted, item("Noch einer")]);
    expect(reads).toBe(once);
    measure({ ...note }, [counted]);
    expect(reads).toBeGreaterThan(once);
  });
});
