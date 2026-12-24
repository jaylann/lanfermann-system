/**
 * The shape of the records a `DatabaseView` shows, and of what it asks the page to change. No
 * hooks and no client code, so a Server Component can build the data it hands over.
 */
import type { ReactNode } from "react";

import type { IconSvgElement } from "@/components/icon/icon";
import type { Band } from "@/lib/bands";

/**
 * The colour of an option, by Notion's names, so records synced from Notion keep theirs. The
 * hues are the library's own (`options.css`): a dot or a soft wash beside the word, never the
 * word's colour.
 */
export type DatabaseOptionColor =
  "default" | "gray" | "brown" | "orange" | "yellow" | "green" | "blue" | "purple" | "pink" | "red";

/** Every option colour, in the order a picker offers them. */
export const databaseOptionColors: readonly DatabaseOptionColor[] = [
  "default",
  "gray",
  "brown",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
  "red",
];

/**
 * Where a state stands in the work, which draws its mark: `todo` an open ring, `doing` a ring
 * half filled, `done` a closed disc with a tick. For a status's options.
 */
export type DatabaseOptionPhase = "todo" | "doing" | "done";

/** One value a status, a select or a multi-select can take: „In Arbeit“, „Dringend“. */
export type DatabaseOption = {
  id: string;
  /** What it is called, in a word or two, sentence case. */
  label: string;
  color?: DatabaseOptionColor;
  /** For a status: where in the work it stands. Without it the status has no mark. */
  phase?: DatabaseOptionPhase;
  /**
   * A symbol inside its chip, before the word, from `@hugeicons/core-free-icons`: a sofa for
   * „Möbel“, a wrench for „Reparatur“. None by default; give all of a property's options one, or
   * none.
   */
  icon?: IconSvgElement;
  /**
   * The address of a square picture in place of the symbol, for an option that stands for
   * something with a mark of its own: a project with its app icon. Drawn whole at 16px wherever
   * the `icon` would be, in its own shape (never cut to a circle). While it cannot be loaded the
   * `icon` stands in, or nothing, and the word keeps its place. Like `icon`: give every option
   * of a property a symbol of either kind, or none.
   */
  src?: string;
  /**
   * The same picture for a dark ground, where `src` would vanish or glare (a black mark's white
   * version): shown in place of `src` in dark mode and on Ink and Indigo. Without it `src` shows
   * on every ground.
   */
  srcDark?: string;
  /**
   * `mono`: the picture is one colour on nothing (a black mark, see-through around it), and only
   * its shape is used, drawn in the colour of the option's word as an `icon` is. So one file
   * serves every ground, and `srcDark` is not read. The browser loads such a picture as a mask,
   * which it allows from the page's own host, from a data address, and from a host that permits
   * it (CORS); from any other it counts as one that does not load. A mask goes by the page's
   * referrer policy, so another host may learn which site asked. Without `srcTone` the picture
   * keeps its own colours.
   */
  srcTone?: "mono";
};

/** Someone a person property can name. */
export type DatabasePerson = {
  id: string;
  /** The full name, as it is shown and read out: „Maria Huber“. */
  name: string;
  /** The address of a picture; without it the initials stand in. */
  src?: string;
};

type PropertyBase = {
  id: string;
  /** What the property is called: „Status“, „Fällig“, „Zuständig“. */
  label: string;
  /**
   * The symbol before its name in the menus, the filter chips and the details, from
   * `@hugeicons/core-free-icons`: a device for „Gerät“, a file for „Dateien“. Without it, the
   * type's own.
   */
  icon?: IconSvgElement;
  /**
   * Shown but never changed here: a value another system writes (when a report was sent, the
   * app version it came from). Its value opens nothing, a view grouped by it moves nothing, and
   * the details leave it out while it is empty and does not say why (`unknown`).
   */
  readOnly?: boolean;
  /**
   * What its values count or mean, where its name alone does not say so: „Letzte 30 Tage“. A few
   * words in sentence case, no full stop. A table says it over the column's name while a pointer
   * rests on the name or the keyboard's focus is on it, and in the column's menu; the details
   * write it under the value, where a touch screen finds it as well. Assistive tech hears it
   * after the column's name.
   */
  hint?: string;
  /**
   * The least its column takes in a table, in px, where its values need more than their type
   * keeps by itself: a note that must be read, not guessed. It only raises that least. In a
   * table whose columns leave (`narrow="hide"`) it counts too: this column and the ones after it
   * leave sooner rather than get narrower. A width a reader sets (`widths`) goes before it. The
   * other layouts, a list as well, do not read it.
   */
  minWidth?: number;
};

/** A property whose values can say more than their cell holds: a number, a text or a date. */
type PropertyWithDetails = PropertyBase & {
  /**
   * More about one record's value than its cell can say: what a sum is made of, where a figure
   * comes from. Called with the record; `null` where it has none (from the function itself: a
   * component that draws nothing leaves an empty sheet). A value that has some stands
   * over a dotted line. A pointer that rests on it opens them in a sheet under the value, the
   * keyboard's focus on the record opens those of all its values in sight together, each under
   * its property's name, and `DatabaseViewDetails` writes them under the value, where a touch
   * screen finds them as well.
   *
   * A few short lines to read, nothing to press: the pointer goes through the sheet. In the plain
   * weight and the body's colour, the values in tabular figures. It is called for every value
   * drawn: keep it quick, and use no hooks in it.
   *
   * ```tsx
   * details: ({ id }) => (
   *   <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-fg-body">
   *     {partsOf(id).map(({ name, sum }) => (
   *       <div key={name} className="contents">
   *         <dt>{name}</dt>
   *         <dd className="text-right tabular-nums">{sum}</dd>
   *       </div>
   *     ))}
   *   </dl>
   * )
   * ```
   */
  details?: (item: DatabaseItem) => ReactNode;
};

/** What a cell says in place of a value nobody knows, and why. */
export type DatabaseUnknown = {
  /** One or two words, as short as a figure: „k. A.“, „zu wenige“. Its column is as wide. */
  word: string;
  /**
   * Why it is not known, in a few words in sentence case, no full stop: „Unter 10 Klicks im
   * Zeitraum“. It opens beside the word under a resting pointer, by a tap on the word (which then
   * opens neither the record nor what changes the value; in a view that opens no records, the tap
   * changes a value that can be changed, where the word stands on its key) and for the record that has the keyboard,
   * stands under it in the details, and assistive tech hears it after the word. With an empty one
   * the word stands alone and opens nothing.
   */
  reason: string;
  /**
   * What a view keeps it by, in a filter and as a group of a number (`"unknown:none-yet"`,
   * `DatabaseFilter`). Without it that is the word, and a view kept on a German page („k. A.“) finds
   * nothing on the English one („n/a“), nor once the word is changed. Give one to every word of a
   * property where views are kept, the same on every page: short and in letters one can read, since
   * a filter whose word no record has is named by it. A view kept from before, by the word, still
   * finds its records as long as they have that word. It must not equal the word of another
   * entry: a view kept by that word would mean both.
   */
  id?: string;
};

/**
 * A property that can say why a record has no value, so that „nobody knows“ does not look like
 * „nothing there“, and neither like a real 0.
 */
type PropertyWithUnknown = {
  /**
   * The word for one record's missing value and its reason (`DatabaseUnknown`), or `null` where
   * the value is simply empty, which draws nothing. Called with the record, and only where it
   * has no value: a 0 is never replaced. While the value is on its way (`pending`) the
   * placeholder stands and nothing is asked.
   *
   * Every layout that shows values (a calendar does not) and the details show the word. Everything
   * else, the search too, takes the value as the empty one it is: it sorts last in both directions
   * and passes a filter on `null`. A number can be filtered and grouped by the word as well
   * (`DatabaseFilter`), so keep it the same for the same reason, or give it an `id`. A value that
   * can be changed is changed by a press on the word, on a card by one on the property's name, since
   * a card says a word once for all the values it is said of.
   *
   * It is called for every record of the view, not only for those in sight: keep it quick, and
   * use no hooks in it. Define the properties outside the component (or in a `useMemo`), so the
   * columns' widths are not worked out again with every render. A reason that differs from
   * record to record is best kept as a value without a property of its own:
   *
   * ```tsx
   * unknown: ({ values }) =>
   *   values.rateGrund === "wenige"
   *     ? { word: "zu wenige", reason: "Unter 10 Klicks im Zeitraum" }
   *     : null
   * ```
   */
  unknown?: (item: DatabaseItem) => DatabaseUnknown | null;
};

/** A property whose values are options: one (`status`, `select`) or several (`multiSelect`). */
export type DatabaseChoiceProperty = PropertyBase & {
  type: "status" | "select" | "multiSelect";
  /** In the order they are offered, and the order a board shows its columns in. */
  options: readonly DatabaseOption[];
  /**
   * Every record has a value here (a sensor is of some kind): „Ohne Angabe“, which would list
   * nothing, is left out of the filter, and of the menu that changes a `status` or a `select`, so
   * that a value is changed and never taken away. A filter that asks for the empty ones already
   * keeps its entry, to be ticked off. A record without a value all the same is shown as ever,
   * and a group of such records too; none is moved into that group or made in it. Of a
   * `multiSelect` the menu still unticks the last one.
   */
  required?: boolean;
};

/** A property that names people: one, or several with `multiple`. */
export type DatabasePersonProperty = PropertyBase & {
  type: "person";
  people: readonly DatabasePerson[];
  multiple?: boolean;
};

export type DatabaseDateProperty = PropertyWithDetails & {
  type: "date";
  /**
   * Its values may carry a time of day (`"2026-12-04T09:30"`, the wall clock, no zone): an
   * appointment, not only a day. Its editor then sets a time under the calendar, and a calendar
   * view's week and day put the record at its hour. A value without a time stays a day.
   */
  time?: boolean;
  /**
   * Every value has its time (a post goes out at a minute, never on a day alone). Read only with
   * `time`. What has a time then keeps one: the date sheet offers no „Ganztägig“ and no
   * „Entfernen“ and holds a day picked until its time is there, and a calendar carries nothing
   * with a time into the strip of days alone, nor makes a record there. A time is asked for only
   * where the record has one now: a new record on a month's day starts with the day alone (give
   * it its time in `onCreate`), and one on a day alone still moves from day to day.
   */
  timeRequired?: boolean;
};

/** Free text, or an address (`url`), which is shown as a link. */
export type DatabaseTextProperty =
  (PropertyWithDetails & { type: "text" }) | (PropertyBase & { type: "url" });

export type DatabaseCheckboxProperty = PropertyBase & { type: "checkbox" };

export type DatabaseNumberProperty = PropertyWithDetails &
  PropertyWithUnknown & {
    type: "number";
    /**
     * `plain` (the default), `money` (with `currency`, euros by default), `percent` (0.25 is
     * 25 %) or `duration`: how long something took, written short in its two largest units
     * („12 min 34 s“, „1 h 5 min“) and sorted by the number as any other.
     */
    format?: "plain" | "money" | "percent" | "duration";
    currency?: string;
    /**
     * The decimals its numbers are written with: exactly as many, whatever their size, so 6 is
     * „6,0“ beside „6,1“ and a column's figures line up. Without it a share has one below ten
     * percent and none from there on, a plain number up to three, each without a zero at the end,
     * and money its currency's two. A share that is often far below one percent takes `2`: 0.0008
     * is then „0,08 %“, not „0,1 %“. A share's change is written with as many, and with one where
     * that is none. Sorted and filtered is by the number itself.
     *
     * A length of time under a minute is written in seconds with as many, so 950 ms is „0,95 s“ with
     * `2` and 2 s is „2,0 s“ with `1`; from a minute on its two units stay whole („12 min 34 s“).
     * A page writes a number of its own the same way with `formatDatabaseNumber`.
     *
     * With or without it, a share, an amount or a plain number that is not 0 never reads as 0:
     * what rounding would make a 0 is written as less than the last decimal („< 0,01 %“).
     */
    decimals?: number;
    /**
     * What a `duration`'s number counts: seconds (`s`, the default) or milliseconds (`ms`), as
     * the system it comes from keeps it. Read only with `format: "duration"`.
     */
    unit?: "s" | "ms";
    /**
     * What the number means by the range it falls in (`Band`, `bandOf`): a score that is good
     * from 90 and poor under 50, a load time that is good up to 2500 ms. The cell shows the band's
     * tone beside the number (`DatabaseViewLook`'s `bands`: a dot before it, or the number in the
     * tone), and assistive tech hears the band's word. Sorting stays on the number.
     *
     * A view can be filtered and grouped by the bands, each with its dot and its word (the tone's
     * own, „Gut“, without a `label`), in the order they have here. The numbers in none of them are
     * „Andere Werte“, there only while there are any, then come the words of `unknown` and last what
     * is empty (in the filter only while a record is empty without a word, or the view asks for it).
     * A property with `unknown` alone has „Mit Wert“ in the bands' place. A record is not
     * carried into another band, and none is made in one: a band says no number to write. The
     * search does not read their words.
     */
    bands?: readonly Band[];
    /**
     * Which of the `bands` a record is in, where that takes more than the number its cell shows:
     * the first of three measurements stands there, and the worst of them decides. The band's `id`
     * (its tone, where it has none: `Band`), or `null` for none; an id `bands` does not hold is
     * none as well. The ranges of `bands` are then not read, so `{ id: "gut", tone: "success",
     * label: "Gut" }` is enough.
     *
     * Called with the record, and only where it has a number. Keep it quick, and use no hooks in
     * it. While somebody types a new number the cell keeps the old one and its band; once it is
     * taken the function is asked again with the record as it then stands. What it reads from
     * another value (a rating the server keeps) is therefore the old one until the page hands over
     * the record with the new one: write both in `onItemsChange`, or work the band out from the
     * measurements themselves.
     *
     * ```tsx
     * band: ({ values }) => (typeof values.urteil === "string" ? values.urteil : null)
     * ```
     */
    band?: (item: DatabaseItem) => string | null;
    /**
     * The number is shown with how it changed: „1.317 ↘ −39,9 %“. See `DatabaseNumberChange`.
     */
    change?: DatabaseNumberChange;
  };

/**
 * How a number property shows its change against an earlier number. The earlier number is one
 * more value of the record, so the values stay plain: `{ views: 1317, viewsBefore: 2191 }` with
 * `change: { from: "viewsBefore" }`. The view works the change out: for a count, an amount or a
 * length of time the relative change in percent, for a share (`format: "percent"`) the
 * difference in percentage points, for a score the difference itself where `unit` says so. A
 * record without an earlier number shows its number alone, and so does one with an earlier 0
 * where the change is in percent: a new channel did not grow by „0 %“.
 */
export type DatabaseNumberChange = {
  /**
   * The key in a record's `values` that holds the earlier number. It needs no property of its
   * own; give it one only where the earlier number should be a column as well.
   */
  from: string;
  /**
   * Which way is good news, which only the page knows: `up` (the default: views, revenue),
   * `down` (costs, errors, a load time) or `none` (neither: the change is shown in the muted
   * tone). A change that rounds to nothing is muted either way.
   */
  good?: "up" | "down" | "none";
  /**
   * What the change of a plain number is written in: `percent` (the default), or `points`, the
   * difference itself with the decimals the number has („+15“, „−0,3“). `points` is for a score
   * and nothing else: from 60 to 75 is „+25 %“, which a reader takes for 25 points. A count (views,
   * open tasks) stays in percent, since assistive tech hears the unit, „+15 Punkte“, and five
   * tasks fewer are not five points.
   *
   * No unit stands beside the change, so name it in `context`: „In Punkten, gegenüber der Prüfung
   * davor“. An earlier 0 has a change too („+15“). Read only for a plain number: a share always
   * changes in percentage points, an amount and a length of time in percent.
   */
  unit?: "percent" | "points";
  /**
   * What the number is held against, in a few words in sentence case: „Gegenüber den 30 Tagen
   * davor“. Said once, with the property's `hint` (over the column's name, in its menu, in the
   * details), never in every cell.
   */
  context?: string;
};

/**
 * Stars somebody gave: a review's, or an average of many. The value is a number, `null` where
 * there is no rating, which draws nothing. It is shown as a `Rating`, without a chip or a dot, in
 * a column as wide as its stars, and sorted by the number.
 *
 * It is filtered and grouped by its whole stars: 4.6 fills four and has only begun the fifth, so
 * it stands under four, the row of stars that looks like its own. Its groups go from the most
 * stars down, or from the fewest up where the view sorts by it that way or `groupOrder` says so;
 * the records without a rating stand last either way. The search finds it by the same whole stars,
 * in the page's words: „4 Sterne“. In a filter, a
 * group and `hiddenGroups` they are written as text, `"4"`; a record dropped into another group
 * takes its number, `4`. Under one star is a group of its own, there only while it holds records.
 * „Neu“ outside the groups starts a record without a rating, in a group one with that group's.
 *
 * In a `DatabaseViewSearchDock` the stars stand beside a match where the view is grouped by them
 * or shows them before any `status` and `select`: the order of the view's properties decides. Of
 * more than five they stand there in figures, „7 von 10“.
 *
 * At a row's size 4,8 and 4,95 are drawn alike, so averages need a number property beside it.
 */
export type DatabaseRatingProperty = PropertyBase &
  PropertyWithUnknown & {
    type: "rating";
    /** How many stars there are; 5 unless given. */
    max?: number;
    /**
     * Which way its groups go (a board's columns, too): `desc` (the default) from the most stars
     * down, `asc` from the fewest up, where the bad reviews are the ones that need somebody. It
     * orders the groups only, not the records in them. A view that sorts by the rating goes
     * before it: its groups then run the way its records do.
     */
    groupOrder?: DatabaseSort["direction"];
  };

/** One column of the records: what kind of value it holds decides how it is shown and edited. */
export type DatabaseProperty =
  | DatabaseChoiceProperty
  | DatabasePersonProperty
  | DatabaseDateProperty
  | DatabaseTextProperty
  | DatabaseCheckboxProperty
  | DatabaseNumberProperty
  | DatabaseRatingProperty;

export type DatabasePropertyType = DatabaseProperty["type"];

/**
 * A value of a record. By its property's type: an option's id (`status`, `select`), several
 * (`multiSelect`), a person's id or several (`person`), an ISO date „2026-12-04“ (`date`; with
 * its property's `time`, „2026-12-04T09:30“), a string (`text`, `url`), a number (`number`,
 * `rating`), a boolean (`checkbox`). `null` (or a missing key) is empty.
 */
export type DatabaseValue = string | readonly string[] | number | boolean | null;

/** One record: a page in Notion's words. */
export type DatabaseItem = {
  id: string;
  /** Its name, in sentence case: „Esstisch abschleifen“. Empty while it has none. */
  title: string;
  /**
   * The language of the title as a BCP 47 tag („de“), where it may differ from the page's: an
   * entry written before the app changed its language. It is set as `lang` on every element
   * that draws the title and on the field that renames it, so a screen reader pronounces it in
   * its own language. Given, it is set even where it equals the page's (which a server render
   * cannot know), and that is harmless. Only the title: the values are options, dates and
   * numbers in the page's language, and so are the sentences that quote the title (an
   * announced move, the details' name). A renamed title keeps it, and so does a duplicate; a
   * page that knows better sends a new one with the record.
   */
  titleLang?: string;
  /** A symbol before the title (a 16px `Icon`, an emoji). */
  icon?: ReactNode;
  /**
   * The address of its own page (`/termine/t12`). Its entry in a calendar is then a link, and so
   * is „Öffnen“ in its menu: a middle click or a click with Cmd, Ctrl or Shift goes to the
   * browser (a new tab, a new window), and Shift with the right click brings the browser's own
   * menu. A plain click, a tap and Enter do what they do without it (`onOpen`, `openOn`); where
   * the page gives no `onOpen` they follow the link. The entry is still carried by the mouse and
   * by a long press. Several entries are then chosen with the keyboard (Space, Shift and the
   * arrows), since the clicks that chose them are the link's. Read by a calendar and the menus;
   * a row's or a card's face is no link.
   */
  href?: string;
  /** Its values by property id. */
  values: Readonly<Record<string, DatabaseValue>>;
  /**
   * Not seen yet (a message in an inbox): its title is set in medium weight after a small dot
   * in the accent, and assistive tech hears „Ungelesen“ before it. Give every record `true` or
   * `false` in a view that knows the difference: the dot's place is kept beside the read ones,
   * so the marks line up, and only while some record says either.
   */
  unread?: boolean;
  /**
   * The properties whose values are still on their way, by id: numbers that a slower read
   * brings after the rows. Such a cell shows a placeholder in the figure's place while it has
   * no value, so the row stands as it will; once the value is there (or the id is gone) the
   * cell shows what it holds, or says why it holds nothing (a property's `unknown`).
   */
  pending?: readonly string[];
};

/**
 * Something a page lets people do to a record, beside what the view itself offers: „Archivieren“,
 * „Als gelesen markieren“. Given as data, so the view can draw it where it fits: a key before
 * the row's ⋯ under the pointer or the keyboard's focus (`quick`), laid over the row's last
 * value (the date), which fades out under it, an entry at the top of the record's menus
 * (always, so a touch screen, where nothing is under a pointer, and several chosen records reach
 * it as well), and a letter on the keyboard (`shortcut`).
 */
export type DatabaseRowAction = {
  /** Tells the actions of a record apart; stable from render to render. */
  id: string;
  /** What it does, as a verb phrase in sentence case: „Archivieren“. The key's name as well. */
  label: string;
  /** Its symbol, from `@hugeicons/core-free-icons`: on the key and before the menu entry. */
  icon: IconSvgElement;
  /**
   * Does it, to the records it is about: the row's own from its key, every chosen one from a
   * menu or a letter on one of several chosen rows. Those offer the actions of the record they
   * are on („Als gelesen markieren“ on an unread one), yet hand over every chosen id, read ones
   * too (only those in sight: what the search or a filter hides is left out): handle each record,
   * and skip the ones it does not apply to. Where the page keeps `selected`, it takes the ids of
   * records it takes away out of it as well.
   */
  onAction: (ids: string[]) => void;
  /**
   * One letter that does it while a row (or one of the chosen) has the keyboard's focus, as
   * Gmail's `e` archives: `e`, `u`. Written like the `keys` of a `Shortcut`, shown in the menu
   * entry and the key's tooltip. It never answers while a field or a menu has the focus, and on
   * a row it comes before a key the page binds for the whole window: leave `f` and `/` to the
   * view's search.
   */
  shortcut?: string;
  /**
   * `false` keeps it off the row, in its menus and on its letter only: for what is done seldom.
   * One or two keys at most stand there: they cover the end of the row's last value while they
   * show, and what they cover cannot be pressed then.
   */
  quick?: boolean;
};

/**
 * How a view lays its records out: `list` (rows, the properties lined up at their end), `board`
 * (a column of cards for each group) or `table` (the list's rows under a header row that names
 * each column, with a light rule between the columns) or `calendar` (the records on the days
 * of a date property: a month, a week or a day).
 */
export type DatabaseViewType = "list" | "board" | "table" | "calendar";

/** How much time a calendar view shows at once: a month of days, or a week or a day of hours. */
export type DatabaseCalendarSpan = "month" | "week" | "day";

/** What a calendar view is made of, kept with the view. */
export type DatabaseCalendarConfig = {
  /** The date property whose values put the records on their days. */
  date: string;
  /** `month` unless given. */
  span?: DatabaseCalendarSpan;
};

/**
 * An ability over records: `true` or `false` for every record, or a test that answers per
 * record, for a view whose records mostly take it and a few never do: system workflows among
 * the user's own (`(item) => item.values.origin !== "system"`). Keep the test quick and pure: it
 * runs as a menu opens and as the bar of what is chosen is drawn, and the latest one given is
 * always the one asked. One written inline redraws the view with every render of the page;
 * wrap it in `useCallback` where that matters.
 */
export type DatabaseRecordAbility = boolean | ((item: DatabaseItem) => boolean);

/**
 * An ability over the groups of a view: `true` or `false` for all of them, or a test that answers
 * per group, by its property and its value (`null` for the group of the empty ones), for records
 * that begin in one state only: a run is started under „Wartet“, never under „Fehlgeschlagen“.
 * It is asked with `null` where a record is started in no group: in a view that is not grouped,
 * and on a day of a calendar. A view may be grouped by any property people choose, so let the
 * test say what holds for the others too:
 * `(group) => group?.property !== "status" || group.value === "wartet"`. Keep it quick and pure;
 * one written inline redraws the view with every render of the page, as a
 * `DatabaseRecordAbility` does.
 */
export type DatabaseGroupAbility = boolean | ((group: DatabaseGroup | null) => boolean);

/**
 * What people may do with the records beside changing their values, each allowed unless set to
 * `false`: for records that come from elsewhere (bug reports an app sends, orders a shop takes),
 * whose titles are someone else's words and which are made and erased elsewhere. `rename`,
 * `duplicate`, `delete` and `move` may also be a test per record (`DatabaseRecordAbility`): a record it
 * refuses is not offered the action, and of several chosen records only those it takes are acted
 * on. `create` may be a test per group (`DatabaseGroupAbility`).
 */
export type DatabaseViewAbilities = {
  /**
   * „Neu“ in the toolbar, at a group's head and foot, in the empty view and on a calendar's
   * days. As a test per group it stands only in the groups the test takes; the toolbar's and the
   * empty view's start in the first of those, and are left out while there is none.
   * Where the test takes only the records without a value, a board shows their column though it
   * is empty.
   */
  create?: DatabaseGroupAbility;
  /** F2, „Umbenennen“ in a record's menu, and a press on the title in the details. */
  rename?: DatabaseRecordAbility;
  /** „Duplizieren“ in a record's menu. */
  duplicate?: DatabaseRecordAbility;
  /** „Löschen“ in a record's menu and in the bar of what is chosen. */
  delete?: DatabaseRecordAbility;
  /**
   * Moving a record to another day or time of a calendar: by carrying it, with Alt and the
   * arrows, from „Verschieben auf …“ in its menu. A record a test refuses (a post that is out)
   * offers none of the three. Where a record that may move can go is `calendarAllows`. A date
   * the page writes itself is `readOnly` on its property. Read by a calendar alone: on a board a
   * card still goes to another column, unless the property is `readOnly`.
   */
  move?: DatabaseRecordAbility;
  /**
   * Moving a record to another place in its own group, by hand or with Alt and the arrows. Off,
   * a record moves only into another group, and the records keep the page's order or the view's
   * sort: for records that have no order of their own to keep.
   */
  reorder?: boolean;
  /**
   * Making, renaming, duplicating, laying out anew and deleting views in the switch: its „+“
   * and the menu of each view. Unlike the others, on only where the page keeps the views
   * (`onViewsChange`) unless set: a page that does not keep them shows the switch as it is.
   * Their sort, filters and grouping still change in the toolbar either way.
   */
  views?: boolean;
};

/**
 * An order by one property (or by `title`), the empty ones last either way.
 */
export type DatabaseSort = {
  property: string;
  direction: "asc" | "desc";
  /**
   * `change`: by how much a number property with a `change` moved, not by the number itself:
   * ascending puts the biggest drop first. Records without a change come last.
   */
  by?: "change";
};

/**
 * Records whose property holds any of these values: option or person ids, `true` or `false` for
 * a checkbox, a rating's whole stars as text (`"4"`), and `null` for the empty ones.
 *
 * Of a number with `bands` or `unknown`: a band's `id` (or its tone, see `Band`), `"__value__"` for
 * a number in no band, and `"unknown:"` with the `id` of its word for one nobody knows
 * (`"unknown:none-yet"`), or with the word itself where it has none (`"unknown:k. A."`).
 * `null` finds every empty one, whether it has such a word or not. A page that filters on its server
 * reads these as well; `matchesDatabaseFilters` answers them for a record.
 */
export type DatabaseFilter = {
  property: string;
  values: readonly (string | boolean | null)[];
};

/** One way to look at the records. A page keeps these and may let people change them. */
export type DatabaseViewConfig = {
  id: string;
  /** Its name in the switch: „Liste“, „Tafel“, „Meine Aufträge“. */
  label: string;
  type: DatabaseViewType;
  /** A symbol before the name in the switch; each type brings one. */
  icon?: ReactNode;
  /**
   * The property its groups (a board's columns) are made of: a status, select, multi-select,
   * person or rating, or a number with `bands` or `unknown`. A board needs one; a list or a table
   * without it is one run of rows.
   */
  groupBy?: string | null;
  /**
   * The properties a row or a card shows, in order. All but `groupBy` when not given (a number
   * stays, since its group says only the band). An id that
   * names none of the page's properties draws nothing and keeps its place through every change,
   * so a property that is left out for a while (its source did not answer) comes back where it
   * stood.
   */
  shown?: readonly string[];
  /** `null` or missing: the records' own order, which dragging changes. */
  sort?: DatabaseSort | null;
  filters?: readonly DatabaseFilter[];
  /** Groups that are not shown, by key (`groupKey`). */
  hiddenGroups?: readonly string[];
  /**
   * The widths of a table's columns someone has set, in px, by property id (`title` for the
   * title's column). A column without one keeps its automatic width. Written when a column's
   * edge is let go, so a page that keeps its views (`onViewsChange`) keeps the widths with them.
   * A width is the most its column takes: where the table has less room the column is narrower.
   * A table that scrolls sideways (`narrow`) takes it as it is, the title's up to 45% of a narrow
   * table. Read only by the `table` layout; a width below its type's minimum or above the
   * maximum is drawn at that bound.
   */
  widths?: Readonly<Record<string, number>>;
  /**
   * A calendar's date property and its span. A `calendar` view needs it; the other layouts keep
   * it untouched, so a view laid out as a list and back is the calendar it was. The day it
   * shows is not the view's but the page's (`calendarDate` on the `DatabaseView`).
   */
  calendar?: DatabaseCalendarConfig;
};

/**
 * The view to show: the one `asked` for (by the address, `?view=`), else the first of `views`,
 * so a view that was removed or never existed falls back instead of showing nothing. `fallback`
 * only while there is no view at all. For the `view` of a page that keeps its views.
 */
export function databaseViewOf(
  asked: string | undefined,
  views: readonly DatabaseViewConfig[],
  fallback: string,
): string {
  return views.find((view) => view.id === asked)?.id ?? views[0]?.id ?? fallback;
}

/**
 * A group of a grouped view: a property and one of its values, `null` for the empty ones. A
 * rating's is its whole stars as text, `"4"`, and a number's what a filter asks for
 * (`DatabaseFilter`), but with only those under `null` that have no word of their own. That is no
 * value to write: a record moved within a number's band names the band as its group, and keeps its
 * number.
 */
export type DatabaseGroup = { property: string; value: string | null };

/**
 * Where something new or moved lands among its neighbours: `after` the record above it, `before`
 * the one below it (in the group, as it is shown). Both `null` in an empty group. A server that
 * keeps fractional ranks gives the moved ones ranks between those two. `index` is the place in
 * the group as it is shown, for a server that keeps positions.
 */
export type DatabasePlace = { after: string | null; before: string | null; index: number };

/**
 * What a `DatabaseView` asks the page to change, beside the records as they are after it
 * (`onItemsChange`). `via` says what moved a record: a pointer, the keys, or a menu.
 */
export type DatabaseChange =
  | { type: "create"; item: DatabaseItem; place: DatabasePlace }
  | {
      type: "update";
      ids: readonly string[];
      patch: { title?: string; values?: Readonly<Record<string, DatabaseValue>> };
    }
  | {
      type: "move";
      /** In the order they now stand. */
      ids: readonly string[];
      /**
       * The group each one comes from, where the view is grouped: a record that stands in several
       * groups (two people) gives up this one value for the new one.
       */
      from?: readonly { id: string; group: DatabaseGroup }[];
      /** The group they go to, where the view is grouped. */
      group?: DatabaseGroup;
      place: DatabasePlace;
      via: "pointer" | "keyboard" | "menu";
    }
  | { type: "delete"; ids: readonly string[] };
