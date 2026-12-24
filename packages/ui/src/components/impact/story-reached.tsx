import { type ReactNode, useEffect, useRef } from "react";

/** Goes to a mark once, as a pointer does, for a picture of what it says. */
export function Reached({ mark, children }: { mark: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const reach = () => {
      const target = [...box.current!.querySelectorAll<HTMLElement>(mark)].find((own) =>
        own.checkVisibility({ visibilityProperty: true }),
      );
      // Not there yet: the figure gets its width only once the page has its own.
      if (!target) {
        frame = requestAnimationFrame(reach);
        return;
      }
      const { left, top, width, height } = target.getBoundingClientRect();
      for (const type of ["pointerover", "pointermove"])
        target.dispatchEvent(
          new PointerEvent(type, {
            ...{ bubbles: true, pointerId: 1, pointerType: "mouse" },
            ...{ clientX: left + width / 2, clientY: top + height / 2 },
          }),
        );
    };
    reach();
    return () => cancelAnimationFrame(frame);
  }, [mark]);
  return <div ref={box}>{children}</div>;
}
