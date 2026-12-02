import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { Button3DLink } from "@/design/Button3D";
import { Tooltip } from "@/design/Tooltip";
import { cn } from "@/lib/format";


export interface NavEntry {
  id: string;
  to: string;
  /** Full label, used in the sidebar. */
  label: string;
  /** One short word for the narrow rail. */
  short: string;
  /** Shorter text for the sidebar. `label` is then the accessible name and the tooltip. */
  side?: string;
  icon: LucideIcon;
  end?: boolean;
}
export interface NavGroup {
  heading?: string;
  items: NavEntry[];
}
export interface RaisedNav {
  label: string;
  /** Shorter text for the full-width sidebar button. `label` stays the accessible name. */
  side?: string;
  short: string;
  to: string;
  icon: LucideIcon;
}

/** Width of the rail and the sidebar. Screens use `NAV_PAD` so content never sits under them. */
export const NAV_PAD = "sm:pl-[5.5rem] lg:pl-64";

/**
 * Tablet navigation (640 to 1023 px): a rail down the left with an icon and a short word for each entry. The raised
 * action is the first item, styled as Button3D. The account menu sits at the bottom.
 */
export function NavRail({ brand, raised, groups, footer, className }: { brand?: ReactNode; raised?: RaisedNav; groups: NavGroup[]; footer?: ReactNode; className?: string }) {
  const item = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex min-h-[3.25rem] w-[4.5rem] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-center text-[0.7rem] font-semibold leading-tight transition-colors",
      isActive
        ? "border border-w-border bg-w-surface-alt text-w-ink shadow-sm [&>svg]:text-w-accent-fg"
        : "text-w-muted hover:bg-w-surface-alt/60 hover:text-w-ink"
    );
  return (
    <nav aria-label="Main" className={cn("print-hide fixed inset-y-0 left-0 z-40 hidden w-[5.5rem] flex-col items-center border-r border-w-border bg-w-surface/95 py-4 backdrop-blur sm:flex lg:hidden", className)}>
      {brand && <div className="mb-3">{brand}</div>}
      {raised && (
        <div className="mb-3 flex flex-col items-center gap-1">
          <Button3DLink to={raised.to} haptic aria-label={raised.label} className="!h-14 !min-h-0 !w-14 !rounded-2xl !p-0">
            <raised.icon className="h-6 w-6" aria-hidden="true" />
          </Button3DLink>
          <span aria-hidden="true" className="text-[0.7rem] font-semibold text-w-muted">
            {raised.short}
          </span>
        </div>
      )}
      <div className="flex w-full flex-1 flex-col items-center gap-1 overflow-y-auto">
        {groups.flatMap((g) => g.items).map((e) => (
          <NavLink key={e.id} to={e.to} end={e.end} className={item}>
            <e.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-2">{e.short}</span>
          </NavLink>
        ))}
      </div>
      {footer && <div className="mt-2">{footer}</div>}
    </nav>
  );
}

/**
 * Desktop navigation (1024 px and up): the gym’s logo and name, the raised action as a full-width Button3D, the
 * navigation, and the account menu at the bottom.
 */
export function NavSidebar({ brand, raised, groups, footer, className }: { brand: ReactNode; raised?: RaisedNav; groups: NavGroup[]; footer?: ReactNode; className?: string }) {
  const item = ({ isActive }: { isActive: boolean }) =>
    cn(
      "relative flex min-h-[2.625rem] items-center gap-3 rounded-xl px-3 text-[0.925rem] transition-colors",
      isActive
        ? "border border-w-border bg-w-surface-alt font-semibold text-w-ink shadow-sm [&>svg]:text-w-accent-fg"
        : "text-w-muted hover:bg-w-surface-alt/60 hover:text-w-ink"
    );
  return (
    <aside className={cn("print-hide fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-w-border bg-w-surface/95 backdrop-blur lg:flex", className)}>
      <div className="px-5 pb-4 pt-6">{brand}</div>
      <nav aria-label="Main" className="flex flex-1 flex-col overflow-y-auto px-3 pb-4">
        {raised && (
          <Button3DLink to={raised.to} haptic title={raised.side ? raised.label : undefined} className="mb-4 w-full justify-center gap-2 whitespace-nowrap">
            <raised.icon className="h-5 w-5" aria-hidden="true" />
            {raised.side ?? raised.label}
          </Button3DLink>
        )}
        {groups.map((g, i) => (
          <div key={g.heading ?? i} className="mt-5 first:mt-0">
            {g.heading && <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-w-subtle">{g.heading}</p>}
            <ul className="space-y-0.5">
              {g.items.map((e) => (
                <li key={e.id}>
                  {e.side ? (
                    <Tooltip label={e.label} side="right">
                      <NavLink to={e.to} end={e.end} className={(s) => cn(item(s), "w-full")}>
                        <e.icon className="h-[1.125rem] w-[1.125rem] shrink-0" aria-hidden="true" />
                        <span className="whitespace-nowrap">{e.side}</span>
                      </NavLink>
                    </Tooltip>
                  ) : (
                    <NavLink to={e.to} end={e.end} className={item}>
                      <e.icon className="h-[1.125rem] w-[1.125rem] shrink-0" aria-hidden="true" />
                      <span className="whitespace-nowrap">{e.label}</span>
                    </NavLink>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {footer && <div className="border-t border-w-border p-3">{footer}</div>}
    </aside>
  );
}
