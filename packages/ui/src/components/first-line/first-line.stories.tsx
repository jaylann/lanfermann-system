import { Delete02Icon, PencilEdit01Icon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@/components/button/button";
import { Heading } from "@/components/heading/heading";
import { Icon } from "@/components/icon/icon";
import { Text } from "@/components/text/text";
import { statusIcons, statusIconTone } from "@/internal/status-icon";

import { FirstLine } from "./first-line";

const meta = {
  title: "Components/FirstLine",
  component: FirstLine,
  parameters: { visual: { viewport: { width: 360, height: 200 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/**
 * Inside a heading that wraps in a narrow column: the status symbol stands on the first line,
 * centred on it, and the second line runs on under the sentence.
 */
export const InHeading: Story = {
  render: () => (
    <div className="w-72">
      <Heading level={2} size="sub" className="flex items-start gap-2.5">
        <FirstLine>
          <Icon
            icon={statusIcons.warning}
            size={20}
            label="Warnung"
            className={statusIconTone.warning}
          />
        </FirstLine>
        <span className="min-w-0">Zwei Prüfungen antworten seit heute Morgen langsamer.</span>
      </Heading>
    </div>
  ),
};

/**
 * Beside a name that wraps, with `size` naming the text's size: the row's keys stand on the
 * name's first line, a little taller than it, and do not push the row down.
 */
export const BesideText: Story = {
  render: () => (
    <div className="flex w-72 items-start gap-3">
      <Text weight="medium" tone="strong" className="min-w-0 flex-1">
        Zahlungserinnerung an die Schreinerei Mustermann GmbH in Rosenheim
      </Text>
      <FirstLine size="base" className="gap-1">
        <Button variant="quiet" size="sm" iconOnly aria-label="Erinnerung bearbeiten">
          <Icon icon={PencilEdit01Icon} size={14} />
        </Button>
        <Button variant="quiet" size="sm" iconOnly aria-label="Erinnerung löschen">
          <Icon icon={Delete02Icon} size={14} />
        </Button>
      </FirstLine>
    </div>
  ),
};
