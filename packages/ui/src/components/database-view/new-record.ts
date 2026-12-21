/**
 * Where a new record starts and what it starts with: the one reading of a „Neu“, whether it
 * opens a title field in place (a draft) or hands the start to the page (`onCreate`).
 */
import type { DatabaseDraft } from "./database-view-context";
import { calendarOf, type DatabaseSection, placeAt, valuesForNew } from "./model";
import type {
  DatabaseItem,
  DatabasePlace,
  DatabaseProperty,
  DatabaseValue,
  DatabaseViewConfig,
} from "./types";

/**
 * A new record as a „Neu“ starts it, before it has a title: what it is given and where it will
 * stand. What `DatabaseView`'s `onCreate` is called with.
 */
export type DatabaseNewStart = {
  /**
   * The values it starts with: the page's `newItemValues`, the one value of each filter that
   * names exactly one, the group's where it was started in one (a board's column), and in a
   * calendar the day or the day and time it was started on.
   */
  values: Readonly<Record<string, DatabaseValue>>;
  /** Where it will stand among its group's records as they are shown (`DatabasePlace`). */
  place: DatabasePlace;
};

/** What a view shows that a new record's start is read from. */
export type NewRecordScope = {
  properties: readonly DatabaseProperty[];
  view: Pick<DatabaseViewConfig, "filters" | "calendar">;
  sections: readonly DatabaseSection[];
  /** The records in sight, in the view's order: a calendar's new record goes after them. */
  visible: readonly DatabaseItem[];
  newItemValues?: Readonly<Record<string, DatabaseValue>>;
};

/**
 * The values and the place of a record started at `start`: in its section at its index, or, for
 * a calendar (`start.at`), on that day after every record in sight. A section that is gone
 * starts it in no group, at the start. The values are what the draft's record would have been
 * made with, so a page that makes it in a dialog gives it the same.
 */
export function newRecordStart(start: DatabaseDraft, scope: NewRecordScope): DatabaseNewStart {
  const { properties, view, sections, visible, newItemValues } = scope;
  if (start.at !== undefined) {
    const values = valuesForNew(properties, view, null, newItemValues);
    const date = calendarOf(properties, view)?.property.id;
    if (date !== undefined) values[date] = start.at;
    const ids = visible.map((item) => item.id);
    return { values, place: placeAt(ids, ids.length) };
  }
  const section = sections.find((entry) => entry.key === start.section);
  const ids = section?.items.map((item) => item.id) ?? [];
  return {
    values: valuesForNew(properties, view, section?.group ?? null, newItemValues),
    place: placeAt(ids, start.index),
  };
}
