import type { Meta, StoryObj } from "@storybook/react-vite";

import { ForcedChartsBoard, forcedChartsParameters } from "./story-forced-charts";
import { ForcedControlsBoard, forcedControlsParameters } from "./story-forced-controls";
import { InvalidFocusBoard, invalidFocusParameters } from "./story-invalid-focus";
import { PlainTransitionsBoard, plainTransitionsParameters } from "./story-plain-transitions";
import { PlayerControlsBoard, playerControlsParameters } from "./story-player-controls";
import { ScrollBarBoard, scrollBarParameters } from "./story-scroll-bar";
import { TableDividerBoard, tableDividerParameters } from "./story-table-divider";
import { ToolbarNarrowBoard, toolbarNarrowParameters } from "./story-toolbar-narrow";

// The open looks of 5 December 2026, one story per choice: every option side by side at real
// size, named A, B, C, the recommended one marked, in light and dark (or in forced colours).
// The options are drawn by the stories (`story-*.tsx` beside this file), never by changing a
// component. Not part of the library: nothing in `src/index.ts` imports from here.
const meta = {
  title: "Review/Decisions (5 Dec)",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** kit#170, PR #180: how a leaving row of a live table keeps its divider. */
export const TableDivider: Story = {
  name: "#180 Leaving row's divider",
  parameters: tableDividerParameters,
  render: () => <TableDividerBoard />,
};

/** PR #186: the looks `PlayerControls` left pending. */
export const PlayerControls: Story = {
  name: "#186 Player controls",
  parameters: playerControlsParameters,
  render: () => <PlayerControlsBoard />,
};

/** PR #188: the quiet scroll bar of a `ScrollFade`. */
export const QuietScrollBar: Story = {
  name: "#188 Quiet scroll bar",
  parameters: scrollBarParameters,
  render: () => <ScrollBarBoard />,
};

/** kit#192: what an invalid field shows when it takes the keyboard's focus. */
export const InvalidFieldFocus: Story = {
  name: "#192 Focus on an invalid field",
  parameters: invalidFocusParameters,
  render: () => <InvalidFocusBoard />,
};

/** PR #194: which system colour a chart mark takes in forced colours. */
export const ForcedChartMarks: Story = {
  name: "#194 Chart marks in forced colours",
  parameters: forcedChartsParameters,
  render: () => <ForcedChartsBoard />,
};

/** PR #195: a pressed Toggle, Bullet's bands and AppFramePreview's blocks in forced colours. */
export const ForcedControls: Story = {
  name: "#195 Controls in forced colours",
  parameters: forcedControlsParameters,
  render: () => <ForcedControlsBoard />,
};

/** PR #196: the DatabaseView toolbar in a 390px window. */
export const ToolbarAt390: Story = {
  name: "#196 DatabaseView toolbar at 390px",
  parameters: toolbarNarrowParameters,
  render: () => <ToolbarNarrowBoard />,
};

/** The 25 transitions on a plain `duration-150|200|300 ease-out` instead of a spring. */
export const PlainTransitions: Story = {
  name: "Plain transitions or springs",
  parameters: plainTransitionsParameters,
  render: () => <PlainTransitionsBoard />,
};
