import { useId, type ReactElement, cloneElement } from "react";

/**
 * A label for a button that shows only an icon. It appears on hover and on keyboard focus (never needed on touch,
 * where the button also carries an aria-label). The label is also the accessible description.
 */
export function Tooltip({ label, children, side = "bottom", align = "center" }: { label: string; children: ReactElement<{ "aria-describedby"?: string }>; side?: "bottom" | "right" | "top"; align?: "center" | "end" }) {
  const id = useId();
  // "end" lines the label up with the button’s right edge, for a button at the right edge of the screen, where a centred label would run past it and make the page scroll sideways.
  const across = align === "end" ? "right-0" : "left-1/2 -translate-x-1/2";
  const pos = side === "right" ? "left-[calc(100%+0.5rem)] top-1/2 -translate-y-1/2" : side === "top" ? `bottom-[calc(100%+0.5rem)] ${across}` : `top-[calc(100%+0.5rem)] ${across}`;
  return (
    <span className="group/tip relative inline-flex">
      {cloneElement(children, { "aria-describedby": id })}
      <span id={id} role="tooltip" className={`pointer-events-none absolute z-[60] hidden whitespace-nowrap rounded-lg bg-clay-ink px-2.5 py-1.5 text-xs font-semibold text-white shadow-lg group-hover/tip:block group-focus-within/tip:block motion-safe:animate-none ${pos}`}>
        {label}
      </span>
    </span>
  );
}
