import { Delete02Icon, Download01Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Icon } from "@/components/icon/icon";
import { WordChangeContext } from "@/internal/ease-width";
import type { WordChange as WordChangeWay } from "@/internal/word-change";

import { Button } from "./button";
import { buttonVariants } from "./button-variants";

const meta = {
  title: "Components/Button",
  component: Button,
  args: { children: "Entwurf speichern" },
  parameters: { visual: { viewport: { width: 320, height: 120 } } },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The default: everything that deserves a visible button. */
export const Secondary: Story = {};

/** The committed action of a view. One per view. */
export const Primary: Story = { args: { variant: "primary", children: "Angebot senden" } };

/** The ask. Indigo, at most once per view. */
export const Ask: Story = { args: { variant: "ask", children: "Analyse anfragen" } };

/** Only where the danger is real, and never as the default action. */
export const Danger: Story = { args: { variant: "danger", children: "Angebot löschen" } };

/** An action that should not compete: toolbars, rows, cancel. */
export const Quiet: Story = { args: { variant: "quiet", children: "Abbrechen" } };

export const Disabled: Story = { args: { disabled: true, children: "Gesperrt" } };

const VARIANTS = ["primary", "secondary", "ask", "danger", "quiet"] as const;
const LABELS = {
  primary: "Angebot senden",
  secondary: "Entwurf speichern",
  ask: "Analyse anfragen",
  danger: "Löschen",
  quiet: "Abbrechen",
} as const;

/** Every variant in every size. Icons are 14px in `sm`, 16px in `md`, 18px in `lg`. */
export const Sizes: Story = {
  parameters: { visual: { viewport: { width: 900, height: 300 } } },
  render: () => (
    <div className="grid grid-cols-[auto_repeat(5,auto)] items-center gap-x-4 gap-y-5">
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size} className="contents">
          <span className="pr-4 text-sm text-fg-muted">{size}</span>
          {VARIANTS.map((variant) => (
            <div key={variant}>
              <Button variant={variant} size={size}>
                {variant === "secondary" && (
                  <Icon
                    icon={PencilEdit02Icon}
                    size={size === "sm" ? 14 : size === "lg" ? 18 : 16}
                  />
                )}
                {LABELS[variant]}
              </Button>
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
};

/** German is long. A label never truncates and never wraps; the button grows. */
export const LongLabel: Story = {
  parameters: { visual: { viewport: { width: 420, height: 120 } } },
  render: () => (
    <Button variant="primary">
      <Icon icon={Download01Icon} />
      Auftragsbestätigung herunterladen
    </Button>
  ),
};

/**
 * The action is under way. The spinner takes the label's place, so the width does not jump, and
 * the button keeps focus.
 */
export const Loading: Story = {
  parameters: { visual: { viewport: { width: 560, height: 120 } } },
  render: () => (
    <div className="flex items-center gap-3">
      <Button variant="primary" loading>
        Angebot senden
      </Button>
      <Button loading>Entwurf speichern</Button>
      <Button variant="ask" loading>
        Analyse anfragen
      </Button>
      <Button size="sm" loading>
        Senden
      </Button>
    </div>
  ),
};

/**
 * What was asked for went through: the tick is drawn in the label's place for a moment, at the
 * button's width, as a copy is confirmed.
 */
export const Done: Story = {
  parameters: { visual: { viewport: { width: 560, height: 120 } } },
  render: () => (
    <div className="flex items-center gap-3">
      <Button variant="primary" done>
        Angebot senden
      </Button>
      <Button done>Entwurf speichern</Button>
      <Button size="sm" done>
        Senden
      </Button>
    </div>
  ),
};

/**
 * A label that changes while the button is on screen: with `resize` the button eases to its new
 * width instead of jumping, the button beside it moves along, and the words change smoothly (the
 * ways to pick from are side by side on „Word change“).
 */
export const Resize: Story = {
  parameters: {
    visual: {
      viewport: { width: 480, height: 120 },
      motion: [{ name: "label", click: '[data-step="label"]' }],
    },
  },
  render: function Render() {
    const [all, setAll] = useState(false);
    return (
      <div className="flex items-center gap-3">
        <Button resize data-step="label" onClick={() => setAll(!all)}>
          {all ? "Nur offene Angebote zeigen" : "Alle zeigen"}
        </Button>
        <Button variant="quiet">Abbrechen</Button>
      </div>
    );
  },
};

const WORD_CHANGES: { way: WordChangeWay; name: string }[] = [
  { way: "letters", name: "Buchstaben wandern" },
  { way: "shift", name: "Überblenden und anheben" },
  { way: "blur", name: "Überblenden mit Unschärfe" },
];

/**
 * Three ways for the words of a `resize` button to change, while Justin picks one: the letters
 * both labels share travel to their new places and the others fade (the default), a cross-fade
 * in which the new words rise into place, and a cross-fade through a blur. „Noch einmal
 * abspielen“ changes every label at once; each button does too.
 */
export const WordChange: Story = {
  name: "Word change",
  parameters: {
    visual: {
      viewport: { width: 640, height: 300 },
      motion: [
        { name: "words", click: '[data-step="replay"]' },
        {
          name: "turn",
          click: '[data-step="replay"]',
          then: { click: '[data-step="replay"]', at: 120 },
        },
      ],
    },
  },
  render: () => <WordChangeBoard />,
};

/**
 * The words change for assistive tech at once, the copies drawn while they change are not part
 * of the button's text, and every copy is gone once they have changed, also after a change that
 * turned round half-way.
 */
export const WordChangeEnds: Story = {
  name: "Word change ends",
  render: () => <WordChangeBoard />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const replay = canvas.getByRole("button", { name: "Noch einmal abspielen" });
    const changedAtOnce = async () => {
      await expect(canvas.getAllByRole("button", { name: "Als CSV laden" })).toHaveLength(3);
      await expect(canvas.getAllByRole("button", { name: "Dieses Jahr zeigen" })).toHaveLength(3);
      await expect(canvas.queryAllByRole("button", { name: "Vorjahr zeigen" })).toHaveLength(0);
      for (const button of canvas.getAllByRole("button", { name: "Als CSV laden" })) {
        await expect(button.textContent).toBe("Als CSV laden");
        await expect(button.innerText).toBe("Als CSV laden");
      }
    };
    const allGone = () =>
      waitFor(
        async () => {
          for (const layer of canvasElement.querySelectorAll("[data-slot=ease-width-leaving]")) {
            await expect(layer.childElementCount).toBe(0);
          }
          for (const label of canvasElement.querySelectorAll("[data-slot=ease-width] > span")) {
            await expect(label.getAttribute("data-word")).toBeNull();
          }
        },
        { timeout: 3000 },
      );
    await step("the names change at once", async () => {
      await userEvent.click(replay);
      await changedAtOnce();
    });
    await step("every copy goes once the words have changed", allGone);
    await step("a change that turns round ends as cleanly", async () => {
      await userEvent.click(replay);
      await new Promise((resolve) => setTimeout(resolve, 120));
      await userEvent.click(replay);
      await changedAtOnce();
      await allGone();
    });
  },
};

/** The board of `WordChange`: every way, two buttons each, and a key that changes them all. */
function WordChangeBoard() {
  const [flipped, setFlipped] = useState(false);
  const flip = () => setFlipped(!flipped);
  return (
    <div className="flex flex-col items-start gap-6">
      <div className="grid grid-cols-[auto_auto] items-center gap-x-6 gap-y-4 max-sm:grid-cols-1">
        {WORD_CHANGES.map(({ way, name }) => (
          <WordChangeContext key={way} value={way}>
            <span className="text-sm text-fg-muted max-sm:-mb-2">{name}</span>
            <div className="flex items-center gap-3">
              <Button resize onClick={flip}>
                {flipped ? "Als CSV laden" : "Dieses Jahr zeigen"}
              </Button>
              <Button resize variant="quiet" onClick={flip}>
                {flipped ? "Dieses Jahr zeigen" : "Vorjahr zeigen"}
              </Button>
            </div>
          </WordChangeContext>
        ))}
      </div>
      <Button variant="primary" data-step="replay" onClick={flip}>
        Noch einmal abspielen
      </Button>
    </div>
  );
}

/** One icon, no label: it needs an `aria-label`, and usually a tooltip. */
export const IconOnly: Story = {
  parameters: { visual: { viewport: { width: 420, height: 120 } } },
  render: () => (
    <div className="flex items-center gap-3">
      <Button iconOnly size="sm" aria-label="Bearbeiten">
        <Icon icon={PencilEdit02Icon} size={14} />
      </Button>
      <Button iconOnly aria-label="Bearbeiten">
        <Icon icon={PencilEdit02Icon} />
      </Button>
      <Button iconOnly variant="quiet" aria-label="Löschen">
        <Icon icon={Delete02Icon} />
      </Button>
      <Button iconOnly variant="primary" size="lg" aria-label="Herunterladen">
        <Icon icon={Download01Icon} size={18} />
      </Button>
    </div>
  ),
};

/** A link keeps its own semantics: style an `<a>` with `buttonVariants()`. */
export const AsLink: Story = {
  render: () => (
    <a href="#angebot" className={buttonVariants({ variant: "primary" })}>
      Angebot ansehen
    </a>
  ),
};
