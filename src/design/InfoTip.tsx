import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/format";

/**
 * The ⓘ tap (UX rule 2): explanations live behind it, never in a paragraph on the card. A button that opens a short note
 * below it. It works by touch and keyboard (a tooltip only shows on hover), closes with Escape or a tap elsewhere, and the
 * button is 44 px even though the icon is small. `label` names it for screen readers: say what it explains.
 */
export function InfoTip({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const note = useRef<HTMLSpanElement>(null);
  // Keep the note on screen: a card near the right edge would otherwise push the page sideways.
  useLayoutEffect(() => {
    const el = note.current;
    if (!open || !el) return;
    el.style.left = "";
    const over = el.getBoundingClientRect().right - (document.documentElement.clientWidth - 8);
    if (over > 0) el.style.left = `${-over}px`;
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <span ref={root} className={cn("relative inline-flex", className)}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        className="-m-2.5 grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full text-w-muted transition-colors hover:text-w-ink"
      >
        <Info className="h-4 w-4" aria-hidden="true" />
      </button>
      {open && (
        <span ref={note} id={id} role="note" className="absolute left-0 top-[calc(100%+0.25rem)] z-30 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-w-border bg-w-surface px-3.5 py-2.5 text-left text-sm font-normal leading-snug text-w-ink shadow-lg">
          {children}
        </span>
      )}
    </span>
  );
}
