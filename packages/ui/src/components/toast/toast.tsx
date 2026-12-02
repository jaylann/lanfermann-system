"use client";

import { Toast as ToastPrimitive } from "@base-ui/react/toast";
import type { CSSProperties, ReactNode } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { Spinner } from "@/components/spinner/spinner";
import { CloseGlyph } from "@/internal/glyphs";
import { statusIcons, statusIconTone, type StatusTone } from "@/internal/status-icon";
import { cn } from "@/lib/cn";
import { useMediaQuery } from "@/lib/use-media-query";
import { useLocale } from "@/locale/locale";

/** The one stack of the app. `toast()` adds to it from anywhere, also from outside React. */
export const toastManager = ToastPrimitive.createToastManager();

export type ToastTone = "neutral" | "info" | "success" | "warning" | "danger";

export type ToastOptions = {
  /** What happened, as a short sentence ("Angebot gesendet."). */
  title: ReactNode;
  /** One more line, if the title does not say enough. */
  description?: ReactNode;
  /** Adds the status icon. The words still carry the message. */
  tone?: ToastTone;
  /** One action, usually the way back ("Rückgängig"). Taken, it closes the toast. */
  action?: { label: ReactNode; onClick: () => void };
  /** Milliseconds until it leaves by itself; 0 keeps it until dismissed. */
  timeout?: number;
  /** Reuse an id to update a toast in place instead of adding one. */
  id?: string;
};

function show(options: ToastOptions | string): string {
  const { title, description, tone, action, timeout, id } =
    typeof options === "string" ? ({ title: options } satisfies ToastOptions) : options;
  const shown: string = toastManager.add({
    id,
    title,
    description,
    type: tone,
    timeout,
    // A failure interrupts the screen reader; everything else waits its turn.
    priority: tone === "danger" ? "high" : "low",
    actionProps: action
      ? {
          children: action.label,
          onClick: () => {
            // The action answers the toast. Left standing, it would still say what is no
            // longer so and offer the same way back a second time. It leaves first, so an
            // action that shows a toast under the same id gets a new one.
            toastManager.close(shown);
            action.onClick();
          },
        }
      : undefined,
  });
  return shown;
}

/**
 * Confirms what just happened, in the system's own voice: `toast("Entwurf gespeichert.")` or
 * `toast({ title, description, tone, action })`. It returns the toast's id.
 *
 * A toast leaves by itself, so it never carries anything a person must read or act on: that
 * belongs on the page (an `Alert`) or in a dialog. Render one `<Toaster />` near the app root.
 */
export const toast = Object.assign(show, {
  /** Closes one toast, or all of them without an id. */
  dismiss: (id?: string) => toastManager.close(id),
  /**
   * Follows a promise through loading, success and error in one toast:
   * `toast.promise(send(), { loading: "Wird gesendet …", success: "Gesendet.", error: "…" })`.
   */
  promise: toastManager.promise,
});

// Base UI's `promise` reports "loading", "success" and "error"; "error" is our "danger".
function ToneIcon({ type }: { type: string | undefined }) {
  if (type === "loading") return <Spinner className="mt-[3px] text-fg-muted" />;
  const tone: StatusTone | undefined =
    type === "error" ? "danger" : type === "neutral" ? undefined : (type as StatusTone);
  if (!tone || !(tone in statusIcons)) return null;
  return <Icon icon={statusIcons[tone]} size={18} className={cn("mt-0.5", statusIconTone[tone])} />;
}

function ToastList({ closeLabel, placement }: { closeLabel: string; placement: ToasterPlacement }) {
  const { toasts } = ToastPrimitive.useToastManager();
  return toasts.map((item) => (
    <ToastPrimitive.Root
      key={item.id}
      toast={item}
      swipeDirection={[...swipeAway[placement]]}
      data-slot="toast"
      data-placement={placement}
      // The system's own voice: a toast speaks on Ink, on every ground.
      data-theme="ink"
      className="toast-stack rounded-xl bg-sheet text-fg depth-floating focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <ToastPrimitive.Content
        data-slot="toast-content"
        className="flex items-start gap-3 overflow-hidden py-3 pr-2.5 pl-3.5 transition-opacity duration-200 ease-out data-behind:opacity-0 data-expanded:opacity-100"
      >
        <ToneIcon type={item.type} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-px">
          {item.title && (
            <ToastPrimitive.Title
              data-slot="toast-title"
              className="text-control font-semibold text-fg"
            />
          )}
          {item.description && (
            <ToastPrimitive.Description
              data-slot="toast-description"
              className="text-sm text-fg-body"
            />
          )}
        </div>
        {item.actionProps && (
          // The keys stand in the middle of the toast's height, whether it has one line or two;
          // the tone's icon stays with the title.
          <ToastPrimitive.Action
            data-slot="toast-action"
            className="self-center"
            render={<Button size="sm" />}
          />
        )}
        <ToastPrimitive.Close
          data-slot="toast-close"
          render={
            <Button
              iconOnly
              size="sm"
              variant="quiet"
              aria-label={closeLabel}
              className="self-center text-fg-muted"
            />
          }
        >
          <CloseGlyph />
        </ToastPrimitive.Close>
      </ToastPrimitive.Content>
    </ToastPrimitive.Root>
  ));
}

/** The edge of the window the stack stands at. */
export type ToasterPlacement = "bottom" | "top";

/** A toast is swiped away towards the edge it stands at, or to the right. */
const swipeAway = {
  bottom: ["down", "right"],
  top: ["up", "right"],
} as const satisfies Record<ToasterPlacement, readonly ("up" | "down" | "left" | "right")[]>;

/** From this width on the stack is a column at the end; below, it runs the window's width. */
const WIDE = "(min-width: 40rem)";

export type ToasterProps = {
  /** How many toasts show at once; older ones wait behind. */
  limit?: number;
  /** Milliseconds a toast stays unless it sets its own `timeout`. */
  timeout?: number;
  /** The accessible name of each toast's close button. */
  closeLabel?: string;
  /** The accessible name of the stack, the landmark F6 jumps to. */
  label?: string;
  /**
   * The edge the stack stands at: `bottom` (the default), at the end of the window's foot, or
   * `top`, at the end of its head. A top stack enters from above and is swiped away upwards.
   */
  placement?: ToasterPlacement;
  /**
   * The edge on a phone (below `sm`), where the stack runs the window's width. Left out, it is
   * `placement`. `top` keeps a phone's toasts off a form's buttons at the foot of the screen,
   * which a toast confirming that very form would otherwise cover.
   */
  phonePlacement?: ToasterPlacement;
  /**
   * More room between the stack and its edge, as a CSS length: the height of a bar of the app's
   * own that stands at that edge ("3rem"). The window's safe area is kept in any case.
   */
  offset?: string;
};

/**
 * Where toasts appear: bottom right, newest in front, older ones peeking out behind it. Hovering
 * or focusing the stack (F6 jumps to it) spreads it into a list and holds the timers. A toast can
 * be swiped away to the right or towards its edge.
 *
 * At the bottom the stack stands clear of what is docked at the window's foot: an `ActionBar`
 * lifts it by itself, and a page's own docked part (a composer) does with `useToasterLift`. On a
 * phone, where a toast spans the screen and stands over a form's buttons, `phonePlacement="top"`
 * moves it to the head instead.
 */
export function Toaster({
  limit = 3,
  timeout = 5000,
  closeLabel,
  label,
  placement = "bottom",
  phonePlacement = placement,
  offset,
}: ToasterProps) {
  const { messages } = useLocale();
  // On the server, and until the page has hydrated, the wide window's edge: no toast is shown
  // before then.
  const wide = useMediaQuery(WIDE, true);
  const edge = wide ? placement : phonePlacement;
  return (
    <ToastPrimitive.Provider toastManager={toastManager} limit={limit} timeout={timeout}>
      <ToastPrimitive.Portal>
        <ToastPrimitive.Viewport
          data-slot="toast-viewport"
          data-placement={edge}
          aria-label={label ?? messages.toast.label}
          style={offset ? ({ "--toaster-offset": offset } as CSSProperties) : undefined}
          className={cn(
            // On a phone the stack keeps clear of the home indicator, the notch and the rounded
            // corners.
            "fixed right-[max(1rem,env(safe-area-inset-right))] z-50 w-[calc(100vw-2rem)] [--toaster-edge:1rem] sm:right-[max(1.5rem,env(safe-area-inset-right))] sm:w-90 sm:[--toaster-edge:1.5rem]",
            "[--toaster-foot:calc(max(var(--toaster-edge),env(safe-area-inset-bottom))+var(--toaster-offset,0px))] data-[placement=bottom]:bottom-(--toaster-foot)",
            "data-[placement=top]:top-[calc(max(var(--toaster-edge),env(safe-area-inset-top))+var(--toaster-offset,0px))]",
            // Above whatever is docked at the window's foot (`useToasterLift`), 12px clear of
            // it. The stack is quicker than the bar under it: it is out of the way before the
            // bar is seen, and it waits for a leaving bar to fade before it comes back down.
            "transition-[translate] delay-100 spring-settle in-data-toaster-lifted:delay-0 data-[placement=bottom]:translate-y-[calc(-1*max(0px,var(--toaster-lift,0px)+0.75rem-var(--toaster-foot)))] motion-reduce:transition-none",
          )}
        >
          <ToastList closeLabel={closeLabel ?? messages.toast.close} placement={edge} />
        </ToastPrimitive.Viewport>
      </ToastPrimitive.Portal>
    </ToastPrimitive.Provider>
  );
}
