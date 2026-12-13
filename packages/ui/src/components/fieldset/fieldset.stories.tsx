import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

import { Field, FieldLabel } from "@/components/field/field";
import { Input } from "@/components/input/input";
import { Text } from "@/components/text/text";

import { Fieldset, FieldsetLegend } from "./fieldset";

const meta = {
  title: "Components/Fieldset",
  component: Fieldset,
  parameters: { visual: { viewport: { width: 440, height: 300 } } },
} satisfies Meta<typeof Fieldset>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One name over several fields that belong together. */
export const Default: Story = {
  render: () => (
    <Fieldset className="w-96">
      <FieldsetLegend>Rechnungsadresse</FieldsetLegend>
      <Field>
        <FieldLabel>Straße und Hausnummer</FieldLabel>
        <Input defaultValue="Werkstattweg 12" />
      </Field>
      <div className="grid grid-cols-[7rem_1fr] gap-3">
        <Field>
          <FieldLabel>PLZ</FieldLabel>
          <Input defaultValue="83022" inputMode="numeric" />
        </Field>
        <Field>
          <FieldLabel>Ort</FieldLabel>
          <Input defaultValue="Rosenheim" />
        </Field>
      </div>
    </Fieldset>
  ),
};

/** A group that may be left empty: the quiet „Optional“ beside its legend. */
function OptionalGroup() {
  return (
    <Fieldset className="w-96" aria-describedby="further-domains-help">
      <FieldsetLegend optional className="text-control">
        Weitere Domains
      </FieldsetLegend>
      <Text id="further-domains-help" size="sm" tone="muted">
        Jede leitet auf die erste weiter.
      </Text>
      <Field>
        <FieldLabel>Domain 1</FieldLabel>
        <Input defaultValue="kornprobst.de" spellCheck={false} />
      </Field>
    </Fieldset>
  );
}

/**
 * An optional group: the mark stands in its legend, hidden from assistive tech, which hears
 * „Optional.“ before the group's description instead.
 */
export const Optional: Story = {
  parameters: { visual: { viewport: { width: 440, height: 200 } } },
  render: () => <OptionalGroup />,
};

/** As a test: the group is named by its legend alone and described „Optional.“ first. */
export const OptionalNames: Story = {
  name: "Optional names",
  render: () => <OptionalGroup />,
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Weitere Domains" });
    await waitFor(() =>
      expect(group).toHaveAccessibleDescription("Optional. Jede leitet auf die erste weiter."),
    );
  },
};
