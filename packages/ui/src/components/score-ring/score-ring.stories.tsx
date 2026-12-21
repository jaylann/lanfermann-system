import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Card, CardContent } from "@/components/card/card";

import { ScoreRing } from "./score-ring";

const meta = {
  title: "Components/ScoreRing",
  component: ScoreRing,
  parameters: { visual: { viewport: { width: 560, height: 200 } } },
} satisfies Meta<typeof ScoreRing>;

export default meta;
type Story = StoryObj;

/** The four scores of a Lighthouse report: each ring in the tone of the band its score falls in. */
export const Default: Story = {
  render: () => (
    <div className="grid w-[480px] grid-cols-4 gap-4">
      <ScoreRing value={96} label="Performance" />
      <ScoreRing value={74} label="Barrierefreiheit" />
      <ScoreRing value={45} label="Best Practices" />
      <ScoreRing value={100} label="SEO" />
    </div>
  ),
};

/** The edges of the bands: 90 is good, 50 needs work, and nothing scored is an empty ring. */
export const Bands: Story = {
  parameters: { visual: { viewport: { width: 720, height: 200 } } },
  render: () => (
    <div className="grid w-[640px] grid-cols-6 gap-4">
      <ScoreRing value={100} label="100" />
      <ScoreRing value={90} label="90" />
      <ScoreRing value={89} label="89" />
      <ScoreRing value={50} label="50" />
      <ScoreRing value={49} label="49" />
      <ScoreRing value={0} label="0" />
    </div>
  ),
};

/** Not measured: a dashed ring, and under the label why there is no score. */
export const NotMeasured: Story = {
  parameters: { visual: { viewport: { width: 560, height: 230 } } },
  render: () => (
    <div className="grid w-[480px] grid-cols-4 gap-4">
      <ScoreRing value={91} label="Performance" />
      <ScoreRing value={null} label="Barrierefreiheit" />
      <ScoreRing value={null} label="Best Practices" reason="Die Seite hat nicht geantwortet." />
      <ScoreRing value={88} label="SEO" />
    </div>
  ),
};

/** `sm` in a card or a pane, `md` at the head of a page. */
export const Sizes: Story = {
  parameters: { visual: { viewport: { width: 560, height: 220 } } },
  render: () => (
    <div className="flex w-[480px] items-start gap-10">
      <ScoreRing size="sm" value={74} label="Klein" />
      <ScoreRing size="md" value={74} label="Mittel" />
      <ScoreRing size="sm" value={null} label="Klein, ohne Wert" />
      <ScoreRing size="md" value={null} label="Mittel, ohne Wert" />
    </div>
  ),
};

/** Bands of its own: a share of tests that passed, where under 80 is already poor. */
export const OwnBands: Story = {
  render: () => (
    <div className="grid w-[360px] grid-cols-3 gap-4">
      {[99, 92, 71].map((value) => (
        <ScoreRing
          key={value}
          value={value}
          label="Tests bestanden"
          bands={[
            { from: 98, tone: "success", label: "Alle grün" },
            { from: 80, tone: "warning", label: "Einige rot" },
            { tone: "danger", label: "Viele rot" },
          ]}
        />
      ))}
    </div>
  ),
};

/**
 * Four in a row on a phone, in a card: a long label is hyphenated under its ring, where the
 * page names its language (`lang`), as an app's page does.
 */
export const Phone: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 390, height: 260 } } },
  render: () => (
    <Card lang="de">
      <CardContent className="grid grid-cols-4 gap-2">
        <ScoreRing size="sm" value={96} label="Performance" />
        <ScoreRing size="sm" value={74} label="Barrierefreiheit" />
        <ScoreRing size="sm" value={null} label="Best Practices" />
        <ScoreRing size="sm" value={100} label="SEO" />
      </CardContent>
    </Card>
  ),
};

/** Assistive tech reads a meter: the score, and the band's word, which the colour only repeats. */
export const Read: Story = {
  render: () => (
    <div className="grid w-[360px] grid-cols-3 gap-4">
      <ScoreRing value={74} label="Performance" />
      <ScoreRing value={96} label="SEO" />
      <ScoreRing value={null} label="Barrierefreiheit" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const performance = canvas.getByRole("meter", { name: "Performance" });
    await expect(performance).toHaveAttribute("aria-valuenow", "74");
    await expect(performance).toHaveAttribute("aria-valuetext", "74, Mittel");
    await expect(canvas.getByRole("meter", { name: "SEO" })).toHaveAttribute(
      "aria-valuetext",
      "96, Gut",
    );
    await expect(canvas.getAllByRole("meter")).toHaveLength(2);
    await expect(canvas.getByText(/Barrierefreiheit/)).toHaveTextContent("Nicht gemessen");
  },
};
