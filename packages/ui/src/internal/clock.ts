/**
 * The page's clocks, read through `useSyncExternalStore`: one per period, shared by everyone who
 * reads it. A page with a hundred rows of „vor 5 Minuten“ (`RelativeTime`) or a hundred tiles
 * that count seconds (`useNow(1000)`) keeps one timer, not a hundred.
 *
 * A clock ticks on the whole periods of the wall clock while someone listens: one of a second on
 * the second, one of a minute on the minute (counted from the epoch, so in UTC), and every reader
 * of a period turns over at the same moment. In a tab that is hidden it stops, and it ticks at
 * once when the tab comes back. Browser only: the server has no clock to read.
 */

/** The longest wait a timer keeps: `setTimeout` runs a longer one at once. */
const LONGEST = 2_147_483_647;

/** One clock, in the shape `useSyncExternalStore` asks for. */
export type Clock = {
  /** Starts the clock for its first listener and stops it when the last one leaves. */
  subscribe: (listener: () => void) => () => void;
  /**
   * The moment of the last tick. Between ticks every reader gets the same moment, as React asks
   * of a snapshot; a clock that nobody listened to catches up before it is read.
   */
  read: () => number;
};

const clocks = new Map<number, Clock>();

/**
 * The clock that ticks every `every` ms: the same one for everyone who asks for that period. A
 * clock is kept for good once asked for, so `every` is a constant, not a value worked out anew.
 */
export function clockOf(every: number): Clock {
  let clock = clocks.get(every);
  if (!clock) {
    // Also refuses NaN and Infinity, which a timer would run at once, over and over.
    if (!(every >= 1 && every <= LONGEST)) {
      throw new RangeError("A clock ticks every 1 to 2147483647 milliseconds.");
    }
    clock = createClock(every);
    clocks.set(every, clock);
  }
  return clock;
}

function createClock(every: number): Clock {
  let now = 0;
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  // A clock nobody listened to stands still, at 0 on a page that was rendered on the server.
  // The first listener sets it, so what React reads right after subscribing is the present and
  // not a moment that turns every „vor 3 Std.“ into a date until the first tick. It catches up
  // when the period changed since, not only after a whole period: the next tick waits for the
  // next boundary, so a minute read at 12:00:00.5 and read again at 12:01:00.3 is 12:01 at once.
  // Within one period the moment stays, so readers who come and go between ticks agree.
  function catchUp() {
    if (listeners.size === 0 && Math.floor(Date.now() / every) !== Math.floor(now / every)) {
      now = Date.now();
    }
  }

  function start() {
    if (timer !== undefined || listeners.size === 0 || document.visibilityState === "hidden") {
      return;
    }
    // To the next whole period, so a timer that ran late does not carry its delay on.
    timer = setTimeout(tick, every - (Date.now() % every));
  }

  function stop() {
    clearTimeout(timer);
    timer = undefined;
  }

  function tick() {
    stop();
    now = Date.now();
    for (const listener of listeners) listener();
    start();
  }

  function onVisibility() {
    if (document.visibilityState === "hidden") stop();
    else tick();
  }

  return {
    subscribe(listener) {
      catchUp();
      listeners.add(listener);
      if (listeners.size === 1) {
        document.addEventListener("visibilitychange", onVisibility);
        start();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        document.removeEventListener("visibilitychange", onVisibility);
        stop();
      };
    },
    read() {
      catchUp();
      return now;
    },
  };
}
