/**
 * The symbol each property stands with where it is listed: the Sort, Filter and View menus, the
 * filter chips and the labels of the details; and the symbol of each layout of a view. No hooks, so a part without "use client" may ask
 * for one too.
 */
import {
  Calendar03Icon,
  CheckmarkSquare02Icon,
  CircleArrowDown01Icon,
  DragDropVerticalIcon,
  HashtagIcon,
  KanbanIcon,
  LeftToRightListBulletIcon,
  Link01Icon,
  Loading03Icon,
  StarIcon,
  TableIcon,
  TagsIcon,
  TextAlignLeftIcon,
  TextFontIcon,
  UserIcon,
} from "@hugeicons/core-free-icons";

import type { IconSvgElement } from "@/components/icon/icon";

import type { DatabaseProperty, DatabasePropertyType, DatabaseViewType } from "./types";

/**
 * The symbol of each type of property, as Notion's read: the dashed circle of a status, the
 * chevron of a select, the tags of a multi-select, a face, a calendar, lines of text, a link, a
 * ticked box, a hash, a star.
 */
export const propertyTypeIcons: Record<DatabasePropertyType, IconSvgElement> = {
  status: Loading03Icon,
  select: CircleArrowDown01Icon,
  multiSelect: TagsIcon,
  person: UserIcon,
  date: Calendar03Icon,
  text: TextAlignLeftIcon,
  url: Link01Icon,
  checkbox: CheckmarkSquare02Icon,
  number: HashtagIcon,
  rating: StarIcon,
};

/** The symbol of a record's title, which is no property of its own: „Aa“, as in Notion. */
export const titleIcon: IconSvgElement = TextFontIcon;

/** The symbol of the records' own order in the Sort menu: the handle that changes it. */
export const ownOrderIcon: IconSvgElement = DragDropVerticalIcon;

/** A property's symbol: the one the page gave it (`icon`), or else its type's. */
export function propertyIcon(property: DatabaseProperty): IconSvgElement {
  return property.icon ?? propertyTypeIcons[property.type];
}

/** The symbol each layout of a view brings, where the view names none. */
export const viewIcons: Record<DatabaseViewType, IconSvgElement> = {
  list: LeftToRightListBulletIcon,
  board: KanbanIcon,
  table: TableIcon,
  calendar: Calendar03Icon,
};

/** The layouts in the order they are offered: in „Darstellung“ and in the new-view form. */
export const viewLayouts: readonly DatabaseViewType[] = ["list", "board", "table", "calendar"];
