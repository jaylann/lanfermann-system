import { starsWidth } from "@/components/rating/rating-value";
import { avatarGeometry, avatarOverlap } from "@/internal/avatar-cut";

import { formatDateValue, formatValueChange, hostOf } from "./database-view-value";
import {
  changeOf,
  isEmpty,
  KEY,
  optionById,
  pointDecimals,
  starsOf,
  unknownOf,
  valuesOf,
} from "./model";
import { formatDatabaseNumber } from "./number-text";
import type { OptionChipLook } from "./option-chip";
import type { DatabaseItem, DatabaseProperty } from "./types";

/**
 * How wide the values of a column are, worked out from their words. The server draws a list
 * before anything can be measured, and which columns have room must be right in that first
 * picture: measured afterwards, columns would go as the page wakes. So a value's width is added
 * up from its letters, in px at a 16px root, and is right to a few px.
 */

/** The widths of the letters of the cells' text (Sofia Sans at `text-sm`), rounded, in px. */
const letters: readonly (readonly [px: number, letters: string])[] = [
  [3, "ijlI .,:;'’!·|\u00a0"],
  [4, "J/()"],
  [5, "frt„“”‚‘[]"],
  [6, "sxzL?"],
  [8, "hnABKRSVÄ-+−ñ#"],
  [9, "CDGHNOQUÖÜ&€$"],
  [10, "wM"],
  [11, "mW–"],
  [13, "%"],
  [14, "@…"],
];
const letterWidth = new Map(letters.flatMap(([px, row]) => [...row].map((letter) => [letter, px])));

/** About how wide a line of the cells' text is, in px. `figures`: its digits are tabular. */
export function textRoom(text: string, figures = false): number {
  let px = 0;
  for (const letter of text) {
    if (letter >= "0" && letter <= "9") px += figures ? 9 : 7.5;
    // Beyond the Latin and the Cyrillic letters, a sign is about as wide as it is high.
    else px += letterWidth.get(letter) ?? ((letter.codePointAt(0) ?? 0) >= 0x2e80 ? 14 : 7);
  }
  return px;
}

export type RoomOptions = {
  /** The language the values are written in, as a BCP 47 tag. */
  locale: string;
  /** „+1,2 Pkt.“: the word after a change in percentage points. */
  points: (amount: string) => string;
  chips?: OptionChipLook;
};

/** The „+“ of an empty value that can be filled in, and a placeholder of one on its way. */
const PLUS = 14;
const PENDING = 48;

/** What one value of a record takes in a row, with its key, in px. */
function valueRoom(
  property: DatabaseProperty,
  item: DatabaseItem,
  { locale, points, chips }: RoomOptions,
): number {
  const value = item.values[property.id];
  switch (property.type) {
    case "checkbox":
      return 16;
    case "person": {
      const people = valuesOf(value).length;
      if (people === 0) break;
      const { size } = avatarGeometry.sm;
      // The third tile of a stack is „+n“ where there are more.
      return KEY + size + (Math.min(people, 3) - 1) * (size - avatarOverlap.sm);
    }
    case "status":
    case "select":
    case "multiSelect": {
      const options = valuesOf(value).flatMap((id) => optionById(property, id) ?? []);
      if (options.length === 0) break;
      return options.reduce(
        (sum, option) => {
          // Its padding, its mark and its symbol, each with the gap after it.
          const marked = chips === "dot" || option.phase !== undefined;
          const symbol = option.src !== undefined ? 22 : option.icon ? 20 : 0;
          const pad = marked ? 28 : option.src !== undefined ? 12 : option.icon ? 14 : 16;
          return sum + pad + symbol + textRoom(option.label);
        },
        KEY + (options.length - 1) * 4,
      );
    }
    case "date":
      if (typeof value !== "string" || value === "") break;
      return KEY + textRoom(formatDateValue(value, locale), true);
    case "number": {
      if (typeof value !== "number" || isEmpty(value)) break;
      const change = changeOf(property, item.values);
      return (
        KEY +
        textRoom(formatDatabaseNumber(value, { ...property, locale }), true) +
        (property.bands ? 12 : 0) +
        // The gap before a change, and its arrow.
        (change
          ? 28 + textRoom(formatValueChange(change, locale, points, pointDecimals(property)), true)
          : 0)
      );
    }
    case "rating":
      if (typeof value !== "number" || isEmpty(value)) break;
      return KEY + starsWidth(starsOf(property));
    case "text":
      if (typeof value !== "string" || value === "") break;
      return KEY + textRoom(value);
    case "url":
      if (typeof value !== "string" || value === "") break;
      return KEY + textRoom(hostOf(value));
    default: {
      const never: never = property;
      return never;
    }
  }
  if (item.pending?.includes(property.id)) return KEY + PENDING;
  const unknown = unknownOf(property, item);
  if (unknown) return KEY + textRoom(unknown.word);
  return property.readOnly ? 0 : KEY + PLUS;
}

/**
 * Measures columns: what a property's widest value takes in a row, with its key, in px. It
 * remembers every record it has added up for a property, so one that changes, or a view that is
 * sorted, does not have all of them added up again.
 */
export function columnRooms(
  options: RoomOptions,
): (property: DatabaseProperty, items: readonly DatabaseItem[]) => number {
  const known = new WeakMap<DatabaseProperty, WeakMap<DatabaseItem, number>>();
  return (property, items) => {
    const rooms = known.get(property) ?? new WeakMap<DatabaseItem, number>();
    known.set(property, rooms);
    // A column of stars is as wide before the first one is given.
    let most = property.type === "rating" ? KEY + starsWidth(starsOf(property)) : 0;
    for (const item of items) {
      let room = rooms.get(item);
      if (room === undefined) {
        room = valueRoom(property, item, options);
        rooms.set(item, room);
      }
      most = Math.max(most, room);
    }
    // The letters' widths are rounded: one px keeps a value from being cut by the rest.
    return Math.ceil(most) + 1;
  };
}
