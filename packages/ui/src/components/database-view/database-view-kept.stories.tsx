import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { LocaleProvider } from "@/locale/locale";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import {
  DatabaseViewFilter,
  DatabaseViewOptions,
  DatabaseViewSearch,
  DatabaseViewToolbar,
  DatabaseViewToolbarSpacer,
} from "./database-view-toolbar";
import { HUMIDITY, ROOM_ITEMS } from "./story-bands";
import type { DatabaseItem, DatabaseNumberProperty, DatabaseViewConfig } from "./types";

// A view that is kept and opened again: in another language, or once the page has reworded what it
// says of a number nobody knows.
const meta = {
  title: "Components/DatabaseViewKept",
  parameters: { layout: "padded", visual: { viewport: { width: 860, height: 560 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type Language = "de" | "en";

const WORDS = {
  de: {
    label: "Luftfeuchte",
    bands: { gut: "Gut", grenzwertig: "Grenzwertig", schlecht: "Schlecht" },
    wenige: { word: "zu wenige", reason: "Weniger als drei Messungen" },
    ausfall: { word: "k. A.", reason: "Der Fühler ist ausgefallen" },
  },
  en: {
    label: "Humidity",
    bands: { gut: "Good", grenzwertig: "Borderline", schlecht: "Poor" },
    wenige: { word: "too few", reason: "Fewer than three readings" },
    ausfall: { word: "n/a", reason: "The sensor has failed" },
  },
};
const IDS = { wenige: "few", ausfall: "none-yet" };

/** The humidity as a page in one language says it. `ids`: what stands in the key, or the word. */
const humidity = (language: Language, ids: boolean): DatabaseNumberProperty => ({
  ...HUMIDITY,
  label: WORDS[language].label,
  hint: undefined,
  bands: HUMIDITY.bands?.map((band) => ({
    ...band,
    label: WORDS[language].bands[band.id as "gut"],
  })),
  unknown: ({ values }) => {
    const why = values.grund;
    if (why !== "wenige" && why !== "ausfall") return null;
    return { ...(ids && { id: IDS[why] }), ...WORDS[language][why] };
  },
});

const PROPERTIES = {
  de: [humidity("de", true)],
  en: [humidity("en", true)],
  before: [humidity("de", false)],
};

const PAGES = { before: "Deutsch, früher", de: "Deutsch", en: "Englisch" };

const ARRIVE = "Räume laden";

type DemoProps = {
  name?: string;
  first?: Partial<DatabaseViewConfig>;
  items?: readonly DatabaseItem[];
  /** What the page is at first: German, English, or German from before the words had ids. */
  page?: keyof typeof PROPERTIES;
  /** With the keys that turn the page into another language. */
  turns?: boolean;
  /** Its rooms are on their way, until a key brings them. */
  waits?: boolean;
  onView?: (view: DatabaseViewConfig) => void;
};

function Demo({
  name = "Räume",
  first,
  items = ROOM_ITEMS,
  page: at = "de",
  turns,
  waits,
  onView,
}: DemoProps) {
  const [loading, setLoading] = useState(waits);
  const [page, setPage] = useState(at);
  const [views, setViews] = useState<readonly DatabaseViewConfig[]>([
    { id: "raeume", label: "Räume", type: "list", ...first },
  ]);
  return (
    <LocaleProvider locale={page === "en" ? "en" : "de"}>
      <div className="flex flex-col gap-4">
        {turns && (
          <div className="flex gap-2">
            {(["before", "de", "en"] as const).map((next) => (
              <Button key={next} onClick={() => setPage(next)}>
                {PAGES[next]}
              </Button>
            ))}
          </div>
        )}
        {waits && <Button onClick={() => setLoading(false)}>{ARRIVE}</Button>}
        <DatabaseView
          aria-label={name}
          loading={loading}
          properties={PROPERTIES[page]}
          items={loading ? [] : [...items]}
          views={[...views]}
          onViewsChange={(next) => {
            setViews(next);
            onView?.(next[0]!);
          }}
        >
          <DatabaseViewToolbar>
            <DatabaseViewToolbarSpacer />
            <DatabaseViewFilter />
            <DatabaseViewOptions />
            <DatabaseViewSearch />
          </DatabaseViewToolbar>
          <DatabaseViewContent />
        </DatabaseView>
      </div>
    </LocaleProvider>
  );
}

const kept: Partial<DatabaseViewConfig> = {
  groupBy: "feuchte",
  filters: [{ property: "feuchte", values: ["gut", "unknown:few", "unknown:none-yet"] }],
  hiddenGroups: ["unknown:few"],
};

/** Grouped and filtered on a German page, one of its groups hidden. */
export const KeptInGerman: Story = { render: () => <Demo first={kept} /> };

/** The same view on the English page: the same records, the chip and the groups in its words. */
export const OpenedInEnglish: Story = { render: () => <Demo first={kept} page="en" /> };

const body = within(document.body);
// On its way to a submenu a pointer passes over nothing that takes it; the test's jumps there.
const user = userEvent.setup({ pointerEventsCheck: 0 });
const titlesIn = (root: HTMLElement) =>
  [...root.querySelectorAll('[data-slot="database-view-title"]')].map((title) => title.textContent);
const headsIn = (root: HTMLElement) =>
  within(root)
    .getAllByRole("rowgroup")
    .flatMap((group) => group.getAttribute("aria-label") ?? []);
const closed = async () => {
  await user.keyboard("{Escape}{Escape}");
  await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
};
/** The entries of the humidity's filter, those that are ticked with a tick. */
async function offered(root: HTMLElement) {
  await user.click(within(root).getByRole("button", { name: /^Filter/ }));
  await user.click(await body.findByRole("menuitem", { name: /^(Luftfeuchte|Humidity)/ }));
  await waitFor(() => expect(body.getAllByRole("menuitemcheckbox").length).toBeGreaterThan(0));
  return body
    .getAllByRole("menuitemcheckbox")
    .map((entry) => `${entry.ariaChecked === "true" ? "✓ " : ""}${entry.textContent}`);
}
const turnTo = (root: HTMLElement, page: keyof typeof PAGES) =>
  user.click(within(root).getByRole("button", { name: PAGES[page] }));

const onView = fn<(view: DatabaseViewConfig) => void>();
const heard = { beforeEach: () => void onView.mockClear() };

const FAILED = "Glockenspielturm";
const FEW = ["Flötendepot", "Notenarchiv"];
/** The hidden groups that „Ansicht“ lists; pressed, one is shown again. */
async function hiddenIn(root: HTMLElement) {
  await user.click(within(root).getByRole("button", { name: /^(Ansicht|View)$/ }));
  const group = await body.findByRole("group", { name: /^(Ausgeblendete Gruppen|Hidden groups)$/ });
  return within(group).getAllByRole("menuitemcheckbox");
}
const applied = (root: HTMLElement) =>
  root.querySelector('[data-slot="chip"]')?.textContent.replace(/\s+/g, " ");

/**
 * A filter and a hidden group made on the German page mean the same on the English one, since what
 * is kept is the word's `id`: the same records, under the English words.
 */
export const InTheOtherLanguage: Story = {
  ...heard,
  render: () => <Demo turns first={{ groupBy: "feuchte" }} onView={onView} />,
  play: async ({ canvas, canvasElement, step }) => {
    await step("made in German", async () => {
      await offered(canvasElement);
      await user.click(body.getByRole("menuitemcheckbox", { name: "k. A." }));
      await user.click(body.getByRole("menuitemcheckbox", { name: "zu wenige" }));
      await closed();
      await waitFor(() => expect(headsIn(canvasElement)).toEqual(["k. A.", "zu wenige"]));
      const few = canvas.getByRole("rowgroup", { name: "zu wenige" });
      await user.click(within(few).getAllByRole("button", { name: "Weitere Aktionen" })[0]!);
      await user.click(await body.findByRole("menuitem", { name: "Gruppe ausblenden" }));
      await waitFor(() => expect(headsIn(canvasElement)).toEqual(["k. A."]));
      await expect(onView.mock.lastCall?.[0]).toMatchObject({
        filters: [{ property: "feuchte", values: ["unknown:none-yet", "unknown:few"] }],
        hiddenGroups: ["unknown:few"],
      });
    });
    await step("opened in English", async () => {
      await turnTo(canvasElement, "en");
      await waitFor(() => expect(headsIn(canvasElement)).toEqual(["n/a"]));
      await expect(titlesIn(canvasElement)).toEqual([FAILED]);
      await expect(applied(canvasElement)).toBe("Humidity: n/a, too few");
      await expect(await offered(canvasElement)).toEqual([
        ...["Good", "Borderline", "Poor", "✓ n/a", "✓ too few", "Not set"],
      ]);
      await closed();
    });
    await step("and its hidden group shown again", async () => {
      const [few, ...more] = await hiddenIn(canvasElement);
      await expect(more).toHaveLength(0);
      await expect(few).toHaveTextContent("too few2");
      await user.click(few!);
      await waitFor(() => expect(headsIn(canvasElement)).toEqual(["n/a", "too few"]));
      await expect(titlesIn(canvasElement)).toEqual([FAILED, ...FEW]);
      await expect(onView.mock.lastCall?.[0].hiddenGroups).toEqual([]);
      await closed();
    });
  },
};

/**
 * A view kept by the words, before they had an `id`, still finds and hides what it did, on the page
 * in its language. With the first change it is kept by the `id`.
 */
export const KeptBeforeTheIds: Story = {
  ...heard,
  render: () => (
    <Demo
      turns
      page="before"
      onView={onView}
      first={{
        groupBy: "feuchte",
        filters: [{ property: "feuchte", values: ["unknown:k. A.", "unknown:zu wenige"] }],
        hiddenGroups: ["unknown:zu wenige"],
      }}
    />
  ),
  play: async ({ canvasElement, step }) => {
    for (const page of ["before", "de"] as const)
      await step(PAGES[page], async () => {
        await turnTo(canvasElement, page);
        await expect(headsIn(canvasElement)).toEqual(["k. A."]);
        await expect(titlesIn(canvasElement)).toEqual([FAILED]);
        await expect(applied(canvasElement)).toBe("Luftfeuchte: k. A., zu wenige");
      });
    await step(
      "each word stands once in the filter, and one taken away leaves the id",
      async () => {
        await expect(await offered(canvasElement)).toEqual([
          ...["Gut", "Grenzwertig", "Schlecht", "✓ k. A.", "✓ zu wenige", "Ohne Angabe"],
        ]);
        await user.click(body.getByRole("menuitemcheckbox", { name: "zu wenige" }));
        await closed();
        await expect(onView.mock.lastCall?.[0].filters).toEqual([
          { property: "feuchte", values: ["unknown:none-yet"] },
        ]);
      },
    );
    await step("the group hidden by its word comes back", async () => {
      const [few] = await hiddenIn(canvasElement);
      // None in sight has it any more: the filter leaves them out, and its word is still known.
      await expect(few).toHaveTextContent("zu wenige0");
      await user.click(few!);
      await waitFor(() => expect(onView.mock.lastCall?.[0].hiddenGroups).toEqual([]));
      await closed();
    });
  },
};

/** A view that holds a word and the `id` it got since, from two of its changes, says it once. */
export const KeptByBoth: Story = {
  render: () => (
    <Demo
      first={{ filters: [{ property: "feuchte", values: ["unknown:zu wenige", "unknown:few"] }] }}
    />
  ),
  play: async ({ canvasElement }) => {
    await expect(applied(canvasElement)).toBe("Luftfeuchte: zu wenige");
    await expect(titlesIn(canvasElement)).toEqual(FEW);
  },
};

/**
 * While the rooms load nobody can say yet what an `id` is called: the chip names the others, or the
 * property alone, and no menu has an entry for it. In a list that stays empty the `id` stands there.
 */
export const WhileItLoads: Story = {
  render: () => (
    <div className="flex flex-col gap-10">
      <Demo waits name="Räume" first={kept} />
      <Demo
        name="Leer"
        items={[]}
        first={{ filters: [{ property: "feuchte", values: ["unknown:none-yet"] }] }}
      />
      <Demo
        waits
        name="Nur Wörter"
        first={{ filters: [{ property: "feuchte", values: ["unknown:none-yet"] }] }}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const region = (name: string) => canvas.getByRole("region", { name });
    const rooms = region("Räume");
    await step("on their way", async () => {
      await expect(applied(rooms)).toBe("Luftfeuchte: Gut");
      await expect(applied(region("Nur Wörter"))).toBe("Luftfeuchte");
      await expect(canvasElement).not.toHaveTextContent("few");
      await expect(await offered(rooms)).toEqual(["✓ Gut", "Grenzwertig", "Schlecht"]);
      await closed();
      await user.click(within(rooms).getByRole("button", { name: "Ansicht" }));
      await body.findByRole("menu");
      await expect(body.queryByRole("group", { name: "Ausgeblendete Gruppen" })).toBeNull();
      await closed();
    });
    await step("there", async () => {
      for (const key of canvas.getAllByRole("button", { name: ARRIVE })) await user.click(key);
      await expect(applied(rooms)).toBe("Luftfeuchte: Gut, zu wenige, k. A.");
      await expect(applied(region("Nur Wörter"))).toBe("Luftfeuchte: k. A.");
      await expect((await hiddenIn(rooms))[0]).toHaveTextContent("zu wenige2");
      await closed();
    });
    await step("a list with nothing in it", async () => {
      await expect(applied(region("Leer"))).toBe("Luftfeuchte: none-yet");
    });
  },
};

const without = (...ids: string[]) => ROOM_ITEMS.filter(({ id }) => !ids.includes(id));

/**
 * „Ohne Angabe“ is in the filter while a room is empty without a word, or where the view asks for it
 * already. Where each empty one has a word it would find the same rooms a second time.
 */
export const WhatIsOffered: Story = {
  render: () => (
    <div className="flex flex-col gap-10">
      <Demo name="Einige" />
      <Demo name="Alle" items={without("r9")} />
      <Demo name="Keines" items={without("r4", "r7", "r10")} />
      <Demo
        name="Gefragt"
        items={without("r9")}
        first={{ filters: [{ property: "feuchte", values: [null] }] }}
      />
    </div>
  ),
  play: async ({ canvas, step }) => {
    const bands = ["Gut", "Grenzwertig", "Schlecht"];
    for (const [name, entries] of [
      ["Einige", [...bands, "k. A.", "zu wenige", "Ohne Angabe"]],
      ["Alle", [...bands, "k. A.", "zu wenige"]],
      ["Keines", [...bands, "Ohne Angabe"]],
      ["Gefragt", [...bands, "k. A.", "zu wenige", "✓ Ohne Angabe"]],
    ] as const)
      await step(name, async () => {
        await expect(await offered(canvas.getByRole("region", { name }))).toEqual(entries);
        await closed();
      });
    await step("asked for, it finds every empty one, with a word too", async () => {
      const asked = canvas.getByRole("region", { name: "Gefragt" });
      await expect(titlesIn(asked)).toEqual([FEW[0], FAILED, FEW[1]]);
    });
  },
};
