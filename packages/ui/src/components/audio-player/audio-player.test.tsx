import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { AudioPlayer } from "./audio-player";

const draw = (props: Partial<Parameters<typeof AudioPlayer>[0]> = {}) =>
  renderToStaticMarkup(<AudioPlayer src="/memo.mp3" duration={84_000} {...props} />);

describe("AudioPlayer", () => {
  it("plays the clip in the browser's own element, without its controls, loading its length", () => {
    const html = draw();
    expect(html).toContain('<audio src="/memo.mp3" preload="metadata"></audio>');
  });

  it("is a bar with play, the scrubber and the speeds, and no key to start over or skip", () => {
    const html = draw();
    expect(html).toContain('aria-label="Abspielen"');
    expect(html).toContain('aria-label="Stelle der Wiedergabe"');
    expect(html).toContain('aria-valuetext="0:00 von 1:24"');
    expect(html).toContain('aria-label="Tempo"');
    for (const speed of ["0,75×", "1×", "1,25×", "1,5×", "2×"]) expect(html).toContain(speed);
    expect(html).not.toContain("8×");
    expect(html).not.toContain("Von vorn");
    expect(html).not.toContain("Leerlauf überspringen");
  });

  it("draws the scrubber as the waveform only with peaks", () => {
    expect(draw({ peaks: [0.2, 0.8, 0.4] })).toContain('data-slot="player-controls-waveform"');
    expect(draw()).not.toContain("player-controls-waveform");
    expect(draw({ peaks: [] })).not.toContain("player-controls-waveform");
  });

  it("keeps an empty status for a clip that fails, and says nothing before", () => {
    const html = draw();
    expect(html).toContain('<div role="status" data-slot="audio-player-status"></div>');
    expect(html).not.toContain("lässt sich nicht abspielen");
  });

  it("lays out with the given length before the browser reads the clip", () => {
    expect(draw({ duration: 190_000 })).toContain('aria-valuetext="0:00 von 3:10"');
    expect(draw({ duration: Number.NaN })).toContain('aria-valuetext="0:00 von 0:00"');
  });

  it("speaks the provider's language", () => {
    const html = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <AudioPlayer src="/memo.mp3" duration={84_000} />
      </LocaleProvider>,
    );
    expect(html).toContain('aria-label="Play"');
    expect(html).toContain('aria-label="Playback position"');
    expect(html).toContain('aria-valuetext="0:00 of 1:24"');
    expect(html).toContain("0.75×");
  });

  it("takes its own words over the language's, one by one", () => {
    const html = draw({
      words: { position: "Stelle in der Aufnahme", at: (now, total) => `${now} / ${total}` },
    });
    expect(html).toContain('aria-label="Stelle in der Aufnahme"');
    expect(html).toContain('aria-valuetext="0:00 / 1:24"');
    expect(html).toContain('aria-label="Abspielen"');
  });
});
