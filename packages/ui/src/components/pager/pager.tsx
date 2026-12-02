import type { useRender } from "@base-ui/react/use-render";
import { type ComponentProps, type ReactNode, useId } from "react";

import { ActionArrow } from "@/internal/arrow";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";
import { Localized } from "@/locale/localized";

export type PagerProps = ComponentProps<"nav"> & {
  /**
   * The name of the navigation for assistive tech. Left out, it is the word of the nearest
   * `LocaleProvider` („Weitere Seiten“ without one).
   */
  label?: string;
};

/**
 * The way on at the end of a page that is one of a sequence: the page before and the page after,
 * each named by its title. Put a `PagerLink` with `direction="previous"` and one with `"next"`;
 * at either end of the sequence leave that one out, and the other keeps its side.
 *
 * The two stand side by side at every width, the page before on the left and the page after on
 * the right, so the direction is said by the place as well as by the arrow. Nothing in it
 * depends on the window: in a narrow column a long title wraps in its half.
 */
export function Pager({ label, className, children, ...props }: PagerProps) {
  const wordId = useId();
  // Named by the caller (`label`, or an attribute of its own): nothing is added.
  const named =
    label !== undefined ||
    props["aria-label"] !== undefined ||
    props["aria-labelledby"] !== undefined;
  return (
    <nav
      data-slot="pager"
      aria-label={label}
      aria-labelledby={named ? undefined : wordId}
      className={cn("grid grid-cols-2 gap-6 border-t border-hairline pt-6", className)}
      {...props}
    >
      {/* The table's word, hidden, as the navigation's name: an attribute cannot follow the
          provider from a server file, a text can. */}
      {!named && (
        <span id={wordId} hidden>
          <Localized ns="pager" name="label" />
        </span>
      )}
      {children}
    </nav>
  );
}

export type PagerLinkProps = Omit<useRender.ComponentProps<"a">, "title"> & {
  direction: "previous" | "next";
  /** The title of the page it leads to. */
  title: ReactNode;
  /** The small line above the title. */
  label?: ReactNode;
};

/**
 * One way on: a small line that says which way, and the title of the page. The whole block is
 * the link; its arrow leads when it is pointed at. For a router's link, pass it as `render`.
 */
export function PagerLink({
  direction,
  title,
  label,
  render,
  className,
  ...props
}: PagerLinkProps) {
  const next = direction === "next";
  return renderAs("a", render, {
    ...props,
    "data-slot": "pager-link",
    "data-direction": direction,
    rel: next ? "next" : "prev",
    className: cn(
      // Flat like the text it ends: only a wash under the pointer says it is one block.
      "group/pager -mx-3 flex min-w-0 flex-col gap-1 rounded-lg px-3 py-3 transition-colors duration-150 ease-out hover:bg-hover",
      "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent",
      // The next one takes the right half, also when it stands alone at the start of a sequence.
      next && "col-start-2 items-end text-right",
      className,
    ),
    children: (
      <>
        <span
          data-slot="pager-label"
          className={cn(
            "flex items-center gap-1.5 text-sm text-fg-muted",
            // The arrow points the way it leads: after the word on the right, before it on the left.
            next && "flex-row-reverse",
          )}
        >
          <ActionArrow direction={next ? "right" : "left"} size={14} />
          {label === undefined ? <Localized ns="pager" name={direction} /> : label}
        </span>
        <span
          data-slot="pager-title"
          className="max-w-full text-lg font-medium text-pretty text-fg"
        >
          {title}
        </span>
      </>
    ),
  });
}
