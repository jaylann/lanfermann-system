/**
 * The stories' clip: a soft tone in phrases that rise and fall like speech, made in the browser
 * (no audio file in the repository), as a WAV file and as the peaks a page keeps with a stored
 * clip. The same on every load, so the waveform is the same in every picture.
 */

/** Samples per second: enough for a low tone, and a small file. */
const RATE = 8000;

/** The clip's length in milliseconds: a voice memo of 1:24. */
export const CLIP_MS = 84_000;

/** How loud the whole clip plays at most, so the workshop never startles. */
const VOLUME = 0.25;

/** A phrase: when it starts and ends, in seconds, and how loud it is, from 0 to 1. */
type Phrase = { from: number; to: number; loudness: number };

/** Numbers from 0 to 1 that look random but are the same on every load. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

/** Phrases of one to four seconds with short pauses between them, over the whole clip. */
function phrases(): Phrase[] {
  const next = seeded(1018);
  const all: Phrase[] = [];
  let at = 0.4;
  while (at < CLIP_MS / 1000 - 1) {
    const to = Math.min(CLIP_MS / 1000 - 0.3, at + 1 + next() * 3);
    all.push({ from: at, to, loudness: 0.3 + next() * 0.7 });
    // Now and then a longer pause, as someone thinks.
    at = to + 0.2 + next() * (next() > 0.85 ? 2.2 : 0.6);
  }
  return all;
}

/** The clip's samples, each within -1 and 1. */
function wave(): Float32Array {
  const samples = new Float32Array((RATE * CLIP_MS) / 1000);
  const spoken = phrases();
  let phrase = 0;
  for (let index = 0; index < samples.length; index += 1) {
    const second = index / RATE;
    while (phrase < spoken.length && (spoken[phrase]?.to ?? 0) <= second) phrase += 1;
    const now = spoken[phrase];
    if (!now || second < now.from) continue;
    // Within a phrase, four syllables a second, each swelling and fading.
    const share = (second - now.from) / (now.to - now.from);
    const syllable = 0.55 + 0.45 * Math.sin(2 * Math.PI * 4 * second);
    const envelope = Math.sin(Math.PI * share) * syllable * now.loudness;
    const tone =
      0.7 * Math.sin(2 * Math.PI * 220 * second) + 0.3 * Math.sin(2 * Math.PI * 330 * second);
    samples[index] = VOLUME * envelope * tone;
  }
  return samples;
}

/** `samples` as a mono 16-bit PCM WAV file. */
function wavOf(samples: Float32Array): ArrayBuffer {
  const bytes = samples.length * 2;
  const file = new ArrayBuffer(44 + bytes);
  const view = new DataView(file);
  const ascii = (at: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) {
      view.setUint8(at + index, text.charCodeAt(index));
    }
  };
  ascii(0, "RIFF");
  view.setUint32(4, 36 + bytes, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true); // the format block's size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // one channel
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true); // bytes a second
  view.setUint16(32, 2, true); // bytes a sample
  view.setUint16(34, 16, true); // bits a sample
  ascii(36, "data");
  view.setUint32(40, bytes, true);
  samples.forEach((sample, index) => {
    view.setInt16(44 + index * 2, Math.round(Math.max(-1, Math.min(1, sample)) * 0x7fff), true);
  });
  return file;
}

/** The loudest sample of each of `count` even shares of `samples`, within 0 and 1. */
function peaksOf(samples: Float32Array, count: number): number[] {
  return Array.from({ length: count }, (_, share) => {
    const from = Math.floor((share * samples.length) / count);
    const to = Math.max(from + 1, Math.floor(((share + 1) * samples.length) / count));
    let loudest = 0;
    for (let index = from; index < to; index += 1) {
      loudest = Math.max(loudest, Math.abs(samples[index] ?? 0));
    }
    return Math.min(1, loudest);
  });
}

let made: { src: string; peaks: number[] } | undefined;

/**
 * The clip's address (a `blob:` URL, made once and kept while the workshop stands) and its 200
 * peaks, as a page would keep them with a stored clip.
 */
export function storyClip(): { src: string; peaks: number[] } {
  if (made) return made;
  const samples = wave();
  made = {
    src: URL.createObjectURL(new Blob([wavOf(samples)], { type: "audio/wav" })),
    peaks: peaksOf(samples, 200),
  };
  return made;
}
