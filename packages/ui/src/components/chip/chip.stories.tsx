import { Calendar03Icon, FilterIcon, UserIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { ButtonGroup } from "@/components/button-group/button-group";
import { Icon } from "@/components/icon/icon";
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@/components/menu/menu";
import { Text } from "@/components/text/text";
import { ChevronDownGlyph, CloseGlyph } from "@/internal/glyphs";

import { Chip, type ChipProps } from "./chip";
import { ChipGroup } from "./chip-group";

const meta = {
  title: "Components/Chip",
  component: Chip,
  args: { children: "Offen" },
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 620, height: 130 } },
  },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

const waiting = ["Über 1.000 €", "Mit Anhang", "Von mir"];

/**
 * The filters on a list of quotes, kept in state: each can be taken away, more can join. The
 * key that adds one stands before them, and the row takes the rest of the line: only the chips
 * glide, so a key after the row would jump, and a row beside the key that outgrew its line
 * would drop under it as a whole. Its first line stands level with the key, also once it takes
 * more lines.
 */
function Filters({ variant }: Pick<ChipProps, "variant">) {
  const [filters, setFilters] = useState(["Offen", "Schreinerei Huber", "Seit Oktober"]);
  const next = waiting.find((filter) => !filters.includes(filter));
  return (
    <div className="flex flex-wrap items-start gap-1.5">
      <Button
        size="sm"
        variant="quiet"
        disabled={!next}
        onClick={() => next && setFilters((all) => [...all, next])}
      >
        <Icon icon={FilterIcon} size={14} />
        Filter hinzufügen
      </Button>
      <ChipGroup aria-label="Filter" className="flex-1 py-[calc((var(--control-sm)-1.375rem)/2)]">
        {filters.map((filter) => (
          <Chip
            key={filter}
            variant={variant}
            onRemove={() => setFilters((all) => all.filter((entry) => entry !== filter))}
          >
            {filter}
          </Chip>
        ))}
      </ChipGroup>
    </div>
  );
}

/**
 * Chips that can be taken away. Press the cross of one: it fades where it stands and the chip
 * after it glides into its place. Add one: it takes its place at the end and seats in.
 */
export const Default: Story = {
  parameters: {
    visual: {
      target: '[data-slot="chip-remove"]',
      motion: [
        {
          name: "leave",
          click: '[data-slot="chip-place"]:nth-child(2) [data-slot="chip-remove"]',
          frames: 8,
        },
        { name: "join", click: '[data-slot="button"]', frames: 8 },
      ],
    },
  },
  render: () => <Filters />,
};

/** Every keyword a quote may carry, in the order the row keeps them: the alphabet's. */
const keywords = [
  "Angebot",
  "Bäckerei",
  "Dringend",
  "Elektro",
  "Mahnung",
  "Rechnung",
  "Rückfrage",
  "Schreinerei",
  "Stammkunde",
];

/**
 * The keywords of a quote in a narrow column, three lines of them, and a line of text under
 * them. The key adds the one taken away last (or „Angebot“), back in its place in the alphabet.
 */
function Keywords({ start = keywords.slice(1) }: { start?: readonly string[] }) {
  const [shown, setShown] = useState(start);
  const [taken, setTaken] = useState<string[]>(() =>
    keywords.filter((word) => !start.includes(word)).reverse(),
  );
  const next = taken[0];
  return (
    <div className="flex w-72 flex-col items-start gap-3">
      <Button
        size="sm"
        variant="quiet"
        disabled={!next}
        onClick={() => {
          if (!next) return;
          setTaken((all) => all.slice(1));
          setShown((all) => keywords.filter((word) => word === next || all.includes(word)));
        }}
      >
        <Icon icon={FilterIcon} size={14} />
        Schlagwort hinzufügen
      </Button>
      <ChipGroup aria-label="Schlagwörter">
        {shown.map((word) => (
          <Chip
            key={word}
            onRemove={() => {
              setShown((all) => all.filter((entry) => entry !== word));
              setTaken((all) => [word, ...all.filter((entry) => entry !== word)]);
            }}
          >
            {word}
          </Chip>
        ))}
      </ChipGroup>
      <Text size="sm" tone="muted">
        Schlagwörter machen ein Angebot in der Suche auffindbar.
      </Text>
    </div>
  );
}

const removeKey = (place: number) =>
  `[data-slot="chip-place"]:nth-child(${place}) [data-slot="chip-remove"]`;

/**
 * Chips over three lines. Take one away and its place is gone at once: the chips after it
 * glide on, the first of a line up into the line above. Add one and those after it glide
 * aside, the last of a line down into the next.
 */
export const Wrapping: Story = {
  parameters: {
    visual: {
      viewport: { width: 360, height: 220 },
      target: '[data-slot="chip-remove"]',
      motion: [
        { name: "leave", click: removeKey(2), frames: 10 },
        { name: "leave-line-end", click: removeKey(3), frames: 10 },
        { name: "join", click: '[data-slot="button"]', frames: 10 },
        // Two taken away within 100ms, and one taken while the row still glides.
        { name: "twice", click: removeKey(2), then: { click: removeKey(3), at: 80 }, frames: 12 },
        { name: "mid-glide", click: removeKey(2), then: { click: removeKey(4), at: 200 } },
        // Taken away and added back while it still fades: it turns round where it stands.
        { name: "back", click: removeKey(2), then: { click: '[data-slot="button"]', at: 90 } },
      ],
    },
  },
  render: () => <Keywords />,
};

/**
 * „Stammkunde“ alone on the last line. Take it away and it fades there while the line keeps
 * its height: the text under the row moves up once it has gone, not while it fades.
 */
export const LastLine: Story = {
  parameters: {
    visual: {
      viewport: { width: 360, height: 220 },
      target: '[data-slot="chip-remove"]',
      motion: [{ name: "leave-last-line", click: removeKey(7), frames: 10 }],
    },
  },
  render: () => (
    <Keywords start={keywords.filter((word) => word !== "Angebot" && word !== "Schreinerei")} />
  ),
};

/** Without a key: something that was chosen and is only shown, with or without a symbol. */
export const Plain: Story = {
  render: () => (
    <ChipGroup aria-label="Angaben">
      <Chip>Offen</Chip>
      <Chip icon={UserIcon}>Schreinerei Huber</Chip>
      <Chip icon={Calendar03Icon}>Seit Oktober</Chip>
      <Chip disabled onRemove={() => {}}>
        Gesperrt
      </Chip>
    </ChipGroup>
  ),
};

/** `variant="flat"`: drawn like a `Badge`, for a row where raised chips would be too much. */
export const Flat: Story = {
  parameters: { visual: { target: '[data-slot="chip-remove"]' } },
  render: () => <Filters variant="flat" />,
};

const states = ["Offen", "Gesendet", "Bezahlt", "Abgelaufen"];

/**
 * A filter whose value can be changed where it stands: one fitting of two keys (`ButtonGroup`),
 * the first opening the values, the second taking the filter away. A pattern made from parts,
 * not a part of its own.
 */
export const FilterRow: Story = {
  parameters: { visual: { viewport: { width: 620, height: 260 }, clip: "viewport" } },
  render: function Render() {
    const [status, setStatus] = useState("Bezahlt");
    return (
      <div className="flex flex-wrap items-center gap-2">
        <ButtonGroup size="sm" aria-label="Filter nach Status">
          <Menu>
            <MenuTrigger render={<Button />}>
              <span className="text-fg-muted">Status</span>
              {status}
              <ChevronDownGlyph width={10} height={10} className="text-fg-muted" />
            </MenuTrigger>
            <MenuContent>
              <MenuRadioGroup value={status} onValueChange={(value: string) => setStatus(value)}>
                {states.map((state) => (
                  <MenuRadioItem key={state} value={state}>
                    {state}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuContent>
          </Menu>
          <Button iconOnly aria-label="Filter nach Status entfernen">
            <CloseGlyph width={8} height={8} />
          </Button>
        </ButtonGroup>
        <Chip onRemove={() => {}}>Schreinerei Huber</Chip>
        <Button size="sm" variant="quiet">
          <Icon icon={FilterIcon} size={14} />
          Filter hinzufügen
        </Button>
      </div>
    );
  },
};

/**
 * The keyboard path, as a test: Tab goes from cross to cross, each named after its chip; Enter
 * takes the chip away, and the focus goes to the chip beside it.
 */
export const Keyboard: Story = {
  render: () => <Filters />,
  play: async ({ canvas, userEvent, step }) => {
    const list = canvas.getByRole("list", { name: "Filter" });

    await step("the key that adds comes first, then each cross, named after its chip", async () => {
      await expect(canvas.getAllByRole("listitem")).toHaveLength(3);
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Filter hinzufügen" })).toHaveFocus();
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Offen Entfernen" })).toHaveFocus();
      await userEvent.tab();
      await expect(
        canvas.getByRole("button", { name: "Schreinerei Huber Entfernen" }),
      ).toHaveFocus();
    });

    await step("Enter takes the chip away, and the focus goes to the next one", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(canvas.getByRole("button", { name: "Seit Oktober Entfernen" })).toHaveFocus();
      await waitFor(() => expect(canvas.getAllByRole("listitem")).toHaveLength(2));
      await expect(list).not.toHaveTextContent("Schreinerei Huber");
    });

    await step("the last chip hands the focus back to the one before it", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(canvas.getByRole("button", { name: "Offen Entfernen" })).toHaveFocus();
      await waitFor(() => expect(canvas.getAllByRole("listitem")).toHaveLength(1));
    });

    await step("a new chip joins the row", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Filter hinzufügen" }));
      await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
      await expect(list).toHaveTextContent("Über 1.000 €");
    });
  },
};

const frames = (count: number) =>
  new Promise<void>((done) => {
    const step = (left: number) =>
      left === 0 ? done() : requestAnimationFrame(() => step(left - 1));
    step(count);
  });

/** Two chips taken away one right after the other both fade where they stood, in their order. */
export const TakenAwayTwice: Story = {
  render: () => <Keywords />,
  play: async ({ canvas, userEvent }) => {
    const list = canvas.getByRole("list", { name: "Schlagwörter" });
    const leaving = () => [
      ...list.querySelectorAll<HTMLElement>('[data-slot="chip-place"][data-leaving]'),
    ];
    await userEvent.click(canvas.getByRole("button", { name: "Dringend Entfernen" }));
    // The row looks a frame later for what has not started to fade.
    await frames(2);
    await userEvent.click(canvas.getByRole("button", { name: "Elektro Entfernen" }));
    await frames(2);
    const both = leaving();
    await expect(both).toHaveLength(2);
    await expect(both[0]).toHaveTextContent("Dringend");
    await expect(both[1]).toHaveTextContent("Elektro");
    await waitFor(() => expect(leaving()).toHaveLength(0));
    await expect(canvas.getAllByRole("listitem")).toHaveLength(6);
  },
};
