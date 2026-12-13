import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState } from "react";
import { expect, fn, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Text } from "@/components/text/text";

import { AudioPlayer, type AudioPlayerHandle, type AudioPlayerProps } from "./audio-player";
import { CLIP_MS, storyClip } from "./story-clip";

const meta = {
  title: "Components/AudioPlayer",
  component: AudioPlayer,
  parameters: {
    visual: {
      viewport: { width: 760, height: 130 },
      target: '[data-slot="player-controls-play"]',
    },
  },
} satisfies Meta;

export default meta;
// Each story makes its own clip and player: no shared `args`.
type Story = StoryObj;

/**
 * A clip that never arrives: the browser waits for its data for good. Pressed play, the player
 * plays and stands still, which is the one way a picture of a playing clip holds still.
 */
function waitingClip(): string {
  return URL.createObjectURL(new MediaSource());
}

/**
 * Plays through the handle. (Taken out of the handle first: the lint rule for stories reads any
 * `.play()` as a story's `play` function called without its context.)
 */
function startPlayer(player: AudioPlayerHandle | null) {
  if (!player) return;
  const { play: start } = player;
  start();
}

type MemoProps = Partial<Pick<AudioPlayerProps, "src" | "peaks" | "onTime" | "reloadSrc">> & {
  /** Where it stands when the story opens, in milliseconds. */
  start?: number;
  /** It plays as the story opens. */
  autoplay?: boolean;
  /**
   * The clip is muted: a browser plays a muted clip without a hand on the page, which a test's
   * synthetic presses are not, and a story that plays by itself does not startle.
   */
  muted?: boolean;
  /** Without the clip's waveform. */
  plain?: boolean;
  /** Takes the player's handle, for a test that seeks from outside. */
  handle?: (player: AudioPlayerHandle | null) => void;
  className?: string;
};

/** A voice memo as a page lists one: its name, then the player. */
function Memo({
  src,
  peaks,
  onTime,
  reloadSrc,
  start,
  autoplay = false,
  muted = false,
  plain = false,
  handle,
  className,
}: MemoProps) {
  const clip = storyClip();
  const player = useRef<AudioPlayerHandle>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const audio = box.current?.querySelector("audio");
    if (audio && muted) audio.muted = true;
    if (start !== undefined) player.current?.seek(start);
    if (autoplay) startPlayer(player.current);
    handle?.(player.current);
  }, [start, autoplay, muted, handle]);

  return (
    <div ref={box} className={className ?? "flex w-[44rem] max-w-full flex-col gap-3"}>
      <Text size="sm" tone="muted">
        Sprachnotiz vom 4. Dezember: Abstimmung mit dem Steuerbüro
      </Text>
      <AudioPlayer
        ref={player}
        src={src ?? clip.src}
        peaks={plain ? undefined : (peaks ?? clip.peaks)}
        duration={CLIP_MS}
        onTime={onTime}
        reloadSrc={reloadSrc}
      />
    </div>
  );
}

/**
 * With the clip's peaks the scrubber is its waveform: what has played in Indigo, the rest in
 * the quiet grey. Paused at 0:42 of 1:24. A key on the waveform glides the played edge to where
 * it seeks, as the plain fill does; press play to hear the clip.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "seek", focus: '[data-slot="slider-thumb"] input', key: "End", frames: 8 },
        { name: "back", focus: '[data-slot="slider-thumb"] input', key: "ArrowLeft", frames: 6 },
      ],
    },
  },
  render: () => <Memo start={42_000} />,
};

/** Without peaks (a clip stored before they were kept) the scrubber is the plain trough. */
export const WithoutPeaks: Story = {
  render: () => <Memo start={42_000} plain />,
};

/** Playing: the first key pauses, and the played edge stands where the clip is at every tick. */
export const Playing: Story = {
  render: () => <WaitingMemo />,
};

/** The memo on a clip that never arrives, made once for the story. */
function WaitingMemo() {
  const [src] = useState(waitingClip);
  return <Memo src={src} start={42_000} autoplay muted />;
}

/**
 * On a phone the time and the waveform take a row of their own above the keys, and the five
 * speeds stand beside the key that plays. Nothing scrolls sideways.
 */
export const Narrow: Story = {
  parameters: { visual: { viewport: { width: 390, height: 170 } } },
  render: () => <Memo start={42_000} className="flex w-[22rem] max-w-full flex-col gap-3" />,
};

/** A clip the browser cannot read says so under the bar, in words and with a symbol. */
export const Failed: Story = {
  render: () => <Memo src="data:audio/wav;base64,AAAA" />,
};

/** What the player of the keyboard test below tells. */
const keyboardTime = fn();

/**
 * The keyboard path, as a test: Tab reaches the key that plays, the scrubber and the speeds. On
 * the scrubber Space plays and pauses, the arrows step five seconds, Home and End go to the
 * ends, and every seek is told to `onTime`.
 */
export const Keyboard: Story = {
  render: () => <Memo start={42_000} onTime={keyboardTime} muted />,
  play: async ({ canvas, userEvent, step }) => {
    keyboardTime.mockClear();
    const scrubber = canvas.getByRole("slider", { name: "Stelle der Wiedergabe" });
    await waitFor(() => expect(scrubber).toHaveAttribute("aria-valuetext", "0:42 von 1:24"));

    await step("Tab lands on the key that plays; there is no key that starts over", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Abspielen" })).toHaveFocus();
      await expect(canvas.queryByRole("button", { name: "Von vorn" })).toBeNull();
    });

    await step("On the scrubber the arrows step five seconds and tell onTime", async () => {
      await userEvent.tab();
      await expect(scrubber).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(keyboardTime).toHaveBeenLastCalledWith(47_000);
      await expect(scrubber).toHaveAttribute("aria-valuetext", "0:47 von 1:24");
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
      await expect(keyboardTime).toHaveBeenLastCalledWith(37_000);
      await expect(scrubber).toHaveAttribute("aria-valuetext", "0:37 von 1:24");
    });

    await step("End and Home go to the ends", async () => {
      await userEvent.keyboard("{End}");
      await expect(keyboardTime).toHaveBeenLastCalledWith(CLIP_MS);
      await expect(scrubber).toHaveAttribute("aria-valuetext", "1:24 von 1:24");
      await userEvent.keyboard("{Home}");
      await expect(keyboardTime).toHaveBeenLastCalledWith(0);
      await expect(scrubber).toHaveAttribute("aria-valuetext", "0:00 von 1:24");
    });

    await step("Space on the scrubber plays, and pauses again", async () => {
      await userEvent.keyboard(" ");
      await waitFor(() => expect(canvas.getByRole("button", { name: "Anhalten" })).toBeVisible());
      await expect(scrubber).toHaveFocus();
      await userEvent.keyboard(" ");
      await waitFor(() => expect(canvas.getByRole("button", { name: "Abspielen" })).toBeVisible());
    });

    await step("Tab enters the speeds, the last stop", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "0,75×" })).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      await userEvent.keyboard(" ");
      await expect(canvas.getByRole("button", { name: "1,25×" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await userEvent.tab();
      await expect(canvas.queryByRole("button", { name: "Leerlauf überspringen" })).toBeNull();
    });
  },
};

/** What the page of the handle test below hears from the player. */
const handleTime = fn();

/** A transcript's word, as the page around a player has one: it seeks there and plays. */
function Transcript() {
  const [player, setPlayer] = useState<AudioPlayerHandle | null>(null);
  return (
    <div className="flex w-[44rem] max-w-full flex-col gap-3">
      <Memo handle={setPlayer} onTime={handleTime} muted className="flex flex-col gap-3" />
      <Button
        variant="secondary"
        className="self-start"
        onClick={() => {
          player?.seek(30_000);
          startPlayer(player);
        }}
      >
        „Die Belege für November“ (0:30)
      </Button>
    </div>
  );
}

/**
 * The handle, as a test: a page seeks with `seek(ms)` and plays with `play()`, as a transcript
 * does when a word is pressed. The player says where it is and tells `onTime` the seek.
 */
export const Handle: Story = {
  render: () => <Transcript />,
  play: async ({ canvas, userEvent, step }) => {
    handleTime.mockClear();
    const scrubber = canvas.getByRole("slider", { name: "Stelle der Wiedergabe" });

    await step("A word seeks to its place and plays from there", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /Belege für November/ }));
      await expect(handleTime).toHaveBeenCalledWith(30_000);
      await waitFor(() => expect(canvas.getByRole("button", { name: "Anhalten" })).toBeVisible());
      await waitFor(() =>
        expect(Number(scrubber.getAttribute("aria-valuenow"))).toBeGreaterThanOrEqual(30_000),
      );
    });

    await step("Pressed again while it plays, play changes nothing", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /Belege für November/ }));
      await expect(canvas.getByRole("button", { name: "Anhalten" })).toBeVisible();
      await userEvent.click(canvas.getByRole("button", { name: "Anhalten" }));
      await waitFor(() => expect(canvas.getByRole("button", { name: "Abspielen" })).toBeVisible());
    });
  },
};

/** The address the expiry test's player reloads: the same clip under another fragment. */
const reloadedSrc = fn((src: string) => `${src}#neu`);

/**
 * A clip whose address expired after it had loaded, as a test: the player loads it again on the
 * same element, from the address `reloadSrc` gives, and goes on playing where it stood, at its
 * speed. Another error soon after says the clip cannot be played.
 */
export const ExpiredSource: Story = {
  render: () => <Memo start={42_000} reloadSrc={reloadedSrc} muted />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    reloadedSrc.mockClear();
    const audio = canvasElement.querySelector("audio");
    if (!audio) throw new Error("no audio element");
    const scrubber = canvas.getByRole("slider", { name: "Stelle der Wiedergabe" });
    await waitFor(() => expect(audio.readyState).toBeGreaterThanOrEqual(1));
    await waitFor(() => expect(scrubber).toHaveAttribute("aria-valuetext", "0:42 von 1:24"));

    await step("It plays at 1.25×", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "1,25×" }));
      await userEvent.click(canvas.getByRole("button", { name: "Abspielen" }));
      await waitFor(() => expect(canvas.getByRole("button", { name: "Anhalten" })).toBeVisible());
    });

    await step("The address expires: it loads again and goes on where it stood", async () => {
      const at = audio.currentTime;
      audio.dispatchEvent(new Event("error"));
      await expect(reloadedSrc).toHaveBeenCalledOnce();
      await expect(audio.src).toMatch(/#neu$/);
      await waitFor(() => expect(audio.readyState).toBeGreaterThanOrEqual(1));
      await waitFor(() => expect(audio.paused).toBe(false));
      await expect(audio.currentTime).toBeGreaterThanOrEqual(at);
      await expect(audio.playbackRate).toBe(1.25);
      await expect(canvas.getByRole("button", { name: "Anhalten" })).toBeVisible();
      await expect(canvas.queryByText(/lässt sich nicht abspielen/)).toBeNull();
    });

    await step("Another error soon after says the clip cannot be played", async () => {
      audio.dispatchEvent(new Event("error"));
      await expect(reloadedSrc).toHaveBeenCalledOnce();
      await waitFor(() => expect(canvas.getByText(/lässt sich nicht abspielen/)).toBeVisible());
      await expect(canvas.getByRole("button", { name: "Abspielen" })).toBeVisible();
    });
  },
};
