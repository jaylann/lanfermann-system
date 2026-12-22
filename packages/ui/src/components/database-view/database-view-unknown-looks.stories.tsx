import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useMemo, useState } from "react";

import { DetailPaneLayout, StickyDetailPane } from "@/components/detail-pane/detail-pane";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import { DatabaseViewDetails } from "./database-view-details";
import type { DatabaseTableNarrow } from "./database-view-list";
import type { DatabaseItem, DatabaseProperty, DatabaseViewConfig } from "./types";
import { type UnknownLook, UnknownLookContext } from "./unknown-look";
import { FIGURES, manyPages, PAGE_ITEMS, PAGE_PROPERTIES } from "./unknown-story-data";

// TEMPORARY (#534): the arrangements of an unknown number side by side. Goes with the switch.
const meta = {
  title: "Components/DatabaseViewUnknownLooks",
  tags: ["visual-skip"],
  parameters: { layout: "padded" },
  args: { word: "line", card: "named" },
  argTypes: {
    word: { control: "inline-radio", options: ["line", "near", "cell"] },
    card: { control: "inline-radio", options: ["named", "gathered", "left"] },
  },
} satisfies Meta<UnknownLook>;

export default meta;
type Story = StoryObj<UnknownLook>;

const ALL = FIGURES.map(({ id }) => id);
const FIRST = ALL.slice(0, 6);
const TABLE: DatabaseViewConfig = { id: "t", label: "Seiten", type: "table", shown: ALL };

/** A rate that is not 0 but smaller than its last decimal, beside the real 0 of the next page. */
const ITEMS = PAGE_ITEMS.map((item) =>
  item.id === "obst" ? { ...item, values: { ...item.values, anfragequote: 0.00003 } } : item,
);

function Shown({
  look,
  view = TABLE,
  items: initial = ITEMS,
  properties = PAGE_PROPERTIES,
  narrow = "scroll",
  pane: initialPane,
}: {
  look: UnknownLook;
  view?: DatabaseViewConfig;
  items?: DatabaseItem[];
  properties?: DatabaseProperty[];
  narrow?: DatabaseTableNarrow;
  /** The record whose pane stands open; `null` for none yet, and none at all without it. */
  pane?: string | null;
}) {
  const [items, setItems] = useState(initial);
  const [pane, setPane] = useState(initialPane ?? null);
  const content = <DatabaseViewContent tableNarrow={narrow} />;
  return (
    <UnknownLookContext value={look}>
      <DatabaseView
        aria-label="Seiten"
        properties={properties}
        items={items}
        onItemsChange={(next) => setItems(next)}
        views={[view]}
        can={{ create: false, rename: false, duplicate: false, delete: false, reorder: false }}
        onOpen={setPane}
      >
        {initialPane === undefined ? (
          content
        ) : (
          <DetailPaneLayout
            open={pane !== null}
            onOpenChange={(open) => {
              if (!open) setPane(null);
            }}
          >
            {content}
            <StickyDetailPane label="Seite" padded>
              {pane !== null && <DatabaseViewDetails id={pane} />}
            </StickyDetailPane>
          </DetailPaneLayout>
        )}
      </DatabaseView>
    </UnknownLookContext>
  );
}

/** 14 figures of many pages, a third of them unknown at random: the most there can be to see. */
export const Many: Story = {
  render: function Many(look) {
    return <Shown look={look} items={useMemo(() => manyPages(60), [])} />;
  },
};

/** The same with one in twenty unknown. */
export const Few: Story = {
  render: function Few(look) {
    return <Shown look={look} items={useMemo(() => manyPages(60, 0.05), [])} />;
  },
};

/** Eight pages as they are: whole rows and rates missing, real zeros, one below 0,01 %, an empty row. */
export const Pages: Story = {
  render: (look) => <Shown look={look} view={{ ...TABLE, shown: FIRST }} narrow="hide" />,
};

const LONG = PAGE_PROPERTIES.map((property): DatabaseProperty =>
  property.type === "number" && property.id !== "klicks"
    ? {
        ...property,
        unknown: (item) => {
          const known = PAGE_PROPERTIES.find(({ id }) => id === property.id);
          const said = known?.type === "number" ? known.unknown?.(item) : null;
          return said ? { ...said, word: "nicht auswertbar" } : null;
        },
      }
    : property,
);

/** A long word: in columns as wide as it takes, and in the narrowest a column can be pulled to. */
export const LongWord: Story = {
  render: (look) => (
    <div className="flex flex-col gap-10">
      <Shown look={look} properties={LONG} view={{ ...TABLE, shown: FIRST }} />
      <Shown
        look={look}
        properties={LONG}
        view={{
          ...TABLE,
          shown: FIRST,
          widths: Object.fromEntries(
            FIRST.filter((id) => id !== "klickrate").map((id) => [id, 80]),
          ),
        }}
      />
    </div>
  ),
};

export const Grouped: Story = {
  render: (look) => (
    <Shown look={look} view={{ ...TABLE, shown: FIRST, groupBy: "bereich" }} narrow="hide" />
  ),
};

export const List: Story = {
  render: (look) => (
    <Shown look={look} view={{ ...TABLE, type: "list", shown: FIRST.slice(0, 5) }} />
  ),
};

export const Board: Story = {
  render: (look) => (
    <Shown look={look} view={{ ...TABLE, type: "board", groupBy: "bereich", shown: FIRST }} />
  ),
};

export const Details: Story = {
  render: (look) => (
    <Shown look={look} view={{ ...TABLE, shown: FIRST }} narrow="hide" pane="team" />
  ),
};

/** A phone: the table, and a tap opens the page with its reasons. */
export const Tapped: Story = {
  render: (look) => (
    <Shown
      look={look}
      view={{ ...TABLE, shown: ["anfragequote", "klicks"] }}
      narrow="hide"
      pane={null}
    />
  ),
};

const EDITED = PAGE_PROPERTIES.map((property) => ({ ...property, readOnly: false }));

/** Figures people fill in: the word is the key that changes the value. */
export const Editable: Story = {
  render: (look) => (
    <Shown
      look={look}
      properties={EDITED}
      view={{ ...TABLE, shown: FIRST }}
      narrow="hide"
      pane="schnitt"
    />
  ),
};

const Named = ({ name, children }: { name: string; children: ReactNode }) => (
  <section className="flex min-w-0 flex-col gap-3">
    <h2 className="text-lg font-semibold text-fg">{name}</h2>
    {children}
  </section>
);

const WORDS = [
  ["A  Punktlinie: das Wort über der Linie", "line"],
  ["B  Kursiv: die Linie kommt mit dem Zeiger", "near"],
  ["C  Fläche: die ganze Zelle ist getönt", "cell"],
] as const;

/** The three words, one table under the other. */
export const WordsSideBySide: Story = {
  render: function WordsSideBySide({ card }) {
    const items = useMemo(() => [...ITEMS.slice(1, 7), ...manyPages(4)], []);
    return (
      <div className="flex flex-col gap-10">
        {WORDS.map(([name, word]) => (
          <Named key={word} name={name}>
            <Shown look={{ word, card }} items={items} />
          </Named>
        ))}
      </div>
    );
  },
};

const CARDS = [
  ["1  Mit Namen, an seinem Platz", "named"],
  ["2  Gesammelt am Ende", "gathered"],
  ["3  Weggelassen", "left"],
] as const;

/** The pages of one part of the site, so that a board is one column. */
const ONE_COLUMN = PAGE_PROPERTIES.map((property): DatabaseProperty =>
  "options" in property
    ? { ...property, options: property.options.filter(({ id }) => id === "ratgeber") }
    : property,
);

/** The three cards side by side, the same two pages in each. */
export const CardsSideBySide: Story = {
  render: ({ word }) => (
    <div className="flex gap-6">
      {CARDS.map(([name, card]) => (
        <Named key={card} name={name}>
          <Shown
            look={{ word, card }}
            properties={ONE_COLUMN}
            items={ITEMS.filter(({ id }) =>
              ["schnitt", "boden", "giessen", "neu"].includes(id),
            ).map((item) => ({ ...item, values: { ...item.values, bereich: "ratgeber" } }))}
            view={{
              ...TABLE,
              type: "board",
              groupBy: "bereich",
              shown: FIRST,
            }}
          />
        </Named>
      ))}
    </div>
  ),
};
