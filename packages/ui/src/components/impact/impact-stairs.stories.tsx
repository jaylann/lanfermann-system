import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/card/card";

import type { ImpactActive } from "./impact";
import { ImpactFan } from "./impact-fan";
import { ImpactStairs, type ImpactStairsProps } from "./impact-stairs";
import { years } from "./story-data";
import { Reached } from "./story-reached";

/** The chip of an event, by its name; shown at the width there is. */
const keyOf = (year: (typeof years)[keyof typeof years], label?: string) =>
  year.events.findIndex((event) => event.label === label && event.result === "moved");
const chip = (key: number) => `[data-event="${key}"] [data-slot="impact-chip"] > *`;
const television = "Regionalfernsehen: Ein Morgen in der Rösterei";

const meta = {
  title: "Components/ImpactStairs",
  component: ImpactStairs,
  args: {
    ...years.year,
    label: "Einnahmen pro Tag",
    format: { style: "currency", currency: "EUR", maximumFractionDigits: 0 },
    timeZone: "UTC",
  },
  decorators: [
    (Story) => (
      <Card>
        <CardHeader>
          <CardTitle>Was die Einnahmen bewegt hat</CardTitle>
        </CardHeader>
        <CardContent>
          <Story />
        </CardContent>
      </Card>
    ),
  ],
  parameters: { layout: "padded", visual: { viewport: { width: 1240, height: 600 } } },
} satisfies Meta<typeof ImpactStairs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A year: seven things moved the figure, and most did nothing. */
export const Default: Story = {
  parameters: {
    visual: {
      viewport: { width: 1240, height: 600 },
      target: chip(keyOf(years.year, television)),
      motion: [
        { name: "read", hover: chip(keyOf(years.year, television)) },
        { name: "notch", hover: '[data-slot="impact-band"]' },
        { name: "open", click: '[data-slot="impact-others-trigger"]' },
      ],
    },
  },
};

/** A hundred more: words for what brought the most, a chip for each of the others. */
export const Many: Story = { args: years.many };

/**
 * Right after its highest step it falls once more, beside the sum: the words of that fall stand over the
 * stair, which has the room for them.
 */
export const AfterTheTop: Story = {
  args: years.topped,
  parameters: { visual: { viewport: { width: 1240, height: 660 } } },
};

/** Fifteen steps, of which half have words: a line says how many have none, and what they came to. */
export const Fifteen: Story = {
  args: years.fifteen,
  parameters: {
    visual: {
      viewport: { width: 1240, height: 660 },
      motion: [{ name: "open", click: '[data-slot="impact-bare-trigger"]' }],
    },
  },
};

/** The line opens the steps it counts. */
export const FifteenOpen: Story = {
  name: "Fifteen, open",
  args: years.fifteen,
  parameters: { visual: { viewport: { width: 1240, height: 1080 } } },
  render: (args) => {
    const open = (box: HTMLDivElement | null) =>
      box?.querySelector<HTMLElement>('[data-slot="impact-bare-trigger"]')?.click();
    return (
      <div ref={open}>
        <ImpactStairs {...args} />
      </div>
    );
  },
};

/** What each brought on its own day alone: steps as steep as a wall, some of them low. */
export const Days: Story = { args: years.days };

/** What cost something hangs from the line of the usual, and what did nothing stands on it. */
export const Falls: Story = { args: years.falls };

/** Nothing of it moved the figure: then that is all there is to draw. */
export const Still: Story = {
  args: years.still,
  parameters: { visual: { viewport: { width: 1240, height: 260 } } },
};

/** One thing was done. A sum of one is not written twice. */
export const One: Story = {
  args: years.one,
  parameters: { visual: { viewport: { width: 1240, height: 460 } } },
};

/** Nothing was done at all. */
export const None: Story = {
  args: years.none,
  parameters: { visual: { viewport: { width: 1240, height: 240 } } },
};

/** What the last one brings is still growing. */
export const Incomplete: Story = { args: years.growing };

/** Figures hidden: what was more than what stays, and nothing of how much. */
export const Masked: Story = { args: { masked: true } };

/** The signs hidden as well: no amount says which way it went, and the sum only that it is one. */
export const MaskedWhole: Story = {
  name: "Masked, signs too",
  args: { masked: true, maskSign: true },
};

/** Its own words, for a page that calls them something else. */
export const Words: Story = {
  args: {
    ...years.fifteen,
    words: {
      answer: (moved, events) => `${moved} von ${events} Maßnahmen haben den Umsatz bewegt.`,
      together: () => "gegenüber einem Jahr ohne Maßnahmen",
      usual: "ohne Maßnahme",
      nothingNoted: "Ohne Eintrag",
      others: () => "weitere Maßnahmen",
    },
  },
  parameters: { visual: { viewport: { width: 1240, height: 660 } } },
};

/** For a page that keeps to one hue. */
export const Accent: Story = { args: { colors: "accent" } };

/** In a column beside another: the words are a list there. */
export const Column: Story = { parameters: { visual: { viewport: { width: 700, height: 920 } } } };

export const Phone: Story = { parameters: { visual: { viewport: { width: 390, height: 1080 } } } };

export const PhoneMany: Story = {
  name: "Phone, many",
  args: years.many,
  parameters: { visual: { viewport: { width: 390, height: 2160 } } },
};

/** One that has no room for words, pointed at: its sheet says what it was. */
export const Read: Story = {
  args: years.many,
  decorators: [
    (Story) => (
      <Reached
        mark={chip(
          years.many.events.findIndex(
            ({ at, result }) => at === "2026-10-04" && result === "moved",
          ),
        )}
      >
        <Story />
      </Reached>
    ),
  ],
};

/** One with a short name beside it, pointed at: only its whole name is said, over its step. */
export const ReadName: Story = {
  name: "Read, a name",
  decorators: [
    (Story) => (
      <Reached mark={chip(keyOf(years.year, television))}>
        <Story />
      </Reached>
    ),
  ],
};

/** On a stair that falls the sheet stands under its step, where the stair leaves room. */
export const ReadFall: Story = {
  name: "Read, a fall",
  args: years.falls,
  decorators: [
    (Story) => (
      <Reached mark={chip(keyOf(years.falls, "Preise für alle Röstungen um 9\u202f% erhöht"))}>
        <Story />
      </Reached>
    ),
  ],
};

/** A day without an effect, pointed at. */
export const ReadNotch: Story = {
  name: "Read, a notch",
  decorators: [
    (Story) => (
      <Reached mark="[data-notch]">
        <Story />
      </Reached>
    ),
  ],
};

/** One is open beside the figure: its mark is lit, and the others stay as they are. */
export const Active: Story = {
  args: { active: String(keyOf(years.year, television)) },
};

/** Its others, open in their place. */
export const Open: Story = {
  parameters: { visual: { viewport: { width: 1240, height: 1140 } } },
  render: (args) => {
    const open = (box: HTMLDivElement | null) =>
      box?.querySelector<HTMLElement>('[aria-expanded="false"]')?.click();
    return (
      <div ref={open}>
        <ImpactStairs {...args} />
      </div>
    );
  },
};

// --- how it is read, as tests -------------------------------------------------------------------

const plotOf = (root: HTMLElement) => root.querySelector<HTMLElement>('[data-slot="impact-plot"]')!;
const sheetOf = (root: HTMLElement) =>
  [...root.querySelectorAll('[data-shown] [data-slot="chart-readout"]')]
    // Of its sheet and that of its whole name one is shown.
    .find((own) => own.checkVisibility())
    ?.textContent.replace(/[\u00a0\u202f]/g, " ") ?? "";
const litOf = (root: HTMLElement) =>
  [...plotOf(root).querySelectorAll<HTMLElement>("[data-lit]")].map(({ dataset }) =>
    Number(dataset.mark),
  );

/** The arrows go from step to step, Enter follows the link of the one that is read. */
export const Keyboard: Story = {
  args: { onEventClick: fn((_, click: { preventDefault: () => void }) => click.preventDefault()) },
  play: async ({ args, canvasElement, step }) => {
    const said = () =>
      canvasElement
        .querySelector('[aria-live="polite"]')!
        .textContent.replace(/\u202f|\u00a0/g, " ");
    const user = userEvent.setup();

    await step("It is one stop of the keyboard, and its others are the next", async () => {
      await user.tab();
      await expect(plotOf(canvasElement)).toHaveFocus();
      await user.tab();
      await expect(
        canvasElement.querySelector('[data-slot="impact-others-trigger"]'),
      ).toHaveFocus();
      await user.tab({ shift: true });
    });

    await step("The arrows read one after the other, in the order of the days", async () => {
      await user.keyboard("{ArrowRight}");
      await expect(said()).toBe(
        "Online-Shop mit Versand am selben Tag eröffnet, 3. bis 16. Feb.: +2.016 €",
      );
      await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}");
      await expect(said()).toBe(
        "Versand erst ab 45 € kostenlos statt ab 25 €, 2. bis 11. Juli: −381 €",
      );
      await waitFor(() =>
        expect(litOf(canvasElement)).toEqual([
          keyOf(years.year, "Versand erst ab 45\u202f€ kostenlos statt ab 25\u202f€"),
        ]),
      );
      await user.keyboard("{ArrowRight}");
      await expect(said()).toBe("Nichts vermerkt, 29. bis 31. Aug.: +172 €");
      await user.keyboard("{Home}{ArrowLeft}");
      await expect(said()).toContain("Online-Shop");
    });

    await step("Enter opens what it leads to, once", async () => {
      await user.keyboard("{Enter}");
      await expect(args.onEventClick).toHaveBeenCalledTimes(1);
      await expect(args.onEventClick).toHaveBeenLastCalledWith(
        expect.objectContaining({ href: "#shop" }),
        expect.anything(),
      );
    });

    await step("With a key held it asks for a new tab, which is the browser's", async () => {
      const shop = keyOf(years.year, "Online-Shop mit Versand am selben Tag eröffnet");
      const link = canvasElement.querySelector(`[data-event="${shop}"] a[href]`)!;
      let held: boolean | undefined;
      const follow = (click: Event) => {
        held = (click as MouseEvent).metaKey;
        click.preventDefault();
      };
      link.addEventListener("click", follow, { once: true });
      await user.keyboard("{Meta>}{Enter}{/Meta}");
      await expect(held).toBe(true);
      await expect(args.onEventClick).toHaveBeenCalledTimes(1);
    });

    await step("Escape lets go of it", async () => {
      await user.keyboard("{Escape}");
      await waitFor(() => expect(litOf(canvasElement)).toEqual([]));
    });
  },
};

const at = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { clientX: left + width / 2, clientY: top + height / 2 };
};
const send = (target: Element, type: string, how: PointerEventInit) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, ...how }),
  );

/** A chip, a step, its words and a notch each say what they stand for. */
export const Pointer: Story = {
  args: { onEventClick: fn((_, click: { preventDefault: () => void }) => click.preventDefault()) },
  play: async ({ args, canvasElement, step }) => {
    const key = keyOf(years.year, television);
    const move = (target: Element) => {
      send(target, "pointermove", { ...at(target), pointerType: "mouse" });
    };

    await step("A chip says the whole name where a short one stands beside it", async () => {
      move(canvasElement.querySelector(chip(key))!);
      await waitFor(() => expect(sheetOf(canvasElement)).toBe(television));
      await expect(litOf(canvasElement)).toEqual([key]);
    });

    await step("A step is read as its chip is", async () => {
      const shape = canvasElement.querySelector(`path[data-event="${keyOf(years.year)}"]`)!;
      move(shape);
      await waitFor(() => expect(litOf(canvasElement)).toEqual([keyOf(years.year)]));
    });

    await step("A notch says what happened that day, and that nothing came of it", async () => {
      const notch = [...canvasElement.querySelectorAll("[data-notch]")].find((own) =>
        own.checkVisibility({ visibilityProperty: true }),
      )!;
      move(notch);
      await waitFor(() =>
        expect(sheetOf(canvasElement)).toBe(
          "12. Jan.Rechnungen kommen jetzt als PDF mit der Bestätigung · zu wenig Daten",
        ),
      );
    });

    await step("A press on a chip follows its link", async () => {
      const target = canvasElement.querySelector<HTMLElement>(chip(key))!;
      target.click();
      await expect(args.onEventClick).toHaveBeenCalledTimes(1);
    });

    await step("Beside it nothing is read", async () => {
      send(plotOf(canvasElement), "pointerout", {
        pointerType: "mouse",
        relatedTarget: document.body,
      });
      await waitFor(() => expect(sheetOf(canvasElement)).toBe(""));
    });
  },
};

/** A finger reads a chip with its first press, and follows its link with the second. */
export const Touch: Story = {
  args: { onEventClick: fn((_, click: { preventDefault: () => void }) => click.preventDefault()) },
  play: async ({ args, canvasElement, step }) => {
    const key = keyOf(years.year, television);
    const target = canvasElement.querySelector<HTMLElement>(chip(key))!;
    const press = async () => {
      const how = { ...at(target), pointerType: "touch" };
      send(target, "pointerdown", how);
      await new Promise(requestAnimationFrame);
      send(target, "pointerup", how);
      send(target, "pointerout", { ...how, relatedTarget: document.body });
      target.click();
      await new Promise(requestAnimationFrame);
    };

    await step("The first press says what it was", async () => {
      await press();
      await waitFor(() => expect(sheetOf(canvasElement)).toContain(television));
      await expect(args.onEventClick).not.toHaveBeenCalled();
    });

    await step("The second one follows it", async () => {
      await press();
      await expect(args.onEventClick).toHaveBeenCalledTimes(1);
    });

    await step("A press beside the drawing lets go", async () => {
      send(document.body, "pointerdown", { pointerType: "touch" });
      await waitFor(() => expect(litOf(canvasElement)).toEqual([]));
    });
  },
};

/** What the page is told: which event is read, by its own key, and null when none is any longer. */
export const Told: Story = {
  args: { onActiveChange: fn() },
  render: function Told({ events, ...args }) {
    const [all, setAll] = useState(true);
    const keyed = events.map((event, at) => ({ ...event, key: `e${at}` }));
    return (
      <>
        <button type="button" onClick={() => setAll(false)}>
          Fernsehen streichen
        </button>
        <ImpactStairs
          {...args}
          events={all ? keyed : keyed.filter(({ label }) => label !== television)}
        />
      </>
    );
  },
  play: async ({ args, canvas, canvasElement, step }) => {
    const { events } = years.year;
    const key = keyOf(years.year, television);
    const told = () =>
      (args.onActiveChange as unknown as ReturnType<typeof fn>).mock.calls.map(
        ([active]) => (active as ImpactActive | null)?.key ?? null,
      );
    const user = userEvent.setup();
    const move = (target: Element) =>
      send(target, "pointermove", { ...at(target), pointerType: "mouse" });
    const leave = () =>
      send(plotOf(canvasElement), "pointerout", {
        pointerType: "mouse",
        relatedTarget: document.body,
      });

    await step("The pointer: once for each it comes to, and once when it leaves", async () => {
      const target = canvasElement.querySelector(chip(key))!;
      move(target);
      await waitFor(() => expect(told()).toEqual([`e${key}`]));
      move(target);
      leave();
      await waitFor(() => expect(told()).toEqual([`e${key}`, null]));
      await expect(args.onActiveChange).toHaveBeenCalledWith(
        expect.objectContaining({ event: { ...events[key]!, key: `e${key}` } }),
      );
    });

    await step("A notch says all that happened on its day", async () => {
      const notch = [...canvasElement.querySelectorAll("[data-notch]")].find((own) =>
        own.checkVisibility({ visibilityProperty: true }),
      )!;
      move(notch);
      await waitFor(() =>
        expect(args.onActiveChange).toHaveBeenLastCalledWith(
          expect.objectContaining({ key: "e0", events: [{ ...events[0]!, key: "e0" }] }),
        ),
      );
      leave();
      await waitFor(() => expect(told().at(-1)).toBeNull());
    });

    await step("The keys, and Escape", async () => {
      const before = told().length;
      await user.click(canvas.getByRole("group"));
      plotOf(canvasElement).focus();
      await user.keyboard("{ArrowRight}{ArrowRight}{ArrowLeft}{ArrowLeft}{Escape}");
      const [shop, roasts] = ["shop", "roestungen"].map(
        (href) => `e${events.findIndex((event) => event.href === `#${href}`)}`,
      );
      await waitFor(() => expect(told().at(-1)).toBeNull());
      // The first arrow back leads to the first one, the second nowhere: nobody is told twice.
      await expect(told().slice(before)).toEqual([shop, roasts, shop, null]);
    });

    await step("A finger, until it presses somewhere else", async () => {
      const target = canvasElement.querySelector(chip(key))!;
      send(target, "pointerdown", { ...at(target), pointerType: "touch" });
      send(target, "pointerout", { pointerType: "touch", relatedTarget: document.body });
      await waitFor(() => expect(told().at(-1)).toBe(`e${key}`));
      send(document.body, "pointerdown", { pointerType: "touch" });
      await waitFor(() => expect(told().at(-1)).toBeNull());
    });

    await step("One that goes while it is read", async () => {
      const target = canvasElement.querySelector(chip(key))!;
      move(target);
      await waitFor(() => expect(told().at(-1)).toBe(`e${key}`));
      canvas.getByRole("button", { name: "Fernsehen streichen" }).click();
      await waitFor(() => expect(told().at(-1)).toBeNull());
    });
  },
};

/**
 * A row of the list, where the drawing has no room for words: a tap reads it until a finger presses
 * somewhere else, and a scroll that starts on it reads nothing.
 */
export const TouchRows: Story = {
  args: { onActiveChange: fn() },
  render: (args) => (
    <div style={{ width: 340 }}>
      <ImpactStairs {...args} />
      <p>Daneben</p>
    </div>
  ),
  play: async ({ args, canvas, canvasElement, step }) => {
    const keys = [television, "Wochenzeitung: Acht Adventskalender mit Kaffee"].map((label) =>
      keyOf(years.year, label),
    );
    const told = () =>
      (args.onActiveChange as unknown as ReturnType<typeof fn>).mock.calls.map(
        ([active]) => (active as ImpactActive | null)?.key ?? null,
      );
    const [first, second] = [television, "Wochenzeitung"].map((name) =>
      canvas.getAllByText(new RegExp(name)).at(-1)!.closest("li")!,
    );
    const finger = (target: Element, ...types: string[]) => {
      const how = { ...at(target), pointerType: "touch" };
      for (const type of types)
        send(target, type, type === "pointerout" ? { ...how, relatedTarget: document.body } : how);
    };
    // All of it at once, as a quick finger is: nothing is drawn in between.
    const tap = (target: HTMLElement) => {
      finger(target, "pointerover", "pointerdown", "pointerup", "pointerout");
      target.click();
    };

    await step("A tap reads the row, and nothing lets go as the finger lifts", async () => {
      tap(first!);
      await waitFor(() => expect(litOf(canvasElement)).toContain(keys[0]));
      await expect(told()).toEqual([`${keys[0]}`]);
    });

    await step("A tap on another one goes over to it", async () => {
      tap(second!);
      await waitFor(() => expect(told()).toEqual(keys.map(String)));
    });

    await step("A scroll that starts on a row changes nothing", async () => {
      finger(first!, "pointerover", "pointerdown", "pointermove", "pointercancel", "pointerout");
      await new Promise(requestAnimationFrame);
      await expect(told()).toEqual(keys.map(String));
    });

    await step("A press beside it lets go, in the figure as well", async () => {
      tap(canvas.getByText("Daneben"));
      await waitFor(() => expect(told()).toEqual([...keys.map(String), null]));
      await waitFor(() => expect(litOf(canvasElement)).toEqual([]));
      tap(first!);
      await waitFor(() => expect(litOf(canvasElement)).toContain(keys[0]));
      tap(canvas.getByText(/Ereignissen haben etwas bewegt/));
      await waitFor(() => expect(told().slice(3)).toEqual([`${keys[0]}`, null]));
    });

    await step("A mouse that only crosses a row leaves nothing read", async () => {
      const before = told().length;
      const mouse = { ...at(first!), pointerType: "mouse" };
      send(first!, "pointerover", mouse);
      send(first!, "pointerout", { ...mouse, relatedTarget: document.body });
      await waitFor(() => expect(told().slice(before)).toEqual([`${keys[0]}`, null]));
      await waitFor(() => expect(litOf(canvasElement)).toEqual([]));
    });
  },
};

/** The event both of these read, and what a figure tells of it: its key and by what, once per call. */
const shop = keyOf(years.year, "Online-Shop mit Versand am selben Tag eröffnet");
const nextTold = (told: unknown) => {
  const { calls } = (told as ReturnType<typeof fn>).mock;
  return async (wanted: (string | null)[], act: () => unknown) => {
    const before = calls.length;
    await act();
    await new Promise(requestAnimationFrame);
    const since = calls.slice(before).map(([active]) => active as ImpactActive | null);
    await expect(since.map((own) => own && `${own.key} ${own.by}`)).toEqual(wanted);
  };
};
const pressElsewhere = () => send(document.body, "pointerdown", { pointerType: "touch" });

function StairAndFan({ width, ...args }: ImpactStairsProps & { width: number }) {
  return (
    <div className="flex flex-col gap-10" style={{ width }}>
      <div data-testid="stairs">
        <ImpactStairs {...args} />
      </div>
      <div data-testid="fan">
        <ImpactFan {...args} summary={null} />
      </div>
    </div>
  );
}

/**
 * As a test: what is told says by what the event is read, in the stair and the fan. It is told again
 * where the same event is read in another way, and never twice for the same one.
 */
export const ToldByWhat: Story = {
  args: { onActiveChange: fn() },
  render: (args) => <StairAndFan {...args} width={1120} />,
  play: async ({ args, canvas, step }) => {
    const next = nextTold(args.onActiveChange);
    for (const name of ["stairs", "fan"]) {
      const plot = plotOf(canvas.getByTestId(name));
      const mark = [...plot.querySelectorAll(`[data-event="${shop}"] [data-mark]`)].find((own) =>
        own.checkVisibility(),
      )!;
      const mouse = () => send(mark, "pointermove", { ...at(mark), pointerType: "mouse" });
      const leave = () =>
        send(plot, "pointerout", { pointerType: "mouse", relatedTarget: document.body });
      const press = () => send(mark, "pointerdown", { ...at(mark), pointerType: "touch" });

      await step(`${name}: the mouse, and null as it leaves`, async () => {
        await next([`${shop} mouse`], mouse);
        await next([], mouse);
        await next([null], leave);
      });
      await step(`${name}: a finger on what the mouse reads, and the mouse again`, async () => {
        await next([`${shop} mouse`], mouse);
        await next([`${shop} touch`], press);
        await next([], press);
        await next([`${shop} mouse`], mouse);
        await next([null], leave);
        await next([`${shop} touch`], press);
        await next([null], pressElsewhere);
      });
      await step(`${name}: the mouse on what the keys led to, and gone again`, async () => {
        plot.focus();
        await next([`${shop} keys`], () => userEvent.keyboard("{Home}"));
        await next([], () => userEvent.keyboard("{Home}"));
        await next([`${shop} mouse`], mouse);
        await next([`${shop} keys`], leave);
        await next([null], () => plot.blur());
      });
    }
  },
};

/** As a test: the rows of their lists tell the same, where the drawing has no room for words. */
export const ToldByWhatInLists: Story = {
  args: { onActiveChange: fn() },
  render: (args) => <StairAndFan {...args} width={340} />,
  play: async ({ args, canvas, step }) => {
    const next = nextTold(args.onActiveChange);
    for (const name of ["stairs", "fan"]) {
      const row = [
        ...canvas.getByTestId(name).querySelectorAll<HTMLElement>('[data-slot="impact-list-row"]'),
      ].find((own) => own.checkVisibility() && own.textContent.includes("Online-Shop"))!;
      const pointer = (type: string, pointerType: string) =>
        send(row, type, { ...at(row), pointerType, relatedTarget: document.body });
      await step(`${name}: a row of its list, by the mouse and by a finger`, async () => {
        await next([`${shop} mouse`], () => pointer("pointerover", "mouse"));
        await next([null], () => pointer("pointerout", "mouse"));
        await next([`${shop} touch`], () => {
          pointer("pointerdown", "touch");
          row.click();
        });
        await next([null], pressElsewhere);
      });
      await step(`${name}: the mouse again on the row a finger pressed`, async () => {
        await next([`${shop} mouse`], () => pointer("pointerover", "mouse"));
        await next([`${shop} touch`], () => {
          pointer("pointerdown", "touch");
          row.click();
        });
        await next([`${shop} mouse`], () => pointer("pointermove", "mouse"));
        await next([], () => pointer("pointermove", "mouse"));
        await next([null], () => pointer("pointerout", "mouse"));
      });
    }
  },
};

/** A stair and a fan share what is read: one of them is read at a time, and the other has it lit. */
export const Linked: Story = {
  parameters: { visual: { viewport: { width: 1240, height: 1200 } } },
  render: function Linked(args) {
    const [active, setActive] = useState<ImpactActive | null>(null);
    const shared = { ...args, active: active?.key, onActiveChange: setActive };
    return (
      <div className="flex flex-col gap-10">
        <ImpactStairs {...shared} />
        <ImpactFan {...shared} summary={null} />
      </div>
    );
  },
  play: async ({ canvasElement, step }) => {
    const [stairs, fan] = canvasElement.querySelectorAll<HTMLElement>("figure");
    const key = keyOf(years.year, television);
    const other = keyOf(years.year, "Verbrauchermagazin: Testsieger unter zwölf Hofröstereien");
    const current = (root: HTMLElement) =>
      new Set(
        [...root.querySelectorAll<HTMLElement>('[data-event] [aria-current="true"]')].map((own) =>
          Number(own.closest<HTMLElement>("[data-event]")!.dataset.event),
        ),
      );
    const isLit = async (own: number | null) => {
      const lit = new Set(own === null ? [] : [own]);
      await waitFor(() => expect([current(stairs!), current(fan!)]).toEqual([lit, lit]));
    };
    const press = (root: HTMLElement, own: number) => {
      const target = [...root.querySelectorAll(`[data-event="${own}"] [data-mark]`)].find((one) =>
        one.checkVisibility(),
      )!;
      send(target, "pointerdown", { ...at(target), pointerType: "touch" });
    };

    await step("What a finger reads in one is lit in both, and read in that one", async () => {
      press(stairs!, key);
      await isLit(key);
      await expect(stairs!.querySelector("[data-shown]")).not.toBeNull();
      await expect(fan!.querySelector("[data-shown]")).toBeNull();
    });

    await step("Pressed in the other, the first one lets go and blanks nothing", async () => {
      press(fan!, other);
      await isLit(other);
      await expect(stairs!.querySelector("[data-shown]")).toBeNull();
    });

    await step("The keys in one, then the pointer in the other", async () => {
      plotOf(stairs!).focus();
      await userEvent.keyboard("{Home}");
      await isLit(keyOf(years.year, "Online-Shop mit Versand am selben Tag eröffnet"));
      const row = [...fan!.querySelectorAll(`[data-event="${other}"] [data-mark]`)].find((one) =>
        one.checkVisibility(),
      )!;
      send(row, "pointermove", { ...at(row), pointerType: "mouse" });
      await isLit(other);
      await expect(stairs!.querySelector("[data-shown]")).toBeNull();
      // The focus leaves the first one: it was done before, and says nothing more.
      plotOf(stairs!).blur();
      await isLit(other);
    });

    const markOf = (root: HTMLElement, own: number) =>
      [...root.querySelectorAll(`[data-event="${own}"] [data-mark]`)].find((one) =>
        one.checkVisibility(),
      )!;
    const mouse = (target: Element) =>
      send(target, "pointermove", { ...at(target), pointerType: "mouse" });
    const leave = (root: HTMLElement, to: Element) =>
      send(plotOf(root), "pointerout", { pointerType: "mouse", relatedTarget: to });
    for (const [name, first, second] of [
      ["the stair to the fan", stairs!, fan!],
      ["the fan to the stair", fan!, stairs!],
    ] as const) {
      for (const [what, own, quick] of [
        ["on what the keys led to", shop, false],
        ["on another one than the keys", key, false],
        ["on another one than the keys, all at once", key, true],
      ] as const) {
        await step(`The mouse goes straight from ${name}, ${what}`, async () => {
          for (const root of [first, second]) leave(root, document.body);
          await isLit(null);
          plotOf(first).focus();
          await userEvent.keyboard("{Home}");
          await isLit(shop);
          const to = markOf(second, other);
          mouse(markOf(first, own));
          if (!quick) await isLit(own);
          // Nothing is drawn in between: what the keys led to is told, and then the other figure's.
          leave(first, to);
          mouse(to);
          await isLit(other);
          await expect(first.querySelector("[data-shown]")).toBeNull();
          await expect(second.querySelector("[data-shown]")).not.toBeNull();
          // The first one let go, and tells nothing more as the focus leaves it.
          plotOf(first).blur();
          await new Promise(requestAnimationFrame);
          await isLit(other);
        });
      }
    }
  },
};

/** The steps without words: a line opens them, and each lights its chip while it is pointed at. */
export const Unnamed: Story = {
  args: { ...years.fifteen, onActiveChange: fn() },
  parameters: { visual: { viewport: { width: 1240, height: 660 } } },
  render: (args) => (
    <div style={{ width: 1160 }}>
      <ImpactStairs {...args} />
    </div>
  ),
  play: async ({ args, canvasElement, step }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-slot="impact-bare-trigger"]')!;
    const shown = [...canvasElement.querySelectorAll<HTMLElement>("li[data-event]")];
    const bare = shown.filter(
      (own) => own.querySelector('[data-slot="impact-words"]')!.getBoundingClientRect().width < 2,
    );
    await step("It counts those that have none here", async () => {
      await expect(bare.length).toBeGreaterThan(0);
      await expect(trigger).toHaveAccessibleName(
        expect.stringMatching(
          new RegExp(`^${bare.length}\\s*weitere Stufen mit zusammen [+−][\\d.]+\\s€$`),
        ),
      );
    });
    await step("Open, it has a row for each of them, which lights its chip", async () => {
      await userEvent.click(trigger);
      const rows = () =>
        [...canvasElement.querySelectorAll('[data-slot="impact-bare-panel"] li')].filter((own) =>
          own.checkVisibility(),
        );
      await waitFor(() => expect(rows()).toHaveLength(bare.length));
      const [first] = rows();
      await userEvent.hover(first!);
      const key = Number(bare[0]!.dataset.event);
      await waitFor(() => expect(litOf(canvasElement)).toEqual([key]));
      await expect(args.onActiveChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ key: `${key}` }),
      );
    });
  },
};

/** Nothing reaches out over its end, open or not: a phone's page would scroll sideways with it. */
export const KeepsToItsWidth: Story = {
  render: (args) => (
    <>
      {[320, 390, 600, 900].map((width) => (
        <div key={width} style={{ width }}>
          <ImpactStairs {...args} {...years.fifteen} label={`${width}`} />
        </div>
      ))}
    </>
  ),
  play: async ({ canvas, step }) => {
    const figures = canvas.getAllByRole("figure");
    const reach = () =>
      figures.map((figure) => {
        const { right } = figure.getBoundingClientRect();
        const parts = [
          ...figure.querySelectorAll('[data-slot$="-trigger"], [data-slot$="-panel"], li, p'),
        ].filter((own) => own.checkVisibility() && !own.classList.contains("sr-only"));
        return Math.max(...parts.map((own) => own.getBoundingClientRect().right - right)) <= 0.5;
      });
    await step("Closed", () => expect(reach()).toEqual(figures.map(() => true)));
    await step("Open", async () => {
      for (const figure of figures)
        for (const trigger of figure.querySelectorAll<HTMLElement>('[data-slot$="-trigger"]'))
          if (trigger.checkVisibility()) trigger.click();
      await waitFor(() =>
        expect(canvas.getAllByRole("button", { expanded: true }).length).toBeGreaterThan(3),
      );
      await expect(reach()).toEqual(figures.map(() => true));
    });
  },
};

/** On a phone a sheet has the words: what is still growing says so, and a hidden loss keeps its sign. */
export const PhoneSheet: Story = {
  name: "Phone, a sheet",
  args: years.growing,
  parameters: { visual: { viewport: { width: 390, height: 1080 } } },
  render: (args) => (
    // A page of a phone: a finger's targets are larger than the chips.
    <div data-pointer="coarse" style={{ width: 372, padding: 16, overflowX: "auto" }}>
      <ImpactStairs {...args} />
      <ImpactStairs {...args} {...years.falls} masked />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const [growing, hidden] = canvasElement.querySelectorAll<HTMLElement>(
      '[data-slot="impact-stairs"]',
    );
    const read = (root: HTMLElement, key: number) => {
      const target = root.querySelector(`[data-slot="impact-plot"] ${chip(key)}`)!;
      send(target, "pointerdown", { ...at(target), pointerType: "touch" });
    };
    await step("A chip at the very end leaves the page as wide as it is", async () => {
      const page = growing!.parentElement!;
      await expect(page.scrollWidth).toBe(page.clientWidth);
    });
    await step("What is still growing says „bisher“ before its amount", async () => {
      read(growing!, keyOf(years.growing, television));
      await waitFor(() => expect(sheetOf(growing!)).toMatch(/ · bisher\+731 €$/));
    });
    await step("A loss that is hidden is still a loss", async () => {
      read(hidden!, keyOf(years.falls, "Bezahlen mit Karte gestört"));
      await waitFor(() => expect(sheetOf(hidden!)).toMatch(/gestört−/));
      await expect(sheetOf(hidden!)).not.toMatch(/\d €/);
    });
  },
};

/** Read while its list grows at the front: it is the same one that stays read, and has the focus. */
export const Changing: Story = {
  render: function Changing(args) {
    const [events, setEvents] = useState(args.events);
    const more = () => {
      setEvents([{ at: "2026-01-05", result: "unknown", label: "Neues Schild" }, ...events]);
    };
    return (
      <>
        <button type="button" onClick={more}>
          Neues Schild eintragen
        </button>
        <ImpactStairs {...args} events={events} />
      </>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const chipAt = canvasElement.querySelector(chip(keyOf(years.year, television)))!;
    send(chipAt, "pointermove", { ...at(chipAt), pointerType: "mouse" });
    await waitFor(() => expect(sheetOf(canvasElement)).toBe(television));
    const link = canvasElement.querySelector<HTMLElement>(
      `li[data-event="${keyOf(years.year, television)}"] a`,
    )!;
    link.focus();
    canvas.getByRole("button", { name: "Neues Schild eintragen" }).click();
    await waitFor(() => expect(litOf(canvasElement)).toEqual([keyOf(years.year, television) + 1]));
    await expect(sheetOf(canvasElement)).toBe(television);
    await expect(link).toHaveFocus();
  },
};

/** What moved nothing opens in its place, each with its name. */
export const Others: Story = {
  play: async ({ canvas, canvasElement, step }) => {
    const trigger = canvas.getByRole("button", { name: /andere: 24\sim Rahmen des Zufalls/ });
    await step("Folded, the browser's search still finds it", async () => {
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(canvasElement.querySelector('[hidden="until-found"]')).toHaveTextContent(
        "Suche findet auch Herkunftsländer",
      );
    });
    await step("Open, it lists all of them by their kinds", async () => {
      await userEvent.click(trigger);
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await waitFor(() =>
        expect(
          canvasElement.querySelectorAll('[data-slot="impact-kinds"] li:not(:has(li))'),
        ).toHaveLength(36),
      );
      await waitFor(() =>
        expect(canvas.getByText("Radio Westufer: Fünf Minuten über Bohnen")).toBeVisible(),
      );
    });
  },
};
