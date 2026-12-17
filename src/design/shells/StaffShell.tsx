import { lazy, Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Ellipsis, LogOut, Search } from "lucide-react";
import { LogoMark } from "@/components/ui/Logo";
import { GymBanners } from "@/design/GymBanners";
import { GymMark } from "@/design/GymMark";
import { useMe } from "@/api/hooks";
import { mobileBar, screenPath, sidebarFor } from "@/app/navigation";
import { railLabel } from "@/app/screens";
import { useCan, useSession } from "@/app/SessionContext";
import { useSignOut } from "@/app/useSessionActions";
import { Dialog } from "@/design/Dialog";
import { AvatarMenu } from "@/design/shells/AvatarMenu";
import { NotificationBell } from "@/design/shells/NotificationBell";
import { ThemeToggleButton } from "@/design/ThemeToggle";
import { NAV_PAD, NavRail, NavSidebar, type NavGroup } from "@/design/shells/AppNav";
import { BranchProvider } from "@/design/shells/BranchContext";
import { BranchSwitcher } from "@/design/shells/BranchSwitcher";
import { AREA_PATH, ROLE_LABEL, type Area, type Role } from "@/domain/roles";
import { cn } from "@/lib/format";

const ROLE_WORKSPACE_META: Partial<Record<Role, { label: string; pillCls: string }>> = {
  front_desk: { label: "Reception", pillCls: "bg-w-accent-soft text-w-accent-fg" },
  finance: { label: "Finance & Ledger", pillCls: "bg-w-champagne-soft text-w-champagne-fg" },
  branch_manager: { label: "Branch Ops", pillCls: "bg-w-sage-soft text-w-sage-fg" },
  owner: { label: "Executive", pillCls: "bg-w-champagne-soft text-w-champagne-fg" },
  platform_admin: { label: "Control Plane", pillCls: "bg-w-lavender-soft text-w-lavender-fg" },
};

/** The palette is fetched the first time it is asked for (⌘K or the search button), so it is not in the first download of any console. */
const CommandPalette = lazy(() => import("@/design/shells/CommandPalette"));

type StaffArea = Extract<Area, "desk" | "owner" | "admin">;

/**
 * Shell for the desk, owner and admin consoles: a sidebar on desktop, a bottom bar with “More” on phones, a branch
 * switcher, and ⌘K. Calm and quick: no confetti or badges where money or access is handled.
 */
export function StaffShell({ area }: { area: StaffArea }) {
  const { session } = useSession();
  const can = useCan();
  const me = useMe();
  const signOut = useSignOut();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteSeen, setPaletteSeen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteSeen(true);
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const [moreOpen, setMoreOpen] = useState(false);
  if (!session) return null;

  const groups = sidebarFor(area, can);
  const all = groups.flatMap((g) => g.items);
  const { bar, more } = mobileBar(all);
  const branches = me.data?.branches ?? [];
  const name = me.data?.name || session.name;

  const navGroups: NavGroup[] = groups.map((g) => ({ heading: g.group, items: g.items.map((s) => ({ id: s.id, to: screenPath(area, s), label: s.title, short: railLabel(s), icon: s.icon, end: s.path === "" })) }));
  const workspaceMeta = ROLE_WORKSPACE_META[session.role];
  const brand = (compact: boolean) => (
    <Link to={AREA_PATH[area]} className={cn("flex min-h-[2.75rem] min-w-[2.75rem] items-center gap-2.5", compact && "justify-center")} aria-label={`${area === "admin" ? "Ember Platform" : (me.data?.tenant?.name ?? "Ember")}, home`}>
      {me.data?.tenant ? <GymMark name={me.data.tenant.name} logoUrl={me.data.tenant.logoUrl} className="!h-9 !w-9" /> : <LogoMark />}
      {!compact && (
        <span className="min-w-0">
          <span className="block truncate text-lg font-bold tracking-tight text-w-ink">{area === "admin" ? "Ember Platform" : (me.data?.tenant?.name ?? "Ember")}</span>
        </span>
      )}
    </Link>
  );
  const tab = ({ isActive }: { isActive: boolean }) =>
    cn("flex h-12 min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 text-[0.6875rem] font-semibold transition-colors", isActive ? "bg-w-accent-soft text-w-accent-fg" : "text-w-muted hover:text-w-ink");

  return (
    <BranchProvider userId={session.userId} branchIds={branches.map((b) => b.id)}>
      <div className={cn("min-h-dvh bg-w-canvas text-w-ink", NAV_PAD)}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-full focus:bg-w-surface focus:px-4 focus:py-2 focus:text-w-ink">
          Skip to content
        </a>
        <NavRail brand={brand(true)} groups={navGroups} footer={<AvatarMenu drop="up" />} />
        <NavSidebar
          brand={brand(false)}
          groups={navGroups}
          footer={
            <div className="flex items-center gap-2.5 px-1">
              <AvatarMenu drop="up" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-w-ink">{name}</p>
                <p className="text-xs text-w-muted">{ROLE_LABEL[session.role]}</p>
              </div>
              <ThemeToggleButton className="!h-9 !w-9" />
            </div>
          }
        />

        <div className="min-w-0 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:pb-0">
          <header className="sticky top-0 z-30 border-b border-w-border bg-w-canvas/90 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-1.5 px-3 pt-[env(safe-area-inset-top,0px)] sm:gap-2.5 sm:px-8 lg:px-10">
              <Link to={AREA_PATH[area]} className="flex min-h-[2.75rem] min-w-[2.75rem] shrink-0 items-center gap-2 sm:hidden" aria-label={`${me.data?.tenant?.name ?? "Ember"}, home`}>
                {me.data?.tenant ? <GymMark name={me.data.tenant.name} logoUrl={me.data.tenant.logoUrl} className="!h-8 !w-8" /> : <LogoMark className="h-8 w-8" />}
              </Link>
              {area !== "admin" && <BranchSwitcher branches={branches} className="min-w-0 max-w-[9.25rem] sm:max-w-none" />}
              {workspaceMeta && (
                <span className={cn("hidden rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex", workspaceMeta.pillCls)}>
                  {workspaceMeta.label}
                </span>
              )}
              <div className="flex-1" />
              <button type="button" onClick={() => { setPaletteSeen(true); setPaletteOpen(true); }} className="flex h-11 min-w-[2.75rem] shrink-0 items-center justify-center gap-2 rounded-xl border border-w-border bg-w-surface px-3 text-sm text-w-muted shadow-sm transition-colors hover:border-w-border-strong hover:text-w-ink sm:px-3.5" aria-keyshortcuts="Meta+K Control+K">
                <Search className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Search</span>
                <kbd className="ml-1 hidden rounded-md border border-w-border bg-w-surface-alt px-1.5 py-0.5 text-[11px] font-sans text-w-muted sm:inline">⌘K</kbd>
              </button>
              <NotificationBell area={area} />
              <ThemeToggleButton className="lg:hidden" tooltipAlign="end" />
              <div className="shrink-0 sm:hidden">
                <AvatarMenu />
              </div>
            </div>
          </header>
          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1200px] px-4 py-6 focus:outline-none sm:px-8 lg:px-10 lg:py-8">
            {area !== "admin" && <GymBanners staff />}
            <Outlet />
          </main>
        </div>

        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-w-border bg-w-surface/95 px-2 pb-[calc(0.35rem+env(safe-area-inset-bottom,0px))] pt-1.5 backdrop-blur sm:hidden">
          <div className="mx-auto flex max-w-md items-center justify-around">
            {bar.map((s) => (
              <NavLink key={s.id} to={screenPath(area, s)} end={s.path === ""} className={tab}>
                <s.icon className="h-5 w-5" aria-hidden="true" />
                <span className="max-w-[4.5rem] truncate">{s.label ?? s.title}</span>
              </NavLink>
            ))}
            {more.length > 0 && (
              <button type="button" onClick={() => setMoreOpen(true)} className={tab({ isActive: false })} aria-haspopup="dialog">
                <Ellipsis className="h-5 w-5" aria-hidden="true" />
                More
              </button>
            )}
          </div>
        </nav>

        <Dialog open={moreOpen} onClose={() => setMoreOpen(false)} label="More" placement="bottom">
          <ul className="p-3">
            {more.map((s) => (
              <li key={s.id}>
                <Link to={screenPath(area, s)} onClick={() => setMoreOpen(false)} className="flex min-h-[3rem] items-center gap-3 rounded-xl px-3 text-w-ink hover:bg-w-surface-alt">
                  <s.icon className="h-5 w-5 text-w-muted" aria-hidden="true" />
                  {s.title}
                </Link>
              </li>
            ))}
            <li className="mt-1 border-t border-w-border pt-1">
              <button type="button" onClick={signOut} className="flex min-h-[3rem] w-full items-center gap-3 rounded-xl px-3 text-left text-w-ink hover:bg-w-surface-alt">
                <LogOut className="h-5 w-5 text-w-muted" aria-hidden="true" />
                Sign out
              </button>
            </li>
          </ul>
        </Dialog>
        {paletteSeen && <Suspense fallback={null}><CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} /></Suspense>}
      </div>
    </BranchProvider>
  );
}
