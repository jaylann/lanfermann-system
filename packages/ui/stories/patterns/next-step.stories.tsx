import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { HOLD, NextCards, NextSteps, NextStepsLoading } from "./next-step";
import { alone, elsewhere, few, finished, steps } from "./story-next-step";

const meta = {
  title: "Patterns/Next step",
  parameters: { layout: "fullscreen", visual: { viewport: { width: 1180, height: 1060 } } },
  decorators: [
    (Story) => (
      <div className="p-8 max-sm:p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj;

const at = (width: number, height: number) => ({ visual: { viewport: { width, height } } });

/**
 * What a school could do to use less energy: one step to take now, three after it, and the rest. One
 * brings four times as much as the next, one stands high though nobody knows what it brings, two have
 * an amount nobody has checked, somebody is at one already, and one is done.
 */
export const Default: Story = {
  parameters: {
    visual: {
      target: "[data-slot='card-link']",
      motion: [
        { name: "press", press: "[data-slot='card-link']", frames: 4 },
        { name: "row", hover: "[data-slot='card-row'] [data-slot='card-link']", frames: 4 },
      ],
    },
  },
  render: () => <NextSteps steps={steps} />,
};

/** On a phone the three sizes stand one under the other, and a row says its amount in full. */
export const Phone: Story = {
  parameters: at(390, 2130),
  render: () => <NextSteps steps={steps} />,
};

/** Two after the first share the width, and one of them has nothing that proves it. */
export const Few: Story = {
  name: "Two after it",
  parameters: at(1180, 660),
  render: () => <NextSteps steps={few} />,
};

/** One step alone, with a short title, no proof and no amount. */
export const Alone: Story = {
  name: "One alone",
  parameters: at(1180, 330),
  render: () => <NextSteps steps={alone} />,
};

/** What was just answered stays where it is, quiet, and can be taken back. */
export const Done: Story = {
  parameters: at(1180, 340),
  render: () => <NextSteps steps={finished} answered="fenster" />,
};

/** Nothing to do: the place says so, and what will stand there. */
export const Nothing: Story = {
  parameters: at(1180, 210),
  render: () => <NextSteps steps={[]} />,
};

/** The steps are on their way. */
export const Loading: Story = {
  parameters: at(1180, 660),
  render: () => <NextStepsLoading />,
};

/** The page of one step is on its way: its card stays down until it is there. */
export const Opening: Story = {
  parameters: at(1180, 330),
  render: () => <NextCards steps={steps.slice(1, 4)} opening="heizkessel" />,
};

/** The next exercise of a course, the next bill, a set-up and a service that is due. */
export const Elsewhere: Story = {
  name: "In other places",
  parameters: at(1180, 560),
  render: () => <NextCards steps={elsewhere} />,
};

const [first, second, third, fourth, fifth] = steps.map(({ title }) => title);

/** The names of the cards and rows that open, in their order. */
const opens = (canvas: HTMLElement) =>
  within(canvas)
    .queryAllByRole("link")
    .map((link) => link.textContent);

/** The keys of the first step come before the cards, and each card and row is one stop that opens. */
export const Keyboard: Story = {
  tags: ["visual-skip"],
  render: () => <NextSteps steps={steps} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await step("tab goes through the keys, then from card to card", async () => {
      for (const name of ["Hausmeister beauftragen", "Schon erledigt", "Nicht jetzt"]) {
        await userEvent.tab();
        await expect(canvas.getByRole("button", { name })).toHaveFocus();
      }
      for (const title of [second, third, fourth, fifth]) {
        await userEvent.tab();
        await expect(canvas.getByRole("link", { name: title })).toHaveFocus();
      }
    });
    await step("enter follows the link of the card", async () => {
      const link = canvas.getByRole("link", { name: second });
      let followed = "";
      link.addEventListener("click", (event) => {
        event.preventDefault();
        followed = link.getAttribute("href") ?? "";
      });
      link.focus();
      await userEvent.keyboard("{Enter}");
      await expect(followed).toBe("#heizkessel");
    });
    await step("a press on a drawing lands on the link too", async () => {
      const drawings = canvasElement.querySelectorAll("li [data-slot=rank], li [role=img]");
      await expect(drawings.length).toBeGreaterThan(4);
      for (const drawing of drawings) {
        drawing.scrollIntoView({ block: "center" });
        const { left, top, width, height } = drawing.getBoundingClientRect();
        const hit = document.elementFromPoint(left + width / 2, top + height / 2);
        await expect(hit).toHaveAttribute("data-slot", "card-link");
      }
    });
  },
};

/** Five that are open, one begun and one done. */
const some = steps.filter(({ state }, at) => at < 5 || state);
const secondPressIsOver = () => new Promise((over) => setTimeout(over, HOLD + 20));

/** What the keys of the first step do, down to the last one, and where the focus is then. */
export const Answers: Story = {
  tags: ["visual-skip"],
  render: () => <NextSteps steps={some} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const key = (name: string) => canvas.getByRole("button", { name });
    const now = () => canvas.getAllByRole("heading", { level: 3 })[0]!.textContent;
    const place = () => canvas.getAllByRole("region")[0]!;
    const said = () => canvas.getByRole("status").textContent;
    await step("done: it keeps its place and can be taken back", async () => {
      await userEvent.click(key("Schon erledigt"));
      await expect(key("Rückgängig machen")).toHaveFocus();
      await expect(place()).toHaveAccessibleName("Gerade erledigt");
      await expect(now()).toBe(first!);
      await expect(said()).toBe(`Erledigt: ${first}`);
      await secondPressIsOver();
      await userEvent.keyboard("{Enter}");
      await expect(key("Schon erledigt")).toHaveFocus();
      await expect(place()).toHaveAccessibleName("Als Nächstes");
    });
    await step("not now: the next one takes its place, it waits behind the open ones", async () => {
      await secondPressIsOver();
      await userEvent.click(key("Nicht jetzt"));
      await expect(now()).toBe(second!);
      await expect(key("Nicht jetzt")).toHaveFocus();
      await expect(said()).toBe(`Als Nächstes: ${second}`);
      await expect(opens(canvasElement).slice(0, 3)).toEqual([third, fourth, fifth]);
      const [begun, done] = some.filter(({ state }) => state).map(({ title }) => title);
      await expect(opens(canvasElement).slice(-3)).toEqual([first, begun, done]);
    });
    await step("the main key: it is in hand, and the second of two presses is lost", async () => {
      await secondPressIsOver();
      await userEvent.click(key("Heizungsbauer beauftragen"));
      await expect(place()).toHaveFocus();
      await userEvent.click(key("Zum nächsten Schritt"));
      await expect(now()).toBe(second!);
      await expect(place()).toHaveAccessibleName("Jetzt in Arbeit");
      await expect(said()).toBe(`In Arbeit: ${second}`);
    });
    await step("on from there: it goes to the rows, and the next one has its own key", async () => {
      await secondPressIsOver();
      await userEvent.click(key("Zum nächsten Schritt"));
      await expect(now()).toBe(third!);
      await expect(place()).toHaveFocus();
      await userEvent.tab();
      await expect(key("Installateur rufen")).toHaveFocus();
      const row = canvas.getByRole("link", { name: second }).closest("li")!;
      await expect(row).toHaveTextContent("in Arbeit");
    });
    await step("the last one: nothing is lost, and there is nothing to go on to", async () => {
      for (;;) {
        await secondPressIsOver();
        await userEvent.click(key("Schon erledigt"));
        const on = canvas.queryByRole("button", { name: "Zum nächsten Schritt" });
        if (!on) break;
        await secondPressIsOver();
        await userEvent.click(on);
      }
      await expect(canvas.getAllByRole("button")).toEqual([key("Rückgängig machen")]);
      await expect(key("Rückgängig machen")).toHaveFocus();
      await expect(new Set(opens(canvasElement)).size).toBe(some.length - 1);
    });
  },
};
