import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, fn, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { Field } from "@/components/field/field";
import { Form } from "@/components/form/form";

import { Slider, SliderControl, SliderLabel, SliderThumb, SliderValue } from "./slider";
import {
  Column,
  courses,
  equity,
  flow,
  hour,
  loudness,
  Marked,
  past,
  quality,
  roof,
  type Setting,
  warmth,
} from "./story-marks";

// What a slider does with its marks, as tests. How it looks: slider-marks.stories.tsx.
const meta = {
  title: "Components/SliderMarksBehaviour",
  component: Slider,
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj;

const thumbOf = (root: HTMLElement, name = roof.name) => within(root).getByRole("slider", { name });
/** The words of a mark: of its layouts one shows, and only that one is in the page's tree. */
const markOf = (root: HTMLElement, name: string | RegExp) =>
  within(root).getByRole("button", { name });
/** The words that show, those of a mark that takes no press among them. */
const wordsIn = (root: Element) =>
  [...root.querySelectorAll<HTMLElement>('[data-slot="slider-mark"]')].filter((words) =>
    words.checkVisibility(),
  );
const middle = (element: Element) => {
  const { left, width, top, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

const changed = fn<(value: number) => void>();
const committed = fn<(value: number) => void>();
const listening = (setting: Setting): Setting => ({
  ...setting,
  onValueChange: (value) => changed(value),
  onValueCommitted: (value) => committed(value),
});
const heard = {
  beforeEach: () => {
    changed.mockClear();
    committed.mockClear();
  },
};

/**
 * The thumb is the one Tab stop. The arrows step and stop on a mark, the page keys go from mark to
 * mark and past the last one to the end, and a mark's name is read out with the value.
 */
export const Keys: Story = {
  ...heard,
  render: () => (
    <div className="w-[560px]">
      <Marked {...listening({ ...roof, step: 5 })} />
      <Button>Weiter</Button>
    </div>
  ),
  play: async ({ canvasElement, canvas, userEvent, step }) => {
    const thumb = thumbOf(canvasElement);
    const press = async (keys: string, text: string) => {
      await userEvent.keyboard(keys);
      await expect(thumb).toHaveAttribute("aria-valuetext", text);
    };
    await step("The name of the mark it stands on is said with the value", async () => {
      await userEvent.tab();
      await expect(thumb).toHaveFocus();
      await expect(thumb).toHaveAttribute("aria-valuetext", "8 cm, heute");
    });
    await step("The arrows go along the steps and stop on a mark they would pass", async () => {
      await press("{ArrowRight}", "10 cm");
      await press("{ArrowRight}", "14 cm, Vorschrift");
      await press("{ArrowRight}", "15 cm");
      await press("{ArrowLeft}", "14 cm, Vorschrift");
      await press("{ArrowLeft}", "10 cm");
      await press("{Shift>}{ArrowRight}{/Shift}", "14 cm, Vorschrift");
      await press("{ArrowDown}", "10 cm");
    });
    await step("The page keys go from mark to mark, and on to the end", async () => {
      await press("{PageUp}", "14 cm, Vorschrift");
      await press("{PageUp}", "20 cm, mindestens");
      await press("{PageUp}", "26 cm, Passivhaus");
      await press("{PageUp}", "30 cm");
      await press("{PageDown}", "26 cm, Passivhaus");
      await press("{Home}", "0 cm");
      await press("{End}", "30 cm");
    });
    await step("Every change is committed with the value it came to", async () => {
      await expect(changed.mock.calls).toEqual(committed.mock.calls);
      await expect(changed.mock.calls.slice(0, 3)).toEqual([[10], [14], [15]]);
    });
    await step("Tab goes past the words", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Weiter" })).toHaveFocus();
    });
  },
};

/** A pointer pulled along the trough, `to` as a value of the scale and `px` beside it. */
function puller(root: HTMLElement, max: number) {
  const control = root.querySelector('[data-slot="slider-control"]')!;
  const box = control.getBoundingClientRect();
  const y = box.top + box.height / 2;
  const travel = box.width - root.querySelector('[data-slot="slider-thumb"]')!.clientWidth;
  const fire = (target: EventTarget, type: string, value: number, px: number) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        ...{ bubbles: true, cancelable: true, isPrimary: true, clientY: y },
        ...{ button: 0, buttons: type === "pointerup" ? 0 : 1 },
        clientX: box.left + (box.width - travel) / 2 + (travel * value) / max + px,
      }),
    );
  return {
    press: (value: number, px = 0) =>
      fire(document.elementFromPoint(middle(control).x, y) ?? control, "pointerdown", value, px),
    pull: (value: number, px = 0) => fire(document, "pointermove", value, px),
    letGo: (value: number, px = 0) => fire(document, "pointerup", value, px),
  };
}

/**
 * A pull rests on a mark it comes within 6px of, and is held there once: past it and back, the
 * values beside it can be had. A press on the trough goes to a mark within 10px.
 */
export const Pull: Story = {
  ...heard,
  render: () => (
    <div className="w-[560px]">
      <Marked {...listening({ ...roof, step: 0.1 })} />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const thumb = thumbOf(canvasElement);
    const { press, pull, letGo } = puller(canvasElement, 30);
    const stands = (value: string) =>
      waitFor(() => expect(thumb).toHaveAttribute("aria-valuenow", value));

    await step("A press near a mark goes to it, one further away does not", async () => {
      press(14, 9);
      await stands("14");
      // A finger trembles as it lets go.
      pull(14, 7);
      pull(14, 12);
      letGo(14, 12);
      await stands("14");
      await expect(committed).toHaveBeenLastCalledWith(14);
      press(17);
      await stands("17");
    });
    await step("Pulled, the thumb rests on a mark it comes near", async () => {
      pull(19);
      await stands("19");
      pull(20, -5);
      await stands("20");
      await expect(thumb).toHaveAttribute("aria-valuetext", "20 cm, mindestens");
      pull(20, 5);
      await stands("20");
    });
    await step("Nothing is reported while it rests", async () => {
      await expect(changed.mock.calls.map(([value]) => value)).toEqual([14, 17, 19, 20]);
    });
    await step("Past it and back it is held no more", async () => {
      pull(21);
      await stands("21");
      pull(20.1);
      await stands("20.1");
    });
    await step("A second finger on the marks changes nothing", async () => {
      const words = markOf(canvasElement, "14 cm Vorschrift");
      await fireEvent.pointerDown(words, { pointerId: 7, isPrimary: false });
      await fireEvent.click(words);
      pull(20.2);
      await stands("20.2");
      pull(20.1);
      await stands("20.1");
      letGo(20.1);
      await expect(committed).toHaveBeenLastCalledWith(20.1);
    });
    await step("The next pull is held again, and let go it keeps the mark", async () => {
      press(24);
      pull(23);
      pull(20, 4);
      await stands("20");
      letGo(20, 4);
      await expect(committed).toHaveBeenLastCalledWith(20);
      await expect(changed).toHaveBeenLastCalledWith(20);
    });
  },
};

/**
 * A press on a mark's words goes there, as a change like any other, and the arrows go on from
 * there. Where the thumb stands the mark says so.
 */
export const Press: Story = {
  ...heard,
  render: () => (
    <div className="w-[560px]">
      <Marked {...listening(roof)} />
    </div>
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    const thumb = thumbOf(canvasElement);
    await step("A press goes to the mark, is reported once and committed", async () => {
      await expect(markOf(canvasElement, "8 cm heute")).toHaveAttribute("aria-current", "true");
      await userEvent.click(markOf(canvasElement, "20 cm mindestens"));
      await expect(thumb).toHaveAttribute("aria-valuetext", "20 cm, mindestens");
      await expect(markOf(canvasElement, "20 cm mindestens")).toHaveAttribute("aria-current");
      await expect(markOf(canvasElement, "8 cm heute")).not.toHaveAttribute("aria-current");
      await expect(changed.mock.calls).toEqual([[20]]);
      await expect(committed.mock.calls).toEqual([[20]]);
    });
    await step("The arrows go on from there", async () => {
      await expect(thumb).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(thumb).toHaveAttribute("aria-valuetext", "21 cm");
    });
    await step("Back to where it stood", async () => {
      await userEvent.click(markOf(canvasElement, "8 cm heute"));
      await expect(thumb).toHaveAttribute("aria-valuetext", "8 cm, heute");
    });
    await step("A press on the mark it stands on changes nothing", async () => {
      changed.mockClear();
      await userEvent.click(markOf(canvasElement, "8 cm heute"));
      await expect(changed).not.toHaveBeenCalled();
    });
  },
};

/** What a press on words would hit: the mouse, a finger, and a screen reader's own press. */
const pressAll = async (words: HTMLElement) => {
  const { x, y } = middle(words);
  const under = document.elementFromPoint(x, y) ?? words;
  for (const target of [under, words])
    for (const pointerType of ["mouse", "touch"]) {
      const at = { clientX: x, clientY: y, pointerType, isPrimary: true, button: 0 };
      await fireEvent.pointerDown(target, { ...at, buttons: 1 });
      await fireEvent.pointerUp(target, at);
      await fireEvent.click(target, at);
    }
  words.click();
};

/**
 * A mark past the end takes no press: it would go to the scale's end, and the thumb on the arrow
 * would read as if the goal were reached. Its words are text, without a link's line, in every
 * layout: beside each other, as a stair, as a list. The others keep their press.
 */
export const PastTheEnd: Story = {
  ...heard,
  render: () => (
    <Column>
      {past.map((setting) => (
        <Marked key={setting.name} {...listening(setting)} />
      ))}
    </Column>
  ),
  play: async ({ canvasElement, step }) => {
    await document.fonts.ready;
    const column = canvasElement.querySelector<HTMLElement>(".flex-col")!;
    const forms = new Set<string>();
    for (const width of [130, 200, 342, 560])
      await step(`${width}px wide`, async () => {
        column.style.width = `${width}px`;
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        for (const { name, marks, max = 100, min = 0 } of past) {
          const slider = thumbOf(canvasElement, name).closest<HTMLElement>('[data-slot="slider"]')!;
          const words = wordsIn(slider);
          await expect(words).toHaveLength(marks.length);
          const on = marks.filter(({ value }) => value >= min && value <= max);
          await expect(within(slider).queryAllByRole("button")).toHaveLength(on.length);
          for (const { label } of marks.filter((mark) => !on.includes(mark))) {
            const one = words.find((each) => each.textContent.includes(label!.split(" ")[0]!))!;
            const tops = new Set(words.map((each) => each.getBoundingClientRect().top));
            const rows = tops.size > 1 ? "stair" : "fan";
            forms.add(getComputedStyle(one).position === "relative" ? "list" : rows);
            for (const part of [one, ...one.querySelectorAll("*")])
              await expect(getComputedStyle(part).textDecorationLine).toBe("none");
            await expect(one).not.toHaveAttribute("tabindex");
            await pressAll(one);
          }
          await expect(changed).not.toHaveBeenCalled();
          await expect(committed).not.toHaveBeenCalled();
        }
      });
    await expect([...forms].toSorted()).toEqual(["fan", "list", "stair"]);
  },
};

/**
 * Whether a mark can be pressed is the page's to say (`press`): one past the end, where the page
 * lets the scale go on to there and hears the mark's own value, also with the thumb at the end
 * already; and one on the scale that is only to be read.
 */
export const PressChosen: Story = {
  ...heard,
  render: function Render() {
    const [value, setValue] = useState(30);
    return (
      <Column className="w-[560px]">
        <Slider
          value={value}
          max={Math.max(40, value)}
          marks={[
            { value: 20, label: "üblich", press: false },
            { value: 64, label: "decken die Miete", goal: true, press: true },
          ]}
          onValueChange={(next) => {
            changed(next);
            setValue(next);
          }}
          onValueCommitted={(next) => committed(next)}
        >
          <SliderLabel>{courses.name}</SliderLabel>
          <SliderControl />
        </Slider>
      </Column>
    );
  },
  play: async ({ canvasElement, userEvent, step }) => {
    const thumb = thumbOf(canvasElement, courses.name);
    await step(
      "One on the scale that takes no press is text, and the thumb stops there",
      async () => {
        await expect(within(canvasElement).getAllByRole("button")).toHaveLength(1);
        await pressAll(wordsIn(canvasElement)[0]!);
        await expect(changed).not.toHaveBeenCalled();
        thumb.focus();
        await userEvent.keyboard("{PageDown}");
        await expect(thumb).toHaveAttribute("aria-valuetext", "20, üblich");
        await expect(wordsIn(canvasElement)[0]).toHaveAttribute("aria-current", "true");
      },
    );
    await step("With the thumb at the end the press still says the mark's value", async () => {
      await userEvent.keyboard("{End}");
      await expect(thumb).toHaveAttribute("aria-valuetext", "40");
      changed.mockClear();
      committed.mockClear();
      await userEvent.click(markOf(canvasElement, "64 decken die Miete"));
      await expect(changed.mock.calls).toEqual([[64]]);
      await expect(committed.mock.calls).toEqual([[64]]);
      await expect(thumb).toHaveAttribute("aria-valuetext", "64, decken die Miete");
      await expect(thumb).toHaveValue("64");
      await expect(thumb).toHaveFocus();
    });
    await step(
      "By the keyboard it is a stop of its own, since the arrows end before it",
      async () => {
        await userEvent.keyboard("{Home}");
        await expect(thumb).toHaveAttribute("aria-valuetext", "0");
        changed.mockClear();
        committed.mockClear();
        await userEvent.tab();
        const goal = () => markOf(canvasElement, "64 decken die Miete");
        await expect(goal()).toHaveFocus();
        await userEvent.keyboard("{Enter}");
        await expect(changed.mock.calls).toEqual([[64]]);
        await expect(committed.mock.calls).toEqual([[64]]);
        // On the scale by now, it is the arrows' again, and the ring is where the focus went.
        await expect(goal()).toHaveAttribute("tabindex", "-1");
        await expect(thumb).toHaveFocus();
        await expect(thumb.matches(":focus-visible")).toBe(true);
      },
    );
  },
};

/**
 * What adding floats leaves over does not put a mark past the end: `0.1 + 0.2` on a scale that ends
 * at 0.3 stands on it. It takes its press, and the page hears the end itself.
 */
export const OnTheEnd: Story = {
  ...heard,
  render: () => (
    <Column className="w-[560px]">
      <Marked
        {...listening({
          name: "Rabatt",
          defaultValue: 0.1,
          max: 0.3,
          step: 0.1,
          marks: [
            { value: 0.1, label: "heute", origin: true },
            { value: 0.1 + 0.2, label: "höchstens", goal: true },
          ],
        })}
      />
    </Column>
  ),
  play: async ({ canvasElement, userEvent }) => {
    await userEvent.click(markOf(canvasElement, "0,3 höchstens"));
    await expect(changed.mock.calls).toEqual([[0.3]]);
    await expect(committed.mock.calls).toEqual([[0.3]]);
    const thumb = thumbOf(canvasElement, "Rabatt");
    await expect(thumb).toHaveAttribute("aria-valuetext", "0,3, höchstens");
    await expect(markOf(canvasElement, "0,3 höchstens")).toHaveAttribute("aria-current", "true");
  },
};

const sent = fn<(values: unknown) => void>();

/**
 * A mark that lies between two steps is a value like any other: the thumb stops on it, and a form
 * sends it as it stands, with the steps on both sides left as they are.
 */
export const BetweenSteps: Story = {
  beforeEach: () => {
    sent.mockClear();
  },
  render: () => (
    <Form className="w-[342px]" onFormSubmit={(values) => sent(values)}>
      <Field name="warm">
        <Marked {...warmth} />
      </Field>
      <Button type="submit">Speichern</Button>
    </Form>
  ),
  play: async ({ canvasElement, canvas, userEvent, step }) => {
    const thumb = thumbOf(canvasElement, "Raumtemperatur");
    await step("The form sends the mark's own value", async () => {
      await userEvent.click(markOf(canvasElement, "18,5 °C nachts"));
      await expect(thumb).toHaveValue("18.5");
      await expect(thumb).toHaveAttribute("aria-valuetext", "18,5 °C, nachts");
      const form = canvasElement.querySelector("form")!;
      await expect(new FormData(form).get("warm")).toBe("18.5");
      await userEvent.click(canvas.getByRole("button", { name: "Speichern" }));
      await expect(sent).toHaveBeenLastCalledWith({ warm: 18.5 });
    });
    await step("The arrows go back onto the steps", async () => {
      thumb.focus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(thumb).toHaveValue("19");
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
      await expect(thumb).toHaveValue("18");
      await userEvent.keyboard("{ArrowRight}");
      await expect(thumb).toHaveValue("18.5");
    });
    await step("Pulled, it keeps to the steps and to the mark between them", async () => {
      const { press, pull, letGo } = puller(canvasElement, 12);
      press(23.3 - 14);
      await waitFor(() => expect(thumb).toHaveValue("23"));
      pull(22.4 - 14);
      await waitFor(() => expect(thumb).toHaveValue("22"));
      letGo(22.4 - 14);
    });
  },
};

/**
 * The end of the scale where the last step to it is a short one, with a mark on it and without: it
 * can be pulled to and sent, and pressed where a mark stands there.
 */
export const ShortLastStep: Story = {
  render: () => (
    <form className="flex w-[342px] flex-col gap-9">
      {[
        { name: "Karton", marks: [{ value: 1310, label: "voller Karton" }] },
        { name: "Palette", marks: [{ value: 1700, label: "ganze Palette", goal: true }] },
      ].map(({ name, marks }) => (
        <Slider key={name} {...{ name, marks }} defaultValue={400} max={1310} step={100}>
          <SliderLabel>{name}</SliderLabel>
          <SliderControl />
        </Slider>
      ))}
    </form>
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    const sentAs = (name: string) => new FormData(canvasElement.querySelector("form")!).get(name);
    for (const [name, words] of [
      ["Karton", "1.310 voller Karton"],
      ["Palette", null],
    ] as const)
      await step(name, async () => {
        const thumb = thumbOf(canvasElement, name);
        const toTheEnd = () =>
          words
            ? userEvent.click(markOf(canvasElement, words))
            : userEvent.type(thumb, "{End}", { skipClick: true });
        thumb.focus();
        await toTheEnd();
        await expect(thumb).toHaveValue("1310");
        await expect(sentAs(name)).toBe("1310");
        await userEvent.keyboard("{ArrowLeft}");
        await expect(thumb).toHaveValue("1300");
        // Again, from the step the input would have rounded it to.
        await toTheEnd();
        await expect(thumb).toHaveValue("1310");
        await userEvent.keyboard("{Home}{End}");
        await expect(sentAs(name)).toBe("1310");
        const slider = thumb.closest<HTMLElement>('[data-slot="slider"]')!;
        const { press, pull, letGo } = puller(slider, 1310);
        press(600);
        pull(1310);
        letGo(1310);
        await waitFor(() => expect(sentAs(name)).toBe("1310"));
      });
  },
};

/**
 * A screen reader or a voice sets the native input at once. A small change is a step, which stops at
 * a mark, a large one goes to what is nearest, a mark between two steps as well.
 */
export const SetAtOnce: Story = {
  render: () => (
    <div className="w-[342px]">
      <Marked
        name="Stückzahl"
        defaultValue={400}
        max={5000}
        step={100}
        marks={[{ value: 3270, label: "ein Container" }]}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const thumb = thumbOf(canvasElement, "Stückzahl");
    for (const [set, stands] of [
      ["3270", "3270"],
      ["900", "900"],
      ["3280", "3270"],
      ["3350", "3300"],
      ["3250", "3270"],
    ] as const) {
      await fireEvent.input(thumb, { target: { value: set } });
      await expect(thumb).toHaveValue(stands);
    }
  },
};

/** Switched off, by itself or by the field around it, the marks can be read and not pressed. */
export const SwitchedOff: Story = {
  render: () => (
    <Column className="w-[342px]">
      <Marked {...roof} disabled />
      <Field disabled>
        <Marked {...equity} />
      </Field>
      <Slider defaultValue={65} max={80} marks={flow.marks}>
        <SliderControl>
          <SliderThumb disabled aria-label="Vorlauf" />
        </SliderControl>
      </Slider>
    </Column>
  ),
  play: async ({ canvasElement, step, userEvent }) => {
    await step("By the slider and by its field", async () => {
      const marks = within(canvasElement).getAllByRole("button").slice(0, 8);
      for (const mark of marks) await expect(mark).toBeDisabled();
      await expect(thumbOf(canvasElement)).toHaveAttribute("aria-valuetext", "8 cm, heute");
    });
    await step("A thumb that is switched off by itself stays where it is", async () => {
      await userEvent.click(markOf(canvasElement, "50 höchstens"));
      await expect(thumbOf(canvasElement, "Vorlauf")).toHaveValue("65");
    });
  },
};

/** The caller's own words for the value come first, the name of the mark after them. */
export const OwnWords: Story = {
  render: () => (
    <Slider
      defaultValue={1}
      max={3}
      step={0.1}
      className="w-[342px]"
      marks={[{ value: 1, text: "9 im Monat", label: "heute" }]}
    >
      <SliderLabel>Aufträge</SliderLabel>
      <SliderValue />
      <SliderControl>
        <SliderThumb getAriaValueText={(_, value) => `${Math.round(value * 9)} Aufträge`} />
      </SliderControl>
    </Slider>
  ),
  play: async ({ canvasElement, userEvent }) => {
    const thumb = thumbOf(canvasElement, "Aufträge");
    await expect(thumb).toHaveAttribute("aria-valuetext", "9 Aufträge, heute");
    await expect(markOf(canvasElement, "9 im Monat heute")).toBeVisible();
    thumb.focus();
    await userEvent.keyboard("{End}");
    await expect(thumb).toHaveAttribute("aria-valuetext", "27 Aufträge");
  },
};

const hard = [roof, quality, equity, hour, ...past];

/**
 * Nothing measures the words, so this does: in every width the real font is as wide as it was
 * reckoned, no words touch or leave the slider, every mark stands under the thumb that is on it,
 * and nothing moves on its way there when the page opens.
 */
export const Placed: Story = {
  render: () => (
    <Column>
      {hard.map((setting) => (
        <Marked key={setting.name} {...setting} />
      ))}
    </Column>
  ),
  play: async ({ canvasElement, step }) => {
    await expect(canvasElement.getAnimations({ subtree: true })).toHaveLength(0);
    await document.fonts.ready;
    const column = canvasElement.querySelector<HTMLElement>(".flex-col")!;
    for (const width of [130, 250, 342, 400, 480, 560, 760])
      await step(`${width}px wide`, async () => {
        column.style.width = `${width}px`;
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        for (const slider of column.querySelectorAll('[data-slot="slider"]')) {
          const edge = slider.getBoundingClientRect();
          const marks = wordsIn(slider);
          const boxes = marks.map((mark) => mark.getBoundingClientRect());
          for (const [index, mark] of marks.entries()) {
            const box = boxes[index]!;
            // `minWidth` is what was reckoned. A plain screen on Linux sets every letter on a whole
            // pixel, which adds up to 3px; more, and it is another font.
            const reckoned = Number.parseFloat(getComputedStyle(mark).minWidth);
            // In a list nothing is: there they wrap at the trough's ends.
            await expect(box.width).toBeLessThanOrEqual(reckoned ? reckoned + 4 : edge.width + 2);
            await expect(box.left).toBeGreaterThanOrEqual(edge.left - 4);
            await expect(box.right).toBeLessThanOrEqual(edge.right + 4);
            for (const other of boxes.slice(index + 1)) {
              const apart =
                Math.max(other.left - box.right, box.left - other.right) >= 0 ||
                Math.max(other.top - box.bottom, box.top - other.bottom) >= 0;
              await expect(apart).toBe(true);
            }
          }
          const lit = marks.findIndex((mark) => mark.hasAttribute("aria-current"));
          const pin = marks[lit]!.closest("[data-tiers]")!.children[lit]!.querySelector(
            "circle, svg line:last-child",
          );
          const face = slider.querySelector('[data-slot="slider-thumb-seat"]')!;
          // Where the start and the goal would touch, both give way.
          const off = Math.abs(middle(pin!).x - middle(face).x);
          await expect(off).toBeLessThanOrEqual(width < 200 ? 3 : 1.5);
        }
      });
  },
};

/**
 * Under a finger (forced here with `data-pointer="coarse"`) every mark has a target of 44px that no
 * other reaches into: not its neighbour's, and not the trough's, which keeps its own.
 */
export const TouchMarks: Story = {
  render: () => (
    <div data-pointer="coarse">
      <Column className="w-[342px]">
        {hard.map((setting) => (
          <Marked key={setting.name} {...setting} />
        ))}
        <Marked {...loudness} />
      </Column>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const misses: string[] = [];
    const probe = (element: Element, name: string, width: number, height: number) => {
      element.scrollIntoView({ block: "center" });
      const { x, y } = middle(element);
      for (const across of [-width / 2 + 1, 0, width / 2 - 1])
        for (const down of [-21, 0, 21]) {
          const hit = document.elementFromPoint(x + across, y + down * (height / 44));
          if (!hit || !element.contains(hit))
            misses.push(`${name} at ${across}, ${down}: ${hit?.textContent || hit?.className}`);
        }
    };
    for (const slider of canvasElement.querySelectorAll('[data-slot="slider"]')) {
      const marks = within(slider as HTMLElement).getAllByRole("button");
      for (const mark of marks)
        probe(
          mark,
          mark.textContent,
          Math.max(44, mark.offsetWidth),
          Math.max(44, mark.offsetHeight),
        );
      const control = slider.querySelector<HTMLElement>('[data-slot="slider-control"]')!;
      probe(control, "Trog", control.offsetWidth, 44);
    }
    await expect(misses).toEqual([]);
  },
};
