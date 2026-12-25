import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Badge } from "@/components/badge/badge";
import { Button } from "@/components/button/button";
import { Link } from "@/components/link/link";
import { SideNav, SideNavGroup, SideNavLink } from "@/components/side-nav/side-nav";
import { Text } from "@/components/text/text";

import { keepInView } from "./clear-of-fade";
import { ScrollFade, type ScrollFadeProps } from "./scroll-fade";

const meta = {
  title: "Components/ScrollFade",
  component: ScrollFade,
  parameters: {
    visual: { viewport: { width: 440, height: 330 } },
  },
} satisfies Meta<typeof ScrollFade>;

export default meta;
type Story = StoryObj<typeof meta>;

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

const INVOICES = [
  { id: "RE-2026-118", customer: "Schreinerei Huber", amount: 2380 },
  { id: "RE-2026-117", customer: "Bäckerei Kornprobst", amount: 4165 },
  { id: "RE-2026-116", customer: "Friseursalon Haarscharf", amount: 892.5 },
  { id: "RE-2026-115", customer: "Brauerei Giesinger Hof", amount: 6902 },
  { id: "RE-2026-114", customer: "Metzgerei Obermaier", amount: 1547 },
  { id: "RE-2026-113", customer: "Blumen Seidl", amount: 714 },
  { id: "RE-2026-112", customer: "Café Fräulein Grüneis", amount: 3094 },
  { id: "RE-2026-111", customer: "Zimmerei Lechner", amount: 5236 },
  { id: "RE-2026-110", customer: "Optik Sonnleitner", amount: 1309 },
];

const TOPICS = [
  "Angebote",
  "Rechnungen",
  "Mahnungen",
  "Terminbuchung",
  "Zahlungsabgleich",
  "Auftragsbestätigung",
  "Lieferscheine",
  "Gutschriften",
];

const FOLDERS = [
  { id: "hochzeit-kornprobst", name: "Hochzeit Kornprobst", pictures: 412 },
  { id: "hoffest-giesinger", name: "Hoffest Giesinger", pictures: 186 },
  { id: "richtfest-lechner", name: "Richtfest Lechner", pictures: 94 },
  { id: "portraets-haarscharf", name: "Porträts Haarscharf", pictures: 58 },
  { id: "produktfotos-seidl", name: "Produktfotos Seidl", pictures: 120 },
  { id: "taufe-obermaier", name: "Taufe Obermaier", pictures: 73 },
  { id: "kita-sonnenschein", name: "Kita Sonnenschein", pictures: 231 },
  { id: "hotel-alpenblick", name: "Hotel Alpenblick", pictures: 145 },
  { id: "messe-sonnleitner", name: "Messe Sonnleitner", pictures: 66 },
  { id: "abiball-prien", name: "Abiball Prien", pictures: 508 },
  { id: "bewerbungsfotos", name: "Bewerbungsfotos", pictures: 39 },
  { id: "christkindlmarkt", name: "Christkindlmarkt", pictures: 167 },
  { id: "hofladen-weiss", name: "Hofladen Weiß", pictures: 82 },
  { id: "familie-berger", name: "Familie Berger", pictures: 104 },
];

/**
 * The folders of a gallery, more than the rail has room for. The padding, taken back by the
 * margin, is the room a row's focus outline needs at the sides of the box, which clips.
 */
function FolderRail() {
  return (
    <div className="w-64">
      <ScrollFade className="-mx-1 max-h-64 px-1">
        <SideNav aria-label="Galerie">
          <SideNavGroup title="Ordner">
            {FOLDERS.map((folder, index) => (
              <SideNavLink
                key={folder.id}
                href={`#${folder.id}`}
                current={index === 0}
                className="gap-3"
              >
                <span className="min-w-0 flex-1 truncate">{folder.name}</span>
                <span className="text-sm text-fg-muted tabular-nums">
                  {folder.pictures}
                  <span className="sr-only"> Bilder</span>
                </span>
              </SideNavLink>
            ))}
          </SideNavGroup>
        </SideNav>
      </ScrollFade>
    </div>
  );
}

/** The box around the scrolling one: the face and the edge stay whole while the list fades. */
function Sheet({ children }: { children: ReactNode }) {
  return (
    <div className="w-80 rounded-xl bg-surface inset-ring inset-ring-hairline">{children}</div>
  );
}

function Invoices({ count = INVOICES.length, ...props }: ScrollFadeProps & { count?: number }) {
  return (
    <Sheet>
      <ScrollFade className="max-h-56" {...props}>
        <ul className="divide-y divide-hairline px-4">
          {INVOICES.slice(0, count).map((invoice) => (
            <li key={invoice.id} className="flex items-baseline justify-between gap-4 py-2.5">
              <span className="flex min-w-0 flex-col">
                <Link href={`#${invoice.id}`} variant="quiet" className="font-medium text-fg">
                  {invoice.customer}
                </Link>
                <span className="font-mono text-sm text-fg-muted">{invoice.id}</span>
              </span>
              <span className="text-fg-body tabular-nums">{euro.format(invoice.amount)}</span>
            </li>
          ))}
        </ul>
      </ScrollFade>
    </Sheet>
  );
}

/** A list longer than its box: it fades at its foot, where more rows wait. */
export const List: Story = {
  parameters: {
    visual: {
      // Pointing at the last row scrolls it into view: the foot's fade goes, the head's comes.
      motion: [{ name: "scroll", hover: 'a[href="#RE-2026-110"]', frames: 8 }],
    },
  },
  render: () => <Invoices />,
};

/** Brings the box to the middle of its way once it is laid out: rows wait at both ends. */
function ScrolledToMiddle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current?.querySelector<HTMLElement>('[data-slot="scroll-fade"]');
    if (!box) return;
    // The pictures of this story are compared, so the place must not depend on when the web
    // font arrives. With scroll anchoring, a font that came after the scroll moved the list by
    // a pixel (the first line's box changes with the font, and the browser holds on to it).
    box.style.overflowAnchor = "none";
    const observer = new ResizeObserver(() => {
      box.scrollTop = Math.floor((box.scrollHeight - box.clientHeight) / 2);
      box.scrollLeft = Math.floor((box.scrollWidth - box.clientWidth) / 2);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref}>{children}</div>;
}

/** The list appears with its page: a key stands in for the page opening. */
function OpeningInvoices() {
  const [open, setOpen] = useState(false);
  return open ? <Invoices /> : <Button onClick={() => setOpen(true)}>Rechnungen zeigen</Button>;
}

/**
 * As a test: the edge a list has when it first shows is there at once, and one that comes with
 * scrolling fades in.
 */
export const StandsOnLoad: Story = {
  name: "Stands on load",
  render: () => <OpeningInvoices />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const faded: string[] = [];
    canvasElement.addEventListener("transitionrun", (event) => {
      if (event.target instanceof HTMLElement && event.target.dataset.slot === "scroll-fade")
        faded.push(event.propertyName);
    });

    await step("Shown, its foot is faded without a fade-in", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Rechnungen zeigen" }));
      const box = canvasElement.querySelector<HTMLElement>('[data-slot="scroll-fade"]');
      await waitFor(() => expect(box).toHaveAttribute("data-overflow", "end"));
      await waitFor(() => expect(box).toHaveAttribute("data-scroll-live"));
      await expect(faded).toEqual([]);
    });

    await step("Scrolled, the head's edge fades in", async () => {
      const box = canvasElement.querySelector<HTMLElement>('[data-slot="scroll-fade"]');
      box?.scrollTo({ top: 60 });
      await waitFor(() => expect(faded).toContain("--scroll-fade-start"));
    });
  },
};

/** Scrolled to the middle, both edges fade. The sheet's own edge stays whole. */
export const Scrolled: Story = {
  render: () => (
    <ScrolledToMiddle>
      <Invoices />
    </ScrolledToMiddle>
  ),
};

/** What fits is not faded: the box looks like any other. */
export const Fits: Story = {
  render: () => <Invoices count={3} />,
};

/** A text longer than its box, with nothing in it that takes the focus. */
function Terms() {
  return (
    <section aria-label="Bedingungen" className="w-80 rounded-lg border border-line bg-surface">
      <ScrollFade focusable className="flex max-h-40 flex-col gap-3 rounded-[inherit] px-5 py-4">
        <Text size="sm">
          Das Angebot gilt vier Wochen. Danach können sich Preise für Material ändern, die Stunden
          bleiben, wie sie sind.
        </Text>
        <Text size="sm">
          Bezahlt wird in drei Teilen: ein Drittel zum Auftrag, eines zur Mitte der Arbeit und eines
          nach der Abnahme.
        </Text>
        <Text size="sm">
          Bilder und Texte liefern Sie bis zum Beginn. Fehlt etwas, verschiebt sich das Ende um
          dieselbe Zeit.
        </Text>
      </ScrollFade>
    </section>
  );
}

/** A row that is wider than its place scrolls sideways and fades at the side that has more. */
export const Row: Story = {
  parameters: { visual: { viewport: { width: 440, height: 140 } } },
  render: () => (
    <ScrollFade
      axis="x"
      role="group"
      aria-label="Themen"
      tabIndex={0}
      className="w-80 [scrollbar-width:none] rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <ul className="flex w-max gap-2">
        {TOPICS.map((topic) => (
          <li key={topic}>
            <Badge>{topic}</Badge>
          </li>
        ))}
      </ul>
    </ScrollFade>
  ),
};

/** How deep the fade is: 16px, the 40px it has by itself, and 96px. */
export const Sizes: Story = {
  parameters: { visual: { viewport: { width: 1080, height: 330 } } },
  render: () => (
    <div className="flex items-start gap-6">
      <Invoices size="1rem" />
      <Invoices />
      <Invoices size="6rem" />
    </div>
  ),
};

/** Only the end fades: for a list under a heading that stays where it is. */
export const EndOnly: Story = {
  render: () => (
    <ScrolledToMiddle>
      <Invoices edges="end" />
    </ScrolledToMiddle>
  ),
};

/**
 * The keyboard, as a test: the links inside are the tab stops, the one that takes the focus is
 * brought clear of the fade, and the box says at which of its ends more waits.
 */
export const Keyboard: Story = {
  render: () => <Invoices />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const box = canvasElement.querySelector<HTMLElement>('[data-slot="scroll-fade"]')!;

    await step("At the top only the foot has more", async () => {
      await waitFor(() => expect(box).toHaveAttribute("data-overflow", "end"));
    });

    await step("Tab walks the links, and the box follows the focus", async () => {
      for (const invoice of INVOICES.slice(0, 6)) {
        await userEvent.tab();
        await expect(canvas.getByRole("link", { name: invoice.customer })).toHaveFocus();
      }
      await waitFor(() => expect(box).toHaveAttribute("data-overflow", "start end"));
    });

    await step("The focused link stands clear of the fade at the foot", async () => {
      const link = canvas.getByRole("link", { name: INVOICES[5]!.customer });
      const fade = 40;
      await waitFor(() =>
        expect(link.getBoundingClientRect().bottom).toBeLessThanOrEqual(
          box.getBoundingClientRect().bottom - fade + 1,
        ),
      );
    });

    await step("At the last link only the top has more", async () => {
      for (let step = 6; step < INVOICES.length; step++) await userEvent.tab();
      await expect(canvas.getByRole("link", { name: INVOICES.at(-1)!.customer })).toHaveFocus();
      await waitFor(() => expect(box).toHaveAttribute("data-overflow", "start"));
    });
  },
};

/**
 * The keyboard in a row, as a test: a control that shows only in part is scrolled clear of the
 * fade once it takes the focus, so its ring is whole. One that is pressed stays where it is.
 */
export const RowKeyboard: Story = {
  render: () => (
    <ScrollFade axis="x" role="group" aria-label="Themen" className="w-80 p-1">
      <div className="flex w-max gap-2">
        {TOPICS.map((topic) => (
          <Button key={topic} variant="secondary">
            {topic}
          </Button>
        ))}
      </div>
    </ScrollFade>
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const box = canvasElement.querySelector<HTMLElement>('[data-slot="scroll-fade"]')!;
    const FADE = 40;
    const isClear = (button: HTMLElement) => {
      const { left, right } = button.getBoundingClientRect();
      const { left: from, right: to } = box.getBoundingClientRect();
      const first = box.scrollLeft < 1;
      const last = box.scrollLeft > box.scrollWidth - box.clientWidth - 1;
      return left >= from + (first ? 0 : FADE) - 1 && right <= to - (last ? 0 : FADE) + 1;
    };
    const buttons = canvas.getAllByRole("button");

    await step("Tab: each stands clear of the fade, on the way there and back", async () => {
      for (const button of buttons) {
        await userEvent.tab();
        await expect(button).toHaveFocus();
        await waitFor(() => expect(isClear(button)).toBe(true));
      }
      for (const button of buttons.slice(0, -1).reverse()) {
        await userEvent.tab({ shift: true });
        await expect(button).toHaveFocus();
        await waitFor(() => expect(isClear(button)).toBe(true));
      }
    });

    await step("A press leaves the row where it is", async () => {
      const cut = buttons.find((button) => !isClear(button))!;
      const { scrollLeft } = box;
      cut.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      cut.focus();
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      // The browser may move it by itself; the part adds nothing.
      await expect(Math.abs(box.scrollLeft - scrollLeft)).toBeLessThan(FADE);
      // Nor does a right click whose menu kept the `pointerup` hold the row for the next key.
      await userEvent.keyboard("{Shift}");
      cut.blur();
      box.scrollLeft = 0;
      const next = buttons.find((button) => !isClear(button))!;
      buttons[buttons.indexOf(next) - 1]!.focus();
      await userEvent.tab();
      await expect(next).toHaveFocus();
      await waitFor(() => expect(isClear(next)).toBe(true));
      cut.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    });
  },
};

/**
 * `focusable`, for text alone: a stop for the keyboard while there is more to scroll. It draws
 * its ring itself, whole, and does not fade while the ring shows.
 */
export const Focusable: Story = {
  parameters: { visual: { viewport: { width: 440, height: 240 } } },
  render: () => <Terms />,
};

/** The keyboard on a box that is `focusable`, as a test. */
export const FocusableKeyboard: Story = {
  render: () => <Terms />,
  play: async ({ canvasElement, userEvent, step }) => {
    const box = canvasElement.querySelector<HTMLElement>('[data-slot="scroll-fade"]')!;
    const depth = () => getComputedStyle(box).getPropertyValue("--scroll-fade-end");

    await step("At rest its foot fades", async () => {
      await waitFor(() => expect(box).toHaveAttribute("tabindex", "0"));
      await waitFor(() => expect(depth()).toBe("40px"));
    });

    await step(
      "With the focus its ring is drawn inside its edge, and nothing cuts it",
      async () => {
        await userEvent.tab();
        await expect(box).toHaveFocus();
        const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(box);
        await expect([outlineStyle, outlineWidth, outlineOffset]).toEqual(["solid", "2px", "-2px"]);
        await waitFor(() => expect(depth()).toBe("0px"));
      },
    );

    await step("The fade is back once the focus has left", async () => {
      box.blur();
      await waitFor(() => expect(depth()).toBe("40px"));
    });
  },
};

/**
 * A bar of the page's own at the foot of the box: with `data-scroll-foot` it does not fade, so its
 * keys don't look disabled. The head still fades.
 */
export const OwnFoot: Story = {
  parameters: { visual: { viewport: { width: 440, height: 330 } } },
  render: () => (
    <Sheet>
      <ScrollFade className="h-64" role="group" aria-label="Rechnungen" tabIndex={0}>
        <ul className="flex flex-col">
          {INVOICES.map((invoice) => (
            <li key={invoice.customer} className="border-b border-hairline px-5 py-2.5 text-sm">
              {invoice.customer}
            </li>
          ))}
        </ul>
        <div
          data-scroll-foot=""
          className="sticky bottom-px mx-px mb-px flex justify-end gap-2 rounded-b-xl border-t border-hairline bg-surface p-3"
        >
          <Button variant="secondary">Alle prüfen</Button>
          <Button>Senden</Button>
        </div>
      </ScrollFade>
    </Sheet>
  ),
};

export const OwnFootStands: Story = {
  ...OwnFoot,
  play: async ({ canvasElement, step }) => {
    const box = canvasElement.querySelector<HTMLElement>('[data-slot="scroll-fade"]')!;
    const depth = () => getComputedStyle(box).getPropertyValue("--scroll-fade-end");
    const foot = box.querySelector("[data-scroll-foot]")!;

    await step("More waits below, and the foot does not fade under the bar", async () => {
      await waitFor(() => expect(box.dataset.overflow).toContain("end"));
      await waitFor(() => expect(depth()).toBe("0px"));
    });

    await step("Without its mark the foot fades", async () => {
      foot.removeAttribute("data-scroll-foot");
      await waitFor(() => expect(depth()).toBe("40px"));
      foot.setAttribute("data-scroll-foot", "");
    });
  },
};

const LINES = [
  "Guten Tag, hier ist die Schreinerei am Markt.",
  "Ich rufe wegen des Regals an, das im Schaufenster steht.",
  "Das aus Eiche? Davon haben wir noch zwei.",
  "Dann nehme ich eines, wenn Sie es liefern können.",
  "Am Donnerstag sind wir ohnehin in Ihrer Gegend.",
  "Donnerstag passt gut, am liebsten am Vormittag.",
  "Ich schreibe Ihnen die Uhrzeit am Mittwoch.",
  "Vielen Dank, bis Donnerstag.",
];

function Transcript() {
  const box = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLLIElement>(null);
  const [said, setSaid] = useState(0);
  useEffect(() => {
    if (box.current && line.current) keepInView(box.current, line.current);
  }, [said]);
  return (
    <div className="flex flex-col items-start gap-3">
      <Sheet>
        <ScrollFade ref={box} className="h-44" role="group" aria-label="Mitschrift" tabIndex={0}>
          <ol className="flex flex-col px-5 py-3">
            {LINES.map((text, at) => (
              <li
                key={text}
                ref={at === said ? line : undefined}
                aria-current={at === said || undefined}
                className="py-2 text-sm text-fg-muted aria-[current]:text-fg"
              >
                {text}
              </li>
            ))}
          </ol>
        </ScrollFade>
      </Sheet>
      <Button variant="secondary" onClick={() => setSaid((at) => (at + 1) % LINES.length)}>
        Nächster Satz
      </Button>
    </div>
  );
}

/** `keepInView`, as a test: the line that is played stands clear of the fade, and the page stays. */
export const FollowsALine: Story = {
  render: () => <Transcript />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const box = canvasElement.querySelector<HTMLElement>('[data-slot="scroll-fade"]')!;
    const next = canvas.getByRole("button", { name: "Nächster Satz" });
    for (const text of [...LINES.slice(1), LINES[0]!]) {
      await userEvent.click(next);
      const { top, bottom } = canvas.getByText(text).getBoundingClientRect();
      const { top: from, bottom: to } = box.getBoundingClientRect();
      const first = box.scrollTop < 1;
      const last = box.scrollTop > box.scrollHeight - box.clientHeight - 1;
      await expect(top).toBeGreaterThanOrEqual(from + (first ? 0 : 39));
      await expect(bottom).toBeLessThanOrEqual(to - (last ? 0 : 39));
    }
    await expect(window.scrollY).toBe(0);
  },
};

/**
 * A row whose head sticks to the top, as a table's does, as a test: its keys still move sideways
 * with the row, so the keyboard brings them clear of the fade. A name pinned to the side stays.
 */
export const StickyHeadKeyboard: Story = {
  render: () => (
    <ScrollFade axis="x" role="group" aria-label="Spalten" className="w-80 p-1">
      <div className="sticky top-0 flex w-max gap-2">
        {TOPICS.map((topic) => (
          <Button key={topic} variant="quiet">
            {topic}
          </Button>
        ))}
      </div>
    </ScrollFade>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const box = canvasElement.querySelector<HTMLElement>('[data-slot="scroll-fade"]')!;
    const buttons = canvas.getAllByRole("button");
    for (const button of buttons.slice(0, -1)) {
      await userEvent.tab();
      await expect(button).toHaveFocus();
      await waitFor(() => {
        const atEnd = box.scrollLeft > box.scrollWidth - box.clientWidth - 1;
        const edge = box.getBoundingClientRect().right - (atEnd ? 0 : 39);
        return expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(edge);
      });
    }
  },
};

/**
 * A rail longer than its box: it fades at its foot, and its scroll bar stands back. The bar is
 * thin and drawn only while the pointer is over the rail, the keyboard is in it, or it scrolls;
 * with a mouse connected, move over the rail to see it.
 */
export const QuietBar: Story = {
  render: () => <FolderRail />,
};

/**
 * The keyboard, as a test: the row that takes the focus shows its outline whole, out to the
 * sides of the box, and the box still does not scroll sideways. The bar is drawn while the
 * focus is inside and for a moment after a scroll.
 */
export const RingAtTheEdge: Story = {
  render: () => <FolderRail />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const box = canvasElement.querySelector<HTMLElement>('[data-slot="scroll-fade"]');
    if (!box) throw new Error("The story holds no ScrollFade.");
    const first = canvas.getByRole("link", { name: /Hochzeit Kornprobst/ });
    // An engine that does not know `scrollbar-color` draws its own bar: nothing to check there.
    const coloured = CSS.supports("scrollbar-color", "auto");
    // The thumb is drawn when the first of the two colours is not see-through.
    const drawn = () =>
      !getComputedStyle(box).getPropertyValue("scrollbar-color").startsWith("rgba(0, 0, 0, 0)");
    // A test browser's pointer may rest over the story; then the bar is drawn for that reason,
    // and its rest cannot be seen.
    const atRest = () => coloured && !box.matches(":hover");
    await waitFor(() => expect(box).not.toHaveAttribute("data-scrolling"), { timeout: 2000 });
    if (atRest()) await expect(drawn()).toBe(false);

    await step("The first folder takes the focus, its outline whole", async () => {
      await userEvent.tab();
      await expect(first).toHaveFocus();
      const ring = getComputedStyle(first);
      const reach = parseFloat(ring.outlineWidth) + parseFloat(ring.outlineOffset);
      const row = first.getBoundingClientRect();
      const left = box.getBoundingClientRect().left + box.clientLeft;
      await expect(row.left - reach).toBeCloseTo(left, 0);
      await expect(row.right + reach).toBeLessThanOrEqual(left + box.clientWidth + 0.5);
      if (coloured) await expect(drawn()).toBe(true);
    });

    await step("The box does not scroll sideways", async () => {
      await expect(["clip", "hidden"]).toContain(getComputedStyle(box).overflowX);
      await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
      box.scrollBy({ left: 40 });
      await expect(box.scrollLeft).toBe(0);
    });

    await step("Scrolled down, the bar is drawn for a moment and then stands back", async () => {
      first.blur();
      await waitFor(() => expect(box).not.toHaveAttribute("data-scrolling"), { timeout: 2000 });
      if (atRest()) await expect(drawn()).toBe(false);
      box.scrollBy({ top: 80 });
      await waitFor(() => expect(box).toHaveAttribute("data-scrolling"));
      if (coloured) await expect(drawn()).toBe(true);
      await waitFor(() => expect(box).not.toHaveAttribute("data-scrolling"), { timeout: 2000 });
      if (atRest()) await expect(drawn()).toBe(false);
    });
  },
};

/**
 * As a test: words only assistive tech hears are placed out of the flow. Those far down in the
 * box, past the window's foot, scroll with it and leave the page as tall as it was.
 */
export const Holds: Story = {
  parameters: { layout: "fullscreen" },
  render: () => (
    <ScrollFade className="max-h-64">
      <div className="h-[200vh]">
        <Link href="#rechnungen">Alle Rechnungen</Link>
      </div>
      <span className="sr-only">9 Rechnungen</span>
    </ScrollFade>
  ),
  play: async () => {
    await expect(document.documentElement.scrollHeight).toBe(window.innerHeight);
  },
};

/**
 * On a touch screen (forced here with `data-pointer="coarse"`), as a test: a box whose last key's
 * target alone reaches past its end fades nothing, and a script may still scroll it. One whose
 * content is a few pixels too long fades, also when that content grew deep inside a part of a set
 * height, which no observer reports.
 */
export const TouchTargets: Story = {
  render: () => (
    <div data-pointer="coarse" className="w-64">
      {/* The box is 96px high, and so is what it holds. */}
      <ScrollFade className="h-24">
        <div data-part="" className="flex h-24 flex-col items-start">
          <div data-list="" className="h-[70px] shrink-0" />
          <Button size="sm" className="shrink-0">
            Weitere laden
          </Button>
        </div>
      </ScrollFade>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const box = canvasElement.querySelector<HTMLElement>('[data-slot="scroll-fade"]')!;
    const part = box.querySelector<HTMLElement>("[data-part]")!;
    const list = box.querySelector<HTMLElement>("[data-list]")!;
    const nextFrames = () =>
      new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

    await step("Only the target reaches past the end: nothing fades", async () => {
      await expect(box.scrollHeight).toBeGreaterThan(box.clientHeight + 1);
      await expect(box).not.toHaveAttribute("data-overflow");
    });

    await step("A script scrolls it, and it stays there", async () => {
      box.scrollTop = 4;
      await nextFrames();
      await expect(box.scrollTop).toBe(4);
      await expect(box).not.toHaveAttribute("data-overflow");
      box.scrollTop = 0;
    });

    await step("6px too long, it fades once its size has come to rest", async () => {
      part.style.height = "102px";
      list.style.height = "76px";
      await waitFor(() => expect(box).toHaveAttribute("data-overflow", "end"));
      box.scrollTop = box.scrollHeight;
      const end = box.scrollTop;
      await waitFor(() => expect(box).toHaveAttribute("data-overflow", "start"));
      await expect(box.scrollTop).toBe(end);
    });

    await step("Short again, it fades nothing", async () => {
      part.style.height = "96px";
      list.style.height = "70px";
      await waitFor(() => expect(box).not.toHaveAttribute("data-overflow"));
    });

    await step("What grows deep inside can be scrolled to, and fades", async () => {
      // Longer than a target reaches, then by less: neither changes the size of the box's child.
      for (const height of ["400px", "76px"]) {
        list.style.height = height;
        box.scrollTop = 2;
        await waitFor(() => expect(box).toHaveAttribute("data-overflow", "start end"));
        box.scrollTop = box.scrollHeight;
        await waitFor(() => expect(box).toHaveAttribute("data-overflow", "start"));
        await expect(box.scrollTop).toBe(box.scrollHeight - box.clientHeight);
        list.style.height = "70px";
        box.scrollTop = 1;
        await waitFor(() => expect(box).not.toHaveAttribute("data-overflow"));
      }
    });
  },
};
