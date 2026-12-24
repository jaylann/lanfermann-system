import { type ReactNode, useEffect, useRef } from "react";

/** Goes to a mark once, as a pointer does, for a picture of what it says. */
export function Reached({ mark, children }: { mark: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = [...box.current!.querySelectorAll<HTMLElement>(mark)].find((own) =>
      own.checkVisibility({ visibilityProperty: true }),
    );
    if (!target) return;
    const { left, top, width, height } = target.getBoundingClientRect();
    for (const type of ["pointerover", "pointermove"])
      target.dispatchEvent(
        new PointerEvent(type, {
          ...{ bubbles: true, pointerId: 1, pointerType: "mouse" },
          ...{ clientX: left + width / 2, clientY: top + height / 2 },
        }),
      );
  }, [mark]);
  return <div ref={box}>{children}</div>;
}
