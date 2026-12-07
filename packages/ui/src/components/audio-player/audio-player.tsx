"use client";

import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import {
  type ComponentProps,
  type KeyboardEvent,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

import { Icon } from "@/components/icon/icon";
import {
  PlayerControls,
  type PlayerControlsWords,
} from "@/components/player-controls/player-controls";
import { clampTime, lengthOf } from "@/components/player-controls/scrub";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

/** The speeds offered: a little slower, as recorded, and faster for listening through. */
const audioSpeeds: readonly number[] = [0.75, 1, 1.25, 1.5, 2];

/** The words an `AudioPlayer` says on its own (`words`). */
export type AudioPlayerWords = Pick<
  PlayerControlsWords,
  "play" | "pause" | "speed" | "position" | "at"
> & {
  /** Said under the bar when the browser cannot load or play the clip. */
  failed: string;
};

/** What a page does to the player from outside: a transcript's word seeks, and plays from there. */
export type AudioPlayerHandle = {
  /** Goes to `ms` (kept within the clip), as a press on the scrubber does, and tells `onTime`. */
  seek: (ms: number) => void;
  /** Plays from where it stands; nothing while it plays already. */
  play: () => void;
};

export type AudioPlayerProps = Omit<ComponentProps<"div">, "children" | "ref"> & {
  /** Where the clip is loaded from. Another `src` starts the player afresh. */
  src: string;
  /**
   * The clip's loudness from start to end, for the waveform: each value within 0 and 1 (0 is
   * silence), any number of them, evenly spaced over the clip. About 200, worked out once when
   * the clip is stored and kept with it, so the page never decodes audio to draw. Without them
   * the scrubber is the plain trough. See `PlayerControls`' `peaks`.
   */
  peaks?: readonly number[];
  /**
   * The clip's length in milliseconds, so the bar is laid out before the browser has read the
   * clip. When the browser reads another length, that one counts.
   */
  duration: number;
  /** Any of the player's own words, in place of the language's (`AudioPlayerWords`). */
  words?: Partial<AudioPlayerWords>;
  /**
   * Called with the position in milliseconds while it plays (a few times a second, as the
   * browser reports it) and after each seek, for a transcript that follows the clip.
   */
  onTime?: (ms: number) => void;
  /** Takes the player's `AudioPlayerHandle`, for a page that seeks or plays from outside. */
  ref?: Ref<AudioPlayerHandle>;
};

/**
 * A recording with the library's control bar (`PlayerControls`): play and pause, the time, the
 * scrubber, drawn as the clip's waveform when `peaks` are given, and the speeds from 0.75× to
 * 2×. The browser's own `<audio>` plays it, without its controls, and only its length is loaded
 * before the first press.
 *
 * With the scrubber focused, Space plays and pauses, the arrows step five seconds and Home and
 * End go to the ends. It binds no keys of the page. A clip that cannot be loaded or played says
 * so under the bar (`failed`), in words and with a symbol.
 *
 * Name it where it stands („Sprachnotiz: Abstimmung mit dem Steuerbüro“); the bar's keys are
 * named by what a press does, in the language's words unless `words` gives them.
 */
export function AudioPlayer(props: AudioPlayerProps) {
  return <Player key={props.src} {...props} />;
}

function Player({
  src,
  peaks,
  duration,
  words: wordsProp,
  onTime,
  ref,
  className,
  onKeyDown,
  ...props
}: AudioPlayerProps) {
  const { messages } = useLocale();
  const words: AudioPlayerWords = {
    ...messages.playerControls,
    ...messages.audioPlayer,
    ...wordsProp,
  };
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [measured, setMeasured] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const length = measured ?? lengthOf(duration);

  // A clip that failed before the page was hydrated has sent its `error` event to no one.
  useEffect(() => {
    if (audio.current?.error) setFailed(true);
  }, []);

  /** Takes the element's position as the player's, and tells `onTime`. */
  const follow = () => {
    const element = audio.current;
    if (!element) return;
    const ms = Math.round(element.currentTime * 1000);
    setTime(ms);
    onTime?.(ms);
  };

  const seek = (ms: number) => {
    const element = audio.current;
    if (!element) return;
    const to = clampTime(ms, length);
    element.currentTime = to / 1000;
    setTime(to);
    onTime?.(to);
  };

  const toggle = () => {
    const element = audio.current;
    if (!element) return;
    if (!element.paused) {
      element.pause();
      return;
    }
    if (element.ended || element.currentTime * 1000 >= length) element.currentTime = 0;
    // A refused start (the browser's autoplay rule, a clip it cannot read) leaves the player
    // paused; a clip it cannot read says so.
    element.play().catch(() => {
      setPlaying(false);
      if (element.error) setFailed(true);
    });
  };

  useImperativeHandle(ref, () => ({
    seek,
    play: () => {
      if (audio.current?.paused) toggle();
    },
  }));

  /** Space on the scrubber plays and pauses; held down, it repeats, and one press is one toggle. */
  const onScrubberSpace = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== " ") return;
    if (!(event.target instanceof Element)) return;
    if (!event.target.closest('[data-slot="slider-thumb"]')) return;
    event.preventDefault();
    if (!event.repeat) toggle();
  };

  return (
    <div
      data-slot="audio-player"
      className={cn("flex flex-col", className)}
      onKeyDown={onScrubberSpace}
      {...props}
    >
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={follow}
        onTimeUpdate={follow}
        onSeeked={follow}
        onDurationChange={(event) => {
          const seconds = event.currentTarget.duration;
          if (Number.isFinite(seconds) && seconds > 0) setMeasured(Math.round(seconds * 1000));
        }}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
      <PlayerControls
        playing={playing}
        time={time}
        duration={length}
        speed={speed}
        speeds={audioSpeeds}
        peaks={peaks}
        words={words}
        onPlay={toggle}
        onSeek={seek}
        onSpeed={(next) => {
          setSpeed(next);
          const element = audio.current;
          if (!element) return;
          element.defaultPlaybackRate = next;
          element.playbackRate = next;
        }}
      />
      {/* Always there, so what comes into it is announced. */}
      <div role="status" data-slot="audio-player-status">
        {failed ? (
          <p
            data-slot="audio-player-failed"
            className="flex items-start gap-1.5 pt-2 text-sm text-danger"
          >
            <Icon icon={AlertCircleIcon} size={14} className="mt-[0.2rem] shrink-0" />
            <span>{words.failed}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
