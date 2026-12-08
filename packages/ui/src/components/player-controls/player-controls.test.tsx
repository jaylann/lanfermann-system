import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { PlayerControls, type PlayerControlsProps } from "./player-controls";

const nothing = () => undefined;

/** A recording of 3:10, paused at 0:42, at double speed, skipping idle time. */
const paused: PlayerControlsProps = {
  playing: false,
  time: 42_000,
  duration: 190_000,
  speed: 2,
  skip: true,
  onPlay: nothing,
  onSeek: nothing,
  onRestart: nothing,
  onSpeed: nothing,
  onSkip: nothing,
};

const draw = (props: Partial<PlayerControlsProps> = {}) =>
  renderToStaticMarkup(<PlayerControls {...paused} {...props} />);

describe("PlayerControls", () => {
  it("names the first key by what a press does", () => {
    expect(draw()).toContain('aria-label="Abspielen"');
    expect(draw()).not.toContain('aria-label="Anhalten"');
    expect(draw({ playing: true })).toContain('aria-label="Anhalten"');
  });

  it("writes the time and says it on the named scrubber", () => {
    const html = draw();
    expect(html).toContain(">0:42</span> / 3:10");
    expect(html).toContain('aria-label="Stelle der Wiedergabe"');
    expect(html).toContain('aria-valuetext="0:42 von 3:10"');
  });

  it("keeps the time within the length", () => {
    expect(draw({ time: 250_000 })).toContain('aria-valuetext="3:10 von 3:10"');
    expect(draw({ time: -1000 })).toContain('aria-valuetext="0:00 von 3:10"');
    expect(draw({ time: Number.NaN })).toContain('aria-valuetext="0:00 von 3:10"');
    expect(draw({ duration: Number.NaN })).toContain('aria-valuetext="0:00 von 0:00"');
  });

  it("offers the speeds under their name, written in the language's numbers", () => {
    const html = draw();
    expect(html).toContain('aria-label="Tempo"');
    for (const speed of ["1×", "2×", "4×", "8×"]) expect(html).toContain(speed);
    const own = draw({ speeds: [0.5, 1, 1.5], speed: 1 });
    expect(own).toContain("0,5×");
    expect(own).not.toContain("8×");
  });

  it("speaks the provider's language", () => {
    const html = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <PlayerControls {...paused} speeds={[0.5, 1]} speed={1} />
      </LocaleProvider>,
    );
    expect(html).toContain('aria-label="Play"');
    expect(html).toContain('aria-label="Start over"');
    expect(html).toContain('aria-label="Playback position"');
    expect(html).toContain('aria-valuetext="0:42 of 3:10"');
    expect(html).toContain("Skip idle time");
    expect(html).toContain("0.5×");
  });

  it("takes its own words over the language's, one by one", () => {
    const html = draw({
      words: { play: "Aufzeichnung abspielen", at: (now, total) => `${now} / ${total}` },
    });
    expect(html).toContain('aria-label="Aufzeichnung abspielen"');
    expect(html).toContain('aria-valuetext="0:42 / 3:10"');
    expect(html).toContain('aria-label="Von vorn"');
    expect(html).toContain("Leerlauf überspringen");
  });

  it("draws the keys that start over and skip only for a player that takes them", () => {
    const html = draw({ onRestart: undefined, onSkip: undefined });
    expect(html).not.toContain("Von vorn");
    expect(html).not.toContain("Leerlauf überspringen");
    expect(html).toContain('aria-label="Abspielen"');
    expect(draw()).toContain("Von vorn");
  });

  it("draws the scrubber as a waveform with peaks, and the plain trough without", () => {
    const wave = draw({ peaks: [0.2, 0.9, 0.5] });
    expect(wave).toContain('data-slot="player-controls-waveform"');
    expect(wave).toContain('aria-valuetext="0:42 von 3:10"');
    // The played share, which the played edge rides on.
    expect(wave).toContain(`--p:${42_000 / 190_000}`);
    expect(draw()).not.toContain("player-controls-waveform");
    expect(draw({ peaks: [] })).not.toContain("player-controls-waveform");
  });
});
