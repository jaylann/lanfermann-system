import { mergeProps } from "@base-ui/react/merge-props";
import type { useRender } from "@base-ui/react/use-render";
import {
  cloneElement,
  createElement,
  type ElementType,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type Ref,
} from "react";

import { mergeRefs } from "@/lib/merge-refs";

type AnyProps = Record<string, unknown> & { ref?: Ref<unknown> };

/**
 * Renders a part as its own element, or as the element its caller hands in as `render`: a
 * router's link in place of an `<a>`. The part's props and the element's own are merged the way
 * Base UI merges them (class names joined, styles and handlers merged, the element's own props
 * winning otherwise).
 *
 * It is what Base UI's `useRender` does, as a plain function. `useRender` is a hook, which makes
 * every part that calls it a client component; a part of plain markup (a link of the `SideNav`,
 * of the `Breadcrumbs`, of the `Pager`) would then travel to the browser for nothing. With this
 * it stays server-safe: no `"use client"`, and no script for a page of documentation.
 *
 * An element a Server Component made may arrive in the browser as a lazy node instead (React
 * streams a large prop in parts). It is rendered through `Resolved`, which waits for it as React
 * waits for a lazy child.
 *
 * `wins` are props the part decides alone and the element must not override: they are set over
 * the merged props, in every form. One `render` that serves two links of a `CursorPager` takes
 * each link's address this way. Plain values only; a ref or a handler here replaces the
 * element's instead of joining it.
 */
export function renderAs(
  tag: ElementType,
  render: useRender.RenderProp | undefined,
  props: AnyProps,
  wins?: AnyProps,
): ReactElement {
  const all = wins ? { ...props, ...wins } : props;
  if (render === undefined) return createElement(tag, all);
  if (typeof render === "function") return render(all as HTMLAttributes<unknown>, {});
  if (isLazy(render)) return createElement(Resolved, { ...props, render, winning: wins });
  return renderElement(render, props, wins);
}

/** The caller's element with the part's props merged in, and then `wins` over both. */
function renderElement(element: ReactElement, props: AnyProps, wins?: AnyProps): ReactElement {
  const own = element.props as AnyProps;
  const merged = mergeProps<ElementType>(props, own) as AnyProps;
  // Both ask for the element: a case only a client component can make, and there both get it.
  if (props.ref && own.ref) merged.ref = mergeRefs(props.ref, own.ref);
  return cloneElement(element, wins ? { ...merged, ...wins } : merged);
}

const lazyType = Symbol.for("react.lazy");

/**
 * What React's server renderer sends in place of an element that it streams on its own: the
 * element once `_init(_payload)` has it, a thrown promise until then. Not in React's public
 * types; Base UI reads it the same way (`unwrapLazyRenderProp`).
 */
type LazyNode = { $$typeof: symbol; _payload: unknown; _init: (payload: unknown) => unknown };

function isLazy(node: unknown): node is LazyNode {
  return (
    typeof node === "object" &&
    node !== null &&
    "$$typeof" in node &&
    node.$$typeof === lazyType &&
    "_init" in node &&
    typeof node._init === "function"
  );
}

/**
 * A part whose `render` element is still a lazy node: it takes the element when React renders
 * it, and is that element with the part's props. A plain component without hooks, so it is
 * server-safe as `renderAs` is. What clones it (a Base UI trigger, through its own `render`)
 * hands its props here, and they are merged in like the part's; `winning` (the `wins` of
 * `renderAs`) still goes over all of them.
 */
function Resolved({
  render,
  winning,
  ...props
}: AnyProps & { render: LazyNode; winning?: AnyProps }): ReactElement {
  let node: unknown = render;
  // Throws the pending chunk while it is on its way, for the nearest `Suspense` to wait on, as
  // React does with a lazy child. A lazy node may resolve to another one.
  while (isLazy(node)) node = node._init(node._payload);
  if (!isValidElement(node)) {
    throw new Error("A part's `render` must be a React element or a function.");
  }
  return renderElement(node, props, winning);
}
