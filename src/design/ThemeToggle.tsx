import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "@/design/ThemeContext";
import { Tooltip } from "@/design/Tooltip";
import { cn } from "@/lib/format";

/** Compact 1-click Light/Dark toggle for shell headers and sidebars. */
export function ThemeToggleButton({ className, tooltipAlign }: { className?: string; tooltipAlign?: "center" | "end" }) {
  const { resolved, toggle } = useTheme();
  const isDark = resolved === "dark";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";
  return (
    <Tooltip label={label} align={tooltipAlign}>
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-pressed={isDark}
        className={cn(
          "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-w-border bg-w-surface text-w-muted transition-colors hover:border-w-border-strong hover:text-w-ink",
          className,
        )}
      >
        {isDark ? <Sun className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" /> : <Moon className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />}
      </button>
    </Tooltip>
  );
}

const OPTIONS: Array<{ mode: ThemeMode; label: string; icon: typeof Sun }> = [
  { mode: "light", label: "Light", icon: Sun },
  { mode: "dark", label: "Dark", icon: Moon },
  { mode: "system", label: "Auto", icon: Monitor },
];

/** Three-way theme selector for the account menu panel. */
export function ThemeSegmentedControl({ className, large }: { className?: string; large?: boolean }) {
  const { mode, setMode } = useTheme();
  return (
    <div role="group" aria-label="Theme" className={cn("grid grid-cols-3 gap-1 rounded-xl border border-w-border bg-w-surface-alt p-1", className)}>
      {OPTIONS.map((opt) => {
        const active = mode === opt.mode;
        return (
          <button
            key={opt.mode}
            type="button"
            onClick={() => setMode(opt.mode)}
            aria-pressed={active}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors",
              large ? "min-h-[2.75rem]" : "min-h-[2.25rem]",
              active ? "bg-w-surface text-w-ink shadow-sm" : "text-w-muted hover:text-w-ink",
            )}
          >
            <opt.icon className="h-3.5 w-3.5" aria-hidden="true" />
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
