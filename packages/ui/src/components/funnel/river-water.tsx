import type { CSSProperties } from "react";

import type { RiverBed, RiverLine, RiverStream } from "./river";
import { bedEnd, glintShape, percent, sectionCorners, sectionShape } from "./river-shape";

/** The name of a step in the figure, which its figures and its water share. */
export const stepId = (stream: RiverStream, step: number) => `${stream} ${step}`;

/** Whether a part of the water is the one pointed at, or steps back while another is. */
const lightOf = (lit: string | null, id: string) => ({
  "data-quiet": (lit !== null && lit !== id) || undefined,
  "data-lit": lit === id || undefined,
});

/**
 * The bed of a step whose width is no count: as wide as the usual under a share of it, and blank,
 * with a dashed edge, where nobody knows the count.
 */
function Bed({ bed, lit }: { bed: RiverBed; lit: string | null }) {
  const { band, opens, ends } = bed;
  const id = stepId(bed.stream, bed.step);
  return (
    <span
      data-slot="funnel-river-bed"
      data-is={bed.is}
      data-step={id}
      data-opens={opens || undefined}
      data-ends={ends || undefined}
      {...lightOf(lit, id)}
      style={
        {
          "--from": percent(band[0]),
          "--to": percent(1 - band[1]),
          "--end": bedEnd(bed),
        } as CSSProperties
      }
    />
  );
}

/** The sections of one line's streams, in a box a little higher than the row they stand beside. */
export function Water({ line, lit }: { line: RiverLine; lit: string | null }) {
  const { stretches, beds } = line;
  return (
    <>
      {/* A step that counts nobody has no water and no bed: the river is parted there. */}
      {beds.map(
        (bed) => bed.is !== "dry" && <Bed key={`${bed.is} ${bed.stream}`} bed={bed} lit={lit} />,
      )}
      {stretches.map((stretch) => {
        const { stream, step, below } = stretch;
        const id = stepId(stream, step);
        return (
          <span
            key={stream}
            data-slot="funnel-river-section"
            data-step={id}
            {...lightOf(lit, id)}
            style={
              {
                "--deep": `${Math.round(stretch.deep * 100)}%`,
                "--edge-cut": sectionShape(stretch, 0),
                "--face-cut": sectionShape(stretch, 1),
                "--corners": sectionCorners(stretch),
              } as CSSProperties
            }
          >
            {below && stretch.foot === "tongue" && (
              <span
                data-slot="funnel-river-glint"
                {...lightOf(lit, stepId(below.stream, below.step))}
                style={
                  {
                    "--deep": `${Math.round(below.deep * 100)}%`,
                    "--glint-cut": glintShape(stretch.to),
                  } as CSSProperties
                }
              />
            )}
            <span data-slot="funnel-river-edge" />
            <span data-slot="funnel-river-face">
              {stretch.open && <span data-slot="funnel-river-break" />}
            </span>
          </span>
        );
      })}
    </>
  );
}
