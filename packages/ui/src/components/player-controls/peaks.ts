/**
 * A clip's peaks as the bars of a waveform at a given width, in CSS pixels. Pure and
 * server-safe; the scrubber's waveform (`waveform.tsx`) draws them, and its tests pin them.
 */

/** A bar's width, in CSS pixels. */
export const BAR_WIDTH = 3;

/** The room a bar takes with the gap after it, in CSS pixels. */
export const BAR_PITCH = 5;

/** The least height of a bar, so silence still draws a line of dots, in CSS pixels. */
export const MIN_BAR = 2;

/** `value` within 0 and 1; anything that is not a finite number counts as silence. */
const loudness = (value: number): number =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

/** How many bars fit in `width` pixels, one per `BAR_PITCH`. */
export function barCount(width: number): number {
  return width > 0 ? Math.floor(width / BAR_PITCH) : 0;
}

/**
 * `peaks` resampled to `count` bars. Fewer bars than peaks take the loudest peak of their share,
 * so a short burst is not averaged away; more bars than peaks repeat the nearest. Each value is
 * kept within 0 and 1, and one that is not a number counts as silence.
 */
export function resample(peaks: readonly number[], count: number): number[] {
  const size = peaks.length;
  if (size === 0 || count <= 0) return [];
  return Array.from({ length: count }, (_, bar) => {
    const from = Math.floor((bar * size) / count);
    const to = Math.max(from + 1, Math.floor(((bar + 1) * size) / count));
    let loudest = 0;
    for (let index = from; index < to; index += 1) {
      loudest = Math.max(loudest, loudness(peaks[index] ?? 0));
    }
    return loudest;
  });
}

/** One bar of the waveform, in the drawing's pixels from its top left corner. */
export type WaveformBar = { x: number; y: number; height: number };

/**
 * The bars for a drawing `width` by `height` pixels: `peaks` resampled to as many bars as fit,
 * each centred in its share of the width (so the time under a bar is the time its middle stands
 * for) and on the drawing's middle line, and as tall as its peak against the loudest one, so a
 * quiet clip still fills the height. None is lower than `MIN_BAR`. No bars without peaks, width
 * or height.
 */
export function barsOf(peaks: readonly number[], width: number, height: number): WaveformBar[] {
  const values = resample(peaks, barCount(width));
  if (values.length === 0 || height <= 0) return [];
  const loudest = Math.max(...values);
  const slot = width / values.length;
  return values.map((value, index) => {
    const share = loudest > 0 ? value / loudest : 0;
    const tall = Math.max(MIN_BAR, Math.min(height, share * height));
    return { x: index * slot + (slot - BAR_WIDTH) / 2, y: (height - tall) / 2, height: tall };
  });
}
