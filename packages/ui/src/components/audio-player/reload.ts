/**
 * How an `AudioPlayer` loads its source again when the address it plays from has expired (a
 * signed URL, or a route that redirects to one): a browser keeps the address a source led to for
 * its later ranges, so a seek or a play long after loading fails, though the clip is fine
 * (hub#1250). The same `<audio>` loads again and goes on where it stood: a new element would lose
 * the leave a press gave it to play on iOS, and would flash the failed state.
 */

/**
 * How long after a reload another error counts as failed rather than expired: 10 minutes. A
 * signed address usually lives 15 minutes or more, and a browser may keep a redirect to it a few
 * minutes, so the address a reload gets has at least 10 left: an error sooner is not an expiry,
 * and loading again would only fail again. Reloads are spaced by time, not by the source playing
 * well again, so they never loop: an error that comes back at the same place (a broken file)
 * would play well after each reload's seek and fail again a moment later.
 */
export const RELOAD_SPACING_MS = 10 * 60_000;

/**
 * What an element's reloads left: when it last loaded its source again, or `failed` once an
 * error went through to the player, which then shows the clip as failed for good.
 */
export type LastReload = number | "failed";

/**
 * Whether an error at `now` loads the source again, given the element's last reload (undefined:
 * never). Once per element, so once per source: the player puts a new `<audio>` in for another
 * `src`. Again only when the last reload's address may have expired too, or the clock went back
 * past it; never after an error went through to the player.
 */
export function reloads(last: LastReload | undefined, now: number): boolean {
  if (last === undefined) return true;
  if (last === "failed") return false;
  return now < last || now - last >= RELOAD_SPACING_MS;
}

/** The parts of an `HTMLMediaElement` a reload uses. */
export type ReloadableMedia = Pick<
  HTMLMediaElement,
  "src" | "currentTime" | "paused" | "pause" | "play" | "load" | "addEventListener"
>;

/**
 * Loads `media` again, from `to` when given (another address for the same clip), else from the
 * address it has, and keeps its place: the position, and playing again when `playing` (whether
 * it played when the error came). The speed stays, since the player sets the element's default
 * rate with it, which a load restores. `seek` is the previous reload's wait for the metadata,
 * which this one drops: its load never came, and it must not move this one. Answers this
 * reload's.
 *
 * `playing` comes from the player, not from `media.paused`: by the time the `<audio>`'s own
 * `error` listener runs, Chromium already reports a clip that was playing as paused, without a
 * `pause` event, so the element can no longer say it played (hub#1250).
 */
export function reloadMedia(
  media: ReloadableMedia,
  to: string | undefined,
  playing: boolean,
  seek?: AbortController,
): AbortController {
  const at = media.currentTime;
  // A load stops the element without a `pause` event; paused first, the player hears it and
  // shows play until the reloaded source plays.
  if (!media.paused) media.pause();
  if (to === undefined) media.load();
  else media.src = to;
  // Before the metadata this is the start position, which the browser seeks to once it has them.
  media.currentTime = at;
  // A browser that dropped it starts from 0; then the seek happens here.
  seek?.abort();
  const next = new AbortController();
  media.addEventListener(
    "loadedmetadata",
    () => {
      if (media.currentTime === 0 && at > 0) media.currentTime = at;
    },
    { once: true, signal: next.signal },
  );
  // A play the browser refuses (no hand on the page) leaves the player paused at its place.
  if (playing) media.play().catch(() => {});
  return next;
}
