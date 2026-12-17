import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Button3DLink } from "@/design/Button3D";
import { GymBanners } from "@/design/GymBanners";
import { GymMark } from "@/design/GymMark";
import { Skeleton } from "@/design/Skeleton";
import { useGym } from "@/app/useGym";
import { menuFor, raisedAction, screenPath, tabsFor, type TodaysWorkout } from "@/app/navigation";
import { railLabel } from "@/app/screens";
import { useCan, useSession } from "@/app/SessionContext";
import { QrCode, ListChecks, Dumbbell } from "lucide-react";
import { AvatarMenu } from "@/design/shells/AvatarMenu";
import { NotificationBell } from "@/design/shells/NotificationBell";
import { ThemeToggleButton } from "@/design/ThemeToggle";
import { NAV_PAD, NavRail, NavSidebar, type NavEntry, type NavGroup, type RaisedNav } from "@/design/shells/AppNav";
import { useMe } from "@/api/hooks";
import { AREA_PATH, ROLE_LABEL } from "@/domain/roles";
import type { ScreenDef } from "@/app/screens";
import { cn } from "@/lib/format";

const entry = (area: "member" | "trainer", s: ScreenDef): NavEntry => ({ id: s.id, to: screenPath(area, s), label: s.label ?? s.title, side: s.side, short: railLabel(s), icon: s.icon, end: s.path === "" });

/**
 * Shell for the member and trainer apps, one navigation pattern for each width:
 * - phone (under 640 px): a slim top bar and a bottom tab bar with the raised action in the middle;
 * - tablet (640 to 1023 px): a rail on the left, the raised action as its first item;
 * - desktop (1024 px and up): a sidebar with the gym’s logo and name, the raised action, the navigation and the account menu.
 * Content is capped at about 1200 px wide, so a phone-width column never floats in the middle of a wide screen.
 */
export function PlayShell({ area, todaysWorkout }: { area: "member" | "trainer"; todaysWorkout?: TodaysWorkout }) {
  const can = useCan();
  const gym = useGym();
  const { session } = useSession();
  const me = useMe();
  // Logging a workout takes the whole screen at every width: the navigation steps aside for the session’s own controls.
  const loc = useLocation().pathname;
  const immersive = area === "member" && /^\/m\/workout(\/|$)/.test(loc) && !loc.includes("/complete");
  const tabs = tabsFor(area, can);
  const left = tabs.slice(0, 2);
  const right = tabs.slice(2);
  const raisedDef = raisedAction(area, todaysWorkout);
  const RaisedIcon = area === "trainer" ? ListChecks : raisedDef.to.includes("workout") ? Dumbbell : QrCode;
  const short = area === "trainer" ? "Log" : raisedDef.label.startsWith("Start") ? "Start" : raisedDef.label.startsWith("Continue") ? "Continue" : "Pass";
  const raised: RaisedNav = { label: raisedDef.label, side: raisedDef.label.replace(/ today’s workout$/, " workout") === raisedDef.label ? undefined : raisedDef.label.replace(/ today’s workout$/, " workout"), short, to: raisedDef.to, icon: RaisedIcon };
  const groups: NavGroup[] = [
    { items: tabs.map((s) => entry(area, s)) },
    { items: menuFor(area, can).map((s) => entry(area, s)).filter((e) => e.to !== raised.to) },
  ].filter((g) => g.items.length > 0);
  const name = me.data?.name || session?.name || "";

  const tab = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex h-[3.25rem] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[0.6875rem] font-semibold transition-colors",
      isActive ? "bg-w-accent-soft text-w-accent-fg" : "text-w-muted hover:text-w-ink",
    );

  const brand = (compact: boolean) => (
    <Link to={AREA_PATH[area]} className={cn("flex min-h-[2.75rem] min-w-[2.75rem] items-center gap-2.5", compact ? "justify-center" : "min-w-0")} aria-label={`${gym?.name ?? "Home"}, home`}>
      {gym ? (
        <>
          <GymMark name={gym.name} logoUrl={gym.logoUrl} />
          {!compact && <span className="truncate font-bold tracking-tight text-w-ink">{gym.name}</span>}
        </>
      ) : (
        <>
          <Skeleton className="h-8 w-8 !rounded-lg" />
          {!compact && <Skeleton className="h-4 w-28" />}
        </>
      )}
    </Link>
  );

  return (
    <div className={cn("min-h-dvh bg-w-canvas pb-[calc(7rem+env(safe-area-inset-bottom,0px))] text-w-ink sm:pb-0", !immersive && NAV_PAD)}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-full focus:bg-w-surface focus:px-4 focus:py-2 focus:text-w-ink">
        Skip to content
      </a>
      {!immersive && (
        <>
          <NavRail brand={brand(true)} raised={raised} groups={groups} footer={<AvatarMenu drop="up" />} />
          <NavSidebar
            brand={brand(false)}
            raised={raised}
            groups={groups}
            footer={
              <div className="flex items-center gap-2 px-1">
                <AvatarMenu drop="up" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-w-ink">{name}</p>
                  <p className="text-xs text-w-muted">{session ? ROLE_LABEL[session.role] : ""}</p>
                </div>
                {area === "trainer" && <ThemeToggleButton className="!h-9 !w-9" />}
              </div>
            }
          />
        </>
      )}
      {!immersive && (
        <header className="print-hide sticky top-0 z-30 border-b border-w-border bg-w-canvas/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top,0px)] sm:px-8 lg:px-10">
            <div className="sm:hidden">{brand(false)}</div>
            <div className="hidden sm:block" />
            <div className="flex items-center gap-2">
              <NotificationBell area={area} />
              {area === "trainer" && <ThemeToggleButton className="sm:hidden" />}
              <div className="sm:hidden">
                <AvatarMenu />
              </div>
            </div>
          </div>
        </header>
      )}
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1200px] px-4 py-6 focus:outline-none sm:px-8 sm:py-8 lg:px-10">
        <GymBanners staff={area === "trainer"} />
        <Outlet />
      </main>
      {!immersive && (
        <nav aria-label="Main" className="print-hide fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:hidden">
          {area === "member" ? (
            <div className="w-dock mx-auto grid max-w-md grid-cols-5 items-center rounded-[1.75rem] p-1.5">
              {tabs.map((s) => (
                <NavLink key={s.id} to={screenPath(area, s)} end={s.path === ""} className={tab}>
                  <s.icon className="h-5 w-5" aria-hidden="true" />
                  <span className="max-w-full truncate">{s.label ?? s.title}</span>
                </NavLink>
              ))}
            </div>
          ) : (
            <div className="w-dock mx-auto grid max-w-md grid-cols-5 items-end rounded-[1.75rem] px-1.5 py-1.5">
              {left.map((s) => (
                <NavLink key={s.id} to={screenPath(area, s)} end={s.path === ""} className={tab}>
                  <s.icon className="h-5 w-5" aria-hidden="true" />
                  <span className="max-w-full truncate">{s.label ?? s.title}</span>
                </NavLink>
              ))}
              <div className="relative flex h-[3.25rem] justify-center">
                <Button3DLink to={raised.to} haptic aria-label={raised.label} className="absolute -top-7 !h-14 !min-h-0 !w-14 !rounded-full !p-0">
                  <RaisedIcon className="h-6 w-6" aria-hidden="true" />
                </Button3DLink>
                <span aria-hidden="true" className="absolute bottom-0.5 text-[0.6875rem] font-semibold text-w-muted">
                  {short}
                </span>
              </div>
              {right.map((s) => (
                <NavLink key={s.id} to={screenPath(area, s)} className={tab}>
                  <s.icon className="h-5 w-5" aria-hidden="true" />
                  <span className="max-w-full truncate">{s.label ?? s.title}</span>
                </NavLink>
              ))}
            </div>
          )}
        </nav>
      )}
    </div>
  );
}
