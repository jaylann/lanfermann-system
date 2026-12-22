import { textRoom } from "./column-room";
import { columnSteps, FIRST_STEP } from "./column-steps";
import { CELL_PADDING, minColumnWidth } from "./model";
import type { DatabaseProperty } from "./types";

/**
 * How narrow the columns of a list and of a table get, and at which width of the view each of
 * them leaves. Worked out as it is drawn, from what the values ask for (`columnRooms`), so the
 * server's picture is already the lasting one; the stylesheet does the rest
 * (`database-columns.generated.css`: a cell says below which width it is gone, and the container
 * query of that width takes it away).
 */

const REM = 16;
const rem = (px: number) => `${px / REM}rem`;

/** The most an automatic column of options or texts takes, in rem. */
const VALUE_MOST = 14;
/** What a text or an address keeps, in rem: it is read from its start, so it may be cut. */
const TEXT_LEAST = 10;
/**
 * What an option and a text keep in a table whose columns leave, in rem: from the last of the
 * widths below on (72rem), and before it. Several options keep at least what an edge can be
 * pulled to (`leastWidth`).
 */
const HIDE_LEAST = { wide: 8, narrow: 6 } as const;

/** The least of a title in rem, and its share of a narrow view. */
type Title = { least: number; share: number };
const TABLE_TITLE: Title = { least: 15, share: 0.45 };
const LIST_TITLE: Title = { least: 12, share: 0.4 };

const share = (title: Title) => `${Math.round(title.share * 100)}%`;

/**
 * A table's title column: 15rem (or 45% of a narrow table), growing to 22rem where there is
 * room. The properties stand right after it, each as wide as its type asks, and what is left of
 * the width stays empty after the last column, as in Notion: a wide page does not pull the
 * columns apart.
 */
export const tableTitleTrack = `minmax(min(${TABLE_TITLE.least}rem,${share(TABLE_TITLE)}),22rem)`;

/**
 * What stands after the last value, in px: the ⋯ key and its padding, and a list row's own. At
 * the comfortable density, whose key is the wider one: a view does not say which it is drawn at.
 */
const TABLE_END = 36;
const LIST_END = 44;

/**
 * The widths of a view, in rem, below which its first columns leave at the latest: in a list the
 * first stays down to a phone's 18rem, the second down to 28, the third and later down to 42; a
 * table's columns are wider, so its fourth and fifth leave below 56, the later ones below 72.
 */
const LIST_STEPS = [FIRST_STEP, 28, 42] as const;
const TABLE_STEPS = [FIRST_STEP, 28, 42, 56, 56, 72] as const;
/** How many of a table's columns are shown before its options and texts keep the wider least. */
const TABLE_FIRST = 5;
const TABLE_WIDE = 72;

const stepAt = (steps: readonly number[], index: number) =>
  steps[Math.min(index, steps.length - 1)] ?? FIRST_STEP;

/**
 * The first of the stylesheet's widths that is no smaller than `px`. `Infinity`, which it has a
 * rule for as well, where a column needs more than the widest of them.
 */
function stepFrom(px: number): number {
  return columnSteps.find((step) => step * REM >= px) ?? Infinity;
}

/** How wide the view must be, in px, for the title to keep its least beside `values` px. */
function widthFor(values: number, title: Title): number {
  const whole = values + title.least * REM;
  return whole * title.share >= title.least * REM ? whole : values / (1 - title.share);
}

/** Whether a column may be cut where room runs out; the others are read whole or not at all. */
function yields(property: DatabaseProperty): boolean {
  switch (property.type) {
    case "date":
    case "number":
    case "checkbox":
    case "person":
    case "rating":
      return false;
    case "status":
    case "select":
    case "multiSelect":
    case "text":
    case "url":
      return true;
    default: {
      const never: never = property;
      return never;
    }
  }
}

/** A sentence or an address: cut, its start still says what it is. An option is read whole. */
const isText = ({ type }: DatabaseProperty) => type === "text" || type === "url";

/** A table's track for a property that has no width set: see `database-view-list.tsx`. */
export function tableTrack(property: DatabaseProperty, scrolls: boolean): string {
  // A table that scrolls sideways has room for a whole option, which its cell keeps to 14rem.
  const whole = !yields(property) || (scrolls && !isText(property));
  return whole ? "max-content" : `fit-content(${VALUE_MOST}rem)`;
}

/** A column as its widths are worked out. */
export type FitColumn = {
  property: DatabaseProperty;
  /** What its widest value takes (`columnRooms`), in px. */
  room: number;
  /** A table's: the width a reader has set, in px. */
  set?: number;
  /** A table's: the least that width can be, in px (`leastWidth`); without it, its type's. */
  least?: number;
  /** A table's: the view is sorted by it, so an arrow stands after its name. */
  sorted?: boolean;
};

/** When a column leaves: the widths of the view, in rem, a cell of it says in its attributes. */
type ColumnStep = {
  /** Below this it is gone. */
  leaves: number;
  /** Below this it is the last one shown, where the next one leaves before it does. */
  last?: number;
};

/** How a column is drawn. */
export type ColumnFit = {
  /** None in a table that scrolls sideways: no column of it leaves. */
  step?: ColumnStep;
  /** The custom properties of its cells: their least and their most. */
  vars: Readonly<Record<string, string>>;
};

/** How the columns of a view are drawn, each in the place of its property. */
export type ViewFit = {
  /** The track of the title's column. */
  title: string;
  /** What the title gives way to at the latest, a length: where a table's first column is stars. */
  titleMost?: string;
  columns: readonly ColumnFit[];
};

/** Each column's step from the least width it needs, with the last one shown's. */
function withLast(leaves: readonly number[]): ColumnStep[] {
  return leaves.map((step, index) => {
    const next = leaves[index + 1];
    return next === undefined || next === step ? { leaves: step } : { leaves: step, last: next };
  });
}

/**
 * The room of the row's quick keys over its last value, with their fade (`--row-keys-clear` in
 * `row-keys.css`), in px: the last column is no narrower. Counted for a touch screen as well,
 * which shows no keys: the server cannot know which one it draws for.
 */
const keysRoom = (keys: number, end: number) => (keys === 0 ? 0 : keys * 28 - end + 40);

/** What the first columns take up to each of them, the quick keys' room in the last one. */
function sumsOf(rooms: readonly number[], keys: number): number[] {
  let sum = 0;
  return rooms.map((room) => {
    sum += room;
    return sum + Math.max(0, keys - room);
  });
}

/**
 * Where the first column leaves: it stays down to a phone's width, cut where it must be, unless
 * the quick keys' room alone does not fit beside the title.
 */
const firstStep = (keys: number, end: number, title: Title) =>
  keys === 0 ? FIRST_STEP : Math.max(FIRST_STEP, stepFrom(widthFor(keys + end, title)));

/** What a list's cell takes, in px: 16 before its value, an option up to 14rem, a text to 10. */
const inList = (column: FitColumn) =>
  Math.min(
    column.room + 16,
    yields(column.property) ? (isText(column.property) ? TEXT_LEAST : VALUE_MOST) * REM : Infinity,
  );

/**
 * The columns of a list: each leaves, from the last one on, where the name would get less than
 * its least. What a cell needs is its least as well: so a text gives way before an option is
 * cut, and no column moves where the search leaves only narrower values.
 *
 * In a list too narrow for the name's 40% and the first value, a value that is never cut (a
 * figure, a date) stands whole and the name gives way; an option or a text is cut.
 */
export function listFit(columns: readonly FitColumn[], quickKeys: number): ViewFit {
  const keys = keysRoom(quickKeys, 8);
  const rooms = columns.map(inList);
  const steps = withLast(
    sumsOf(rooms, keys).map((sum, index) =>
      index === 0
        ? firstStep(keys, LIST_END, LIST_TITLE)
        : Math.max(stepAt(LIST_STEPS, index), stepFrom(widthFor(sum + LIST_END, LIST_TITLE))),
    ),
  );
  const [first] = columns;
  const [room = 0] = rooms;
  const whole = first !== undefined && !yields(first.property);
  const least = `${LIST_TITLE.least}rem,${share(LIST_TITLE)}`;
  const left = `${100 - LIST_TITLE.share * 100}cqi - ${rem(LIST_END)}`;
  return {
    title: whole
      ? `minmax(min(${least},100% - ${rem(Math.max(room, keys) + LIST_END)}),1fr)`
      : `minmax(min(${least}),1fr)`,
    columns: rooms.map((px, index) => ({
      step: steps[index],
      vars: {
        "--row-cell-min": index === 0 && !whole ? `min(${rem(px)},${left})` : rem(px),
      },
    })),
  };
}

/** What a table's column asks for, in px: its widest value or its name, and the cell's padding. */
function inTable({ property, room, sorted }: FitColumn): number {
  // A value has 8px at each end and the column's rule; the name its symbol, its padding and the
  // sort's arrow. A tick stands 4px further in.
  const value = room + CELL_PADDING + (property.type === "checkbox" ? 8 : 0);
  return Math.max(value, Math.ceil(textRoom(property.label)) + 48 + (sorted ? 20 : 0));
}

/** What a type keeps in a table, in px: all it asks for, or, where it may be cut, `most` rem. */
function typeLeast(column: FitColumn, most: number): number {
  const asks = inTable(column);
  return yields(column.property) ? Math.min(asks, most * REM) : asks;
}

/** What a column that may be cut keeps where columns leave, in rem. */
function hideMost({ property, least }: FitColumn, at: keyof typeof HIDE_LEAST): number {
  const most = HIDE_LEAST[at];
  return property.type === "multiSelect"
    ? Math.max(most, (least ?? minColumnWidth(property.type)) / REM)
    : most;
}

/**
 * What a table's column narrows to before the last ones leave, in px: its type's least, or what
 * its property asks for (`minWidth`). A width a reader has set is the most the column takes, and
 * it narrows to the least an edge can be pulled to.
 */
function hideLeast(column: FitColumn, at: keyof typeof HIDE_LEAST): number {
  const { property, set } = column;
  const own = property.minWidth ?? 0;
  const most = hideMost(column, at);
  if (set === undefined) return Math.max(typeLeast(column, most), own);
  const least = yields(property) ? Math.max(typeLeast(column, most), own) : own;
  return Math.max(column.least ?? minColumnWidth(property.type), Math.min(least, set));
}

/**
 * A least as a length: `px` in rem, since the letters grow with the root's size, and the width a
 * property asks for as it is written. It gives way to the width a reader sets, which the table
 * holds in the property `width`.
 */
function leastOf(px: number, own: number | undefined, width: string): string {
  const least = own === undefined ? rem(px) : `max(${rem(px)},${own}px)`;
  return `min(${least},var(${width},${least}))`;
}

/**
 * A table that scrolls sideways: every column stays, and none is narrower than its values over
 * all the view's records, an option up to 14rem and a text up to 10. `--row-value-most` holds an
 * option to its 14rem, or to the width that is set.
 */
function sidewaysVars(column: FitColumn, width: string): Record<string, string> {
  const { property } = column;
  const own = property.minWidth;
  const text = isText(property);
  const most = own === undefined ? `${VALUE_MOST}rem` : `max(${VALUE_MOST}rem,${own}px)`;
  return {
    "--row-cell-min": leastOf(typeLeast(column, text ? TEXT_LEAST : VALUE_MOST), own, width),
    ...(yields(property) && !text
      ? { "--row-value-most": `calc(var(${width},${most}) - ${CELL_PADDING}px)` }
      : {}),
  };
}

/**
 * A table's title column beside a first one of stars. They are never cut and never left out while
 * they come first: where a phone has no room for many of them (ten) beside the title's 45%, the
 * title gives way, as a list's does to a figure. To the stars, not to the name of their column.
 */
function titleBeside(first: FitColumn | undefined): Pick<ViewFit, "title" | "titleMost"> {
  if (first?.property.type !== "rating") return { title: tableTitleTrack };
  const titleMost = `100% - ${rem(starsLeast(first) + TABLE_END)}`;
  const least = `${TABLE_TITLE.least}rem,${share(TABLE_TITLE)}`;
  return { title: `minmax(min(${least},${titleMost}),22rem)`, titleMost };
}

const starsLeast = ({ least }: FitColumn) => least ?? minColumnWidth("rating");

/**
 * The most the name of a first column of stars asks for: what the title's 45% leaves, but no less
 * than the stars, nor than the width a reader has set. A longer name is cut.
 */
function nameBeside(column: FitColumn, index: number, width: string): Record<string, string> {
  if (index > 0 || column.property.type !== "rating") return {};
  const left = `${100 - TABLE_TITLE.share * 100}cqi - ${rem(TABLE_END)}`;
  return { "--row-name-most": `max(${rem(starsLeast(column))},${left},var(${width},0px))` };
}

/**
 * The columns of a table. Sideways (`scrolls`) all stay. Else (`narrow="hide"`) they leave from
 * the last one on, where the options and texts before them would get less than their least: 6rem
 * (7.5 for several options), and from 72rem on 8 (`--row-cell-narrow`, `--row-cell-wide`).
 * `widthOf` names the property of the table that holds the width set for a column, `title` is the
 * title's own, in px.
 */
export function tableFit(
  columns: readonly FitColumn[],
  {
    quickKeys,
    scrolls,
    title: titleSet,
    widthOf,
  }: { quickKeys: number; scrolls: boolean; title?: number; widthOf: (index: number) => string },
): ViewFit {
  if (scrolls) {
    return {
      title: tableTitleTrack,
      columns: columns.map((column, index) => ({ vars: sidewaysVars(column, widthOf(index)) })),
    };
  }
  // A title set narrower than its least leaves its room to the columns.
  const title = {
    ...TABLE_TITLE,
    least: Math.min(TABLE_TITLE.least, (titleSet ?? Infinity) / REM),
  };
  const keys = keysRoom(quickKeys, 4);
  const narrow = columns.map((column) => hideLeast(column, "narrow"));
  const wide = columns.map((column) => hideLeast(column, "wide"));
  const needs = (sum: number) => widthFor(sum + TABLE_END, title);
  const narrowSums = sumsOf(narrow, keys);
  const wideSums = sumsOf(wide, keys);
  const steps = withLast(
    columns.map((_, index) =>
      index === 0
        ? firstStep(keys, TABLE_END, title)
        : Math.max(
            stepAt(TABLE_STEPS, index),
            stepFrom(needs((index < TABLE_FIRST ? narrowSums : wideSums)[index] ?? 0)),
          ),
    ),
  );
  // The first five are there from 72rem on, also where their wider leasts need more than that:
  // what may be cut then shares the room there is.
  const first = columns.slice(0, TABLE_FIRST);
  const firstSum = needs(wideSums[first.length - 1] ?? 0);
  const cut = first.flatMap(({ property }, index) => (yields(property) ? [wide[index] ?? 0] : []));
  const rest = firstSum - cut.reduce((sum, px) => sum + px, 0);
  const shared = firstSum > TABLE_WIDE * REM && `(100cqi - ${rem(rest)}) / ${cut.length}`;

  return {
    ...titleBeside(columns[0]),
    columns: columns.map((column, index): ColumnFit => {
      const { property } = column;
      const own = property.minWidth;
      const width = widthOf(index);
      const step = steps[index];
      if (!yields(property)) {
        const name = nameBeside(column, index, width);
        if (own === undefined) return { step, vars: name };
        const least = beside(leastOf(0, own, width), index);
        return { step, vars: { ...name, "--row-cell-narrow": least, "--row-cell-wide": least } };
      }
      const leastAt = (at: keyof typeof HIDE_LEAST) =>
        leastOf(typeLeast(column, hideMost(column, at)), own, width);
      const [less, more] = [leastAt("narrow"), leastAt("wide")];
      return {
        step,
        vars: {
          "--row-cell-narrow": own === undefined ? less : beside(less, index),
          "--row-cell-wide":
            shared && index < TABLE_FIRST ? `min(${more},max(${less},${shared}))` : more,
        },
      };
    }),
  };
}

/** The first column may stand alone beside the title in a table too narrow for both leasts. */
const beside = (least: string, index: number) =>
  index === 0 ? `min(${least},${100 - TABLE_TITLE.share * 100}cqi - ${rem(TABLE_END)})` : least;
