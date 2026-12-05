import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect, fireEvent, fn, waitFor } from "storybook/test";

import { PlayerControls, type PlayerControlsProps } from "./player-controls";

const meta = {
  title: "Components/PlayerControls",
  component: PlayerControls,
  parameters: {
    visual: {
      viewport: { width: 1040, height: 110 },
      target: '[data-slot="player-controls-play"]',
    },
  },
} satisfies Meta;

export default meta;
// The bar is driven by the player each story keeps: no shared `args`.
type Story = StoryObj;

type Reports = Pick<
  PlayerControlsProps,
  "onPlay" | "onSeek" | "onSeeking" | "onRestart" | "onSpeed" | "onSkip"
>;

type PlayerProps = {
  /** Where it stands when the story opens, in milliseconds. */
  start: number;
  /** How long it lasts, in milliseconds. */
  duration: number;
  playing?: boolean;
  speed?: number;
  speeds?: readonly number[];
  skip?: boolean;
  /** The time runs on while it plays, a tenth of a second at a time, as a player's does. */
  live?: boolean;
  /** A test's spies, told what the bar reports besides. */
  heard?: Partial<Reports>;
  className?: string;
};

/**
 * A player as the bar expects one: it keeps where it stands, the speed and skipping, and takes
 * every change the bar reports. Only `live` lets the time run, so a still capture stays still.
 */
function Player({
  start,
  duration,
  playing: playingAtFirst = false,
  speed: speedAtFirst = 1,
  speeds,
  skip: skipAtFirst = false,
  live = false,
  heard,
  className,
}: PlayerProps) {
  const [time, setTime] = useState(start);
  const [playing, setPlaying] = useState(playingAtFirst);
  const [speed, setSpeed] = useState(speedAtFirst);
  const [skip, setSkip] = useState(skipAtFirst);
  const ended = time >= duration;
  const running = playing && !ended;

  useEffect(() => {
    if (!live || !running) return;
    const timer = setInterval(() => {
      setTime((before) => Math.min(duration, before + 100 * speed));
    }, 100);
    return () => clearInterval(timer);
  }, [live, running, speed, duration]);

  return (
    <PlayerControls
      playing={running}
      time={time}
      duration={duration}
      speed={speed}
      speeds={speeds}
      skip={skip}
      className={className}
      onPlay={() => {
        heard?.onPlay?.();
        if (ended) setTime(0);
        setPlaying(!running);
      }}
      onSeek={(ms) => {
        heard?.onSeek?.(ms);
        setTime(ms);
      }}
      onSeeking={(ms) => {
        heard?.onSeeking?.(ms);
      }}
      onRestart={() => {
        heard?.onRestart?.();
        setTime(0);
      }}
      onSpeed={(next) => {
        heard?.onSpeed?.(next);
        setSpeed(next);
      }}
      onSkip={(next) => {
        heard?.onSkip?.(next);
        setSkip(next);
      }}
    />
  );
}

/**
 * Paused part way through a recording of 3:10. Wide, it is one row: the keys, the time, the
 * scrubber, the speeds and the key that skips idle time with its words. A key on the scrubber
 * glides the thumb to where it seeks (a press on the trough jumps there, as a player's does);
 * the speed's thumb travels like every segmented control's.
 */
export const Default: Story = {
  parameters: {
    visual: {
      target: '[data-slot="player-controls-play"]',
      motion: [
        { name: "seek", focus: '[data-slot="slider-thumb"] input', key: "End", frames: 8 },
        { name: "speed", click: '[data-slot="segment"][data-value="4"]', frames: 8 },
        { name: "play", click: '[data-slot="player-controls-play"]', frames: 6 },
      ],
    },
  },
  render: () => <Player start={42_000} duration={190_000} skip className="w-[60rem] max-w-full" />,
};

/**
 * Playing at double speed: the first key pauses. Under 56rem the key that skips is a square
 * with its symbol alone, and its words stay its name. While it plays, the thumb stands where
 * the player is at every tick, with no glide behind it.
 */
export const Playing: Story = {
  parameters: { visual: { viewport: { width: 800, height: 110 } } },
  render: () => (
    <Player
      start={74_500}
      duration={190_000}
      playing
      speed={2}
      skip
      className="w-[45rem] max-w-full"
    />
  ),
};

/**
 * On a phone the time and the scrubber take a row of their own above the keys, so the thumb
 * has the whole width to travel. Nothing scrolls sideways, also with an hour on the clock.
 */
export const Narrow: Story = {
  parameters: { visual: { viewport: { width: 390, height: 150 } } },
  render: () => (
    <Player start={3_723_000} duration={4_200_000} speed={4} className="w-[22rem] max-w-full" />
  ),
};

/**
 * The clock runs: press play and watch the thumb go, or pull it while it plays. The bar keeps
 * the thumb under the finger until it is let go, then the player seeks. What follows a finger
 * is judged on a real phone (`bun run storybook:phone`); a capture would catch the clock at a
 * different place each time, so it has none.
 */
export const Live: Story = {
  parameters: { visual: { skip: true } },
  render: () => <Player start={0} duration={95_000} live className="w-[45rem] max-w-full" />,
};

/** Where a pointer presses: the middle of `element`, with the left button of a mouse. */
function pressOn(element: Element) {
  const box = element.getBoundingClientRect();
  return {
    pointerId: 1,
    pointerType: "mouse",
    button: 0,
    buttons: 1,
    isPrimary: true,
    clientX: box.left + box.width / 2,
    clientY: box.top + box.height / 2,
  };
}

/** What the player of the press test below hears from the bar. */
const pressHeard = { onSeek: fn(), onSeeking: fn() };

/**
 * Held while it plays, as a test: a press on the thumb keeps it where it was, though the player
 * goes on underneath, and nothing is sought. Let go without a move, it is where the player is.
 */
export const Held: Story = {
  render: () => (
    <Player
      start={42_000}
      duration={190_000}
      playing
      live
      heard={pressHeard}
      className="w-[45rem] max-w-full"
    />
  ),
  play: async ({ canvas, canvasElement, step }) => {
    for (const spy of Object.values(pressHeard)) spy.mockClear();
    const scrubber = canvas.getByRole("slider", { name: "Stelle der Wiedergabe" });
    const thumb = canvasElement.querySelector('[data-slot="slider-thumb"]');
    const control = canvasElement.querySelector('[data-slot="slider-control"]');
    if (!thumb || !control) throw new Error("The scrubber has no thumb or no control.");
    const value = () => Number(scrubber.getAttribute("aria-valuenow"));

    await step("Pressed, the thumb stays put while the player goes on", async () => {
      await waitFor(() => expect(value()).toBeGreaterThan(42_000));
      const press = pressOn(thumb);
      await fireEvent.pointerDown(thumb, press);
      const pressed = value();
      await new Promise((done) => setTimeout(done, 500));
      await expect(value()).toBe(pressed);
      await expect(canvas.getByRole("button", { name: "Anhalten" })).toBeVisible();
    });

    await step("Let go, it is where the player has got to", async () => {
      const pressed = value();
      const release = { ...pressOn(thumb), buttons: 0 };
      await fireEvent.pointerUp(control, release);
      // What the browser does after the release: the control loses the pointer it held.
      await fireEvent.lostPointerCapture(control, release);
      await waitFor(() => expect(value()).toBeGreaterThan(pressed));
      await expect(pressHeard.onSeek).not.toHaveBeenCalled();
      await expect(pressHeard.onSeeking).not.toHaveBeenCalled();
    });
  },
};

/** What the player of the test below hears from the bar. */
const heard = {
  onPlay: fn(),
  onSeek: fn(),
  onSeeking: fn(),
  onRestart: fn(),
  onSpeed: fn(),
  onSkip: fn(),
};

/**
 * The keyboard path, as a test: every control is a stop for Tab, in the order they stand.
 * Space presses the keys; on the scrubber the arrows seek five seconds, Shift with an arrow and
 * the Page keys thirty, Home and End go to the ends, and the scrubber says where it stands in
 * words. Nothing is reported as held.
 */
export const Keyboard: Story = {
  render: () => (
    <Player start={42_000} duration={190_000} heard={heard} className="w-[60rem] max-w-full" />
  ),
  play: async ({ canvas, userEvent, step }) => {
    for (const spy of Object.values(heard)) spy.mockClear();
    const scrubber = canvas.getByRole("slider", { name: "Stelle der Wiedergabe" });

    await step("Tab lands on the first key, and Space plays and pauses", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Abspielen" })).toHaveFocus();
      await userEvent.keyboard(" ");
      await expect(heard.onPlay).toHaveBeenCalledOnce();
      await expect(canvas.getByRole("button", { name: "Anhalten" })).toHaveFocus();
      await userEvent.keyboard(" ");
      await expect(canvas.getByRole("button", { name: "Abspielen" })).toHaveFocus();
    });

    await step("Tab reaches the key that starts over", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Von vorn" })).toHaveFocus();
    });

    await step("The scrubber says where it stands, and the arrows seek five seconds", async () => {
      await userEvent.tab();
      await expect(scrubber).toHaveFocus();
      await expect(scrubber).toHaveAttribute("aria-valuetext", "0:42 von 3:10");
      await userEvent.keyboard("{ArrowRight}");
      await expect(heard.onSeek).toHaveBeenLastCalledWith(47_000);
      await expect(scrubber).toHaveAttribute("aria-valuetext", "0:47 von 3:10");
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
      await expect(heard.onSeek).toHaveBeenLastCalledWith(37_000);
      await expect(scrubber).toHaveAttribute("aria-valuetext", "0:37 von 3:10");
    });

    await step("Shift with an arrow and the Page keys seek six times as far", async () => {
      await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
      await expect(heard.onSeek).toHaveBeenLastCalledWith(67_000);
      await expect(scrubber).toHaveAttribute("aria-valuetext", "1:07 von 3:10");
      await userEvent.keyboard("{PageDown}");
      await expect(heard.onSeek).toHaveBeenLastCalledWith(37_000);
      await expect(scrubber).toHaveAttribute("aria-valuetext", "0:37 von 3:10");
    });

    await step("End and Home go to the ends", async () => {
      await userEvent.keyboard("{End}");
      await expect(heard.onSeek).toHaveBeenLastCalledWith(190_000);
      await expect(scrubber).toHaveAttribute("aria-valuetext", "3:10 von 3:10");
      await userEvent.keyboard("{Home}");
      await expect(heard.onSeek).toHaveBeenLastCalledWith(0);
      await expect(scrubber).toHaveAttribute("aria-valuetext", "0:00 von 3:10");
      await expect(heard.onSeeking).not.toHaveBeenCalled();
    });

    await step("Tab enters the speeds; an arrow moves there and Space chooses", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "1×" })).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(canvas.getByRole("button", { name: "2×" })).toHaveFocus();
      await userEvent.keyboard(" ");
      await expect(heard.onSpeed).toHaveBeenCalledWith(2);
      await expect(canvas.getByRole("button", { name: "2×" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    await step("Tab reaches the key that skips idle time, and Space turns it on", async () => {
      await userEvent.tab();
      const skip = canvas.getByRole("button", { name: "Leerlauf überspringen" });
      await expect(skip).toHaveFocus();
      await expect(skip).toHaveAttribute("aria-pressed", "false");
      await userEvent.keyboard(" ");
      await expect(heard.onSkip).toHaveBeenCalledWith(true);
      await expect(skip).toHaveAttribute("aria-pressed", "true");
    });
  },
};
