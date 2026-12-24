import type { ReactNode } from "react";

// Five quiet drawings for the tops of cards, in the ground's own colours.

export type MotifName = "weave" | "lamp" | "voices" | "dough" | "sky";

const W = 360;
const H = 132;

export function Motif({ name }: { name: MotifName }) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className="block h-28 w-full bg-tint text-accent"
    >
      {drawn[name]()}
    </svg>
  );
}

const drawn: Record<MotifName, () => ReactNode> = {
  weave: () =>
    Array.from({ length: 5 * 13 }, (_, at) => {
      const column = at % 13;
      const row = Math.floor(at / 13);
      const across = (column + row) % 2 === 0;
      const x = column * 30 - 15;
      const y = row * 30 - 9;
      return (
        <rect
          key={at}
          x={across ? x + 2 : x + 9}
          y={across ? y + 9 : y + 2}
          width={across ? 26 : 12}
          height={across ? 12 : 26}
          rx={3}
          fill="currentColor"
          opacity={across ? 0.7 : 0.28}
        />
      );
    }),
  lamp: () => (
    <>
      {[104, 78, 52].map((r, at) => (
        <circle key={r} cx={180} cy={64} r={r} fill="currentColor" opacity={0.1 + at * 0.09} />
      ))}
      <path d="M180 0V30" stroke="currentColor" strokeWidth={3} />
      <path d="M140 66a40 40 0 0 1 80 0Z" fill="currentColor" />
      <circle cx={180} cy={70} r={9} fill="currentColor" opacity={0.7} />
    </>
  ),
  voices: () =>
    [18, 34, 26, 52, 74, 60, 92, 70, 104, 84, 58, 76, 44, 62, 36, 24, 40, 20].map((h, at) => (
      <rect
        key={at}
        x={at * 20 + 5}
        y={(H - h) / 2}
        width={10}
        height={h}
        rx={5}
        fill="currentColor"
        opacity={at % 3 === 1 ? 0.8 : 0.35}
      />
    )),
  dough: () =>
    [
      [58, 84, 34],
      [118, 52, 20],
      [168, 92, 26],
      [216, 48, 38],
      [286, 88, 30],
      [326, 36, 16],
    ].map(([x, y, r], at) => (
      <circle key={at} cx={x} cy={y} r={r} fill="currentColor" opacity={at % 2 ? 0.7 : 0.3} />
    )),
  // The Plough.
  sky: () => {
    const stars = [
      [52, 34],
      [104, 28],
      [142, 48],
      [190, 58],
      [200, 98],
      [272, 104],
      [286, 56],
    ] as const;
    return (
      <>
        <path
          d={`M${stars.map((star) => star.join(" ")).join("L")}L190 58`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          opacity={0.35}
        />
        {stars.map(([x, y], at) => (
          <circle key={at} cx={x} cy={y} r={at % 3 ? 6 : 9} fill="currentColor" />
        ))}
      </>
    );
  },
};
