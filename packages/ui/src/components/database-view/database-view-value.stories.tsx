import type { Meta, StoryObj } from "@storybook/react-vite";

import { DatabaseViewValue } from "./database-view-value";
import { OptionChip, type OptionChipLook } from "./option-chip";
import { ITEMS, PROPERTIES, STATUS } from "./story-data";
import { type DatabaseOption, databaseOptionColors } from "./types";

const meta = {
  title: "Components/DatabaseViewValue",
  component: DatabaseViewValue,
  parameters: { visual: { viewport: { width: 720, height: 300 } } },
} satisfies Meta<typeof DatabaseViewValue>;

export default meta;
type Story = StoryObj<typeof meta>;

const HUES: Record<string, string> = {
  default: "Ohne Farbe",
  gray: "Grau",
  brown: "Braun",
  orange: "Orange",
  yellow: "Gelb",
  green: "Grün",
  blue: "Blau",
  purple: "Lila",
  pink: "Rosa",
  red: "Rot",
};

const colours: DatabaseOption[] = databaseOptionColors.map((color) => ({
  id: color,
  label: HUES[color] ?? color,
  color,
}));

const phases = STATUS.type === "status" ? STATUS.options : [];

function Row({ look, label }: { look: OptionChipLook; label: string }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-fg-muted">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {colours.map((option) => (
          <OptionChip key={option.id} option={option} look={look} />
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {phases.map((option) => (
          <OptionChip key={option.id} option={option} look={look} />
        ))}
      </div>
    </div>
  );
}

/**
 * Every hue in both looks: filled, the default (the hue's wash, the word in its ink), and the
 * quiet pill with a dot (`dot`). A status shows where it stands in the ring: open, under way,
 * done, drawn in the ink when filled.
 */
export const Options: Story = {
  args: { property: STATUS, value: null },
  parameters: { visual: { viewport: { width: 720, height: 360 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      <Row look="filled" label="Gefüllt" />
      <Row look="dot" label="Punkt" />
    </div>
  ),
};

/** Each kind of value of one record, as a card or the details show it. */
export const Values: Story = {
  args: { property: STATUS, value: null },
  parameters: { visual: { viewport: { width: 720, height: 420 } } },
  render: () => {
    const item = ITEMS[0]!;
    return (
      <dl className="grid grid-cols-[8rem_1fr] items-center gap-x-6 gap-y-3">
        {PROPERTIES.map((property) => (
          <div key={property.id} className="contents">
            <dt className="text-sm text-fg-muted">{property.label}</dt>
            <dd className="flex min-h-7 items-center">
              <DatabaseViewValue property={property} value={item.values[property.id]} />
            </dd>
          </div>
        ))}
        <div className="contents">
          <dt className="text-sm text-fg-muted">Bezahlt (ja)</dt>
          <dd className="flex min-h-7 items-center">
            <DatabaseViewValue property={PROPERTIES[7]!} value />
          </dd>
        </div>
      </dl>
    );
  },
};

/** People in a row: faces only, the names read out and named under the pointer. */
export const Compact: Story = {
  args: { property: PROPERTIES[2]!, value: ["maria", "jonas", "lena"], density: "compact" },
};
