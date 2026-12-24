import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/cn";
import { Localized, LocalizedAround, LocalizedSentence } from "@/locale/localized";

export type TimelineVerdictProps = Omit<ComponentProps<"span">, "children"> &
  (
    | {
        /**
         * Why there is no figure. `chance`: it was measured, and what came of it is no more than
         * chance explains. `unknown`: nobody can say, for want of days to hold it against.
         */
        state: "chance" | "unknown";
      }
    | {
        /** Another thing happened on the same days, and what they brought stands with that one. */
        state: "shared";
        /**
         * The other one's name, as its entry says it or shorter. A name with an amount in it that a
         * page can hide takes the same node as there.
         */
        with: ReactNode;
      }
    | {
        /** Too early to say. The entry's piece of the rail is dotted while it is. */
        state: "measuring";
        /** How many days are measured, 0 for none yet, and of how many. */
        day: number;
        of: number;
      }
  );

/** The same, whichever state it is. */
type Parts = Omit<ComponentProps<"span">, "children"> & {
  state: TimelineVerdictProps["state"];
  with?: ReactNode;
  day?: number;
  of?: number;
};

/**
 * What came of an entry of a `Timeline`, where there is no figure to show: a few quiet words after
 * its name. It goes into the entry's `result`; one with a figure is a `TimelineResult`.
 *
 * The words come with it, so the same thing is called the same in every list. They are quiet for all
 * four of them: a list tells apart what brought something and what did not, and the words say why.
 */
export function TimelineVerdict(props: TimelineVerdictProps) {
  const { state, with: other, day = 0, of = 0, className, ...rest }: Parts = props;
  return (
    <span
      data-slot="timeline-verdict"
      data-state={state}
      data-incomplete={state === "measuring" ? "" : undefined}
      // What nobody knows is in italics, as in the cells of a `DatabaseView`.
      className={cn(state === "unknown" && "italic", className)}
      {...rest}
    >
      {state === "shared" ? (
        <LocalizedAround ns="timeline" name="shared">
          {other}
        </LocalizedAround>
      ) : state === "measuring" ? (
        <LocalizedSentence ns="timeline" name="measuring" args={[day, of]} />
      ) : (
        <Localized ns="timeline" name={state} />
      )}
    </span>
  );
}
