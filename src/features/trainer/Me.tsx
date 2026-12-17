import { useState } from "react";
import { Building2, ShieldCheck } from "lucide-react";
import { useMe } from "@/api/hooks";
import type { Me as MeData } from "@/api/me";
import { Avatar } from "@/design/Avatar";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard, SkeletonRows } from "@/design/Skeleton";
import { useToast } from "@/design/Toast";
import { setHapticsEnabled } from "@/design/haptics";
import { AppearanceCard, HapticsCard, NotificationPrefsCard } from "@/features/member/me/PreferencesCard";

interface TrainerPrefs {
  sessionReminders: boolean;
  clientLogs: boolean;
  scheduleChanges: boolean;
  hapticsOn: boolean;
}

const DEFAULT_PREFS: TrainerPrefs = {
  sessionReminders: true,
  clientLogs: true,
  scheduleChanges: true,
  hapticsOn: true,
};

function readPrefs(userId: string): TrainerPrefs {
  try {
    const raw = localStorage.getItem(`ember.trainer.prefs.${userId}`);
    return raw ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<TrainerPrefs>) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

/** Trainer Me (S04): profile details, email notification preferences, appearance, and haptics. */
export default function TrainerMe() {
  const query = useMe();
  return (
    <div className="space-y-6">
      <QueryBoundary query={query} errorTitle="We couldn’t load your profile" skeleton={<MeSkeleton />}>
        {(me) => <TrainerMeContent me={me} />}
      </QueryBoundary>
    </div>
  );
}

function TrainerMeContent({ me }: { me: MeData }) {
  const [prefs, setPrefs] = useState<TrainerPrefs>(() => readPrefs(me.userId));
  const toast = useToast();

  const updatePref = <K extends keyof TrainerPrefs>(key: K, value: TrainerPrefs[K], title: string) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try {
      localStorage.setItem(`ember.trainer.prefs.${me.userId}`, JSON.stringify(next));
    } catch {
      /* Storage unavailable. */
    }
    toast({ title, tone: "success" });
  };

  const branchSummary = me.branches.map((b) => b.name).join(", ") || "All branches";

  return (
    <div className="space-y-6">
      <header className="relative overflow-hidden rounded-[1.75rem] border border-w-border bg-[#161412] p-6 text-white shadow-lg sm:p-8 dark:ring-1 dark:ring-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#fc5200]/20 blur-3xl"
        />
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={me.name} className="h-16 w-16 shrink-0 border-2 border-white/25 text-xl shadow-md" />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-0.5 text-xs font-semibold text-white/90">
                <span className="h-2 w-2 rounded-full bg-[#fc5200]" aria-hidden="true" />
                <span>Coach profile and preferences</span>
              </div>
              <h1 className="mt-2 font-display text-[2.35rem] font-extrabold leading-[0.95] tracking-tight text-white sm:text-[3rem]">
                Me
              </h1>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90 sm:self-center">
            <Building2 className="h-3.5 w-3.5 text-[#ff7a3d]" aria-hidden="true" />
            {branchSummary}
          </span>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="profile-title" className="w-card p-5 sm:p-6">
            <div className="flex items-center gap-4">
              <Avatar name={me.name} className="h-14 w-14 shrink-0" />
              <div className="min-w-0">
                <h2 id="profile-title" className="truncate text-xl font-bold text-w-ink">{me.name}</h2>
                <p className="text-sm text-w-muted">{me.tenant?.name ?? "Coach"}</p>
              </div>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-w-border pt-4 text-[0.95rem]">
              <Detail label="Mobile" value={me.phone ?? "None on file"} />
              <Detail label="Email" value={me.email ?? "None on file"} />
              <Detail label="Branches" value={branchSummary} />
              <Detail label="Role" value="Trainer" />
            </dl>
            <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-w-surface-alt px-3.5 py-2 text-xs font-medium text-w-muted">
              <ShieldCheck className="h-4 w-4 shrink-0 text-w-accent-fg" aria-hidden="true" />
              To update your branches or details, ask your gym owner.
            </p>
          </section>

          <AppearanceCard />
        </div>

        <div className="min-w-0 space-y-6">
          <NotificationPrefsCard
            email={me.email}
            options={[
              {
                key: "sessionReminders",
                label: "Session bookings and reminders",
                description: "When a client books, moves or cancels a personal-training session.",
                checked: prefs.sessionReminders,
              },
              {
                key: "clientLogs",
                label: "Client workout updates",
                description: "When an assigned client finishes a workout or sends a check-in.",
                checked: prefs.clientLogs,
              },
              {
                key: "scheduleChanges",
                label: "Schedule and leave updates",
                description: "Changes to your shifts, branch coverage or approved leave.",
                checked: prefs.scheduleChanges,
              },
            ]}
            onToggle={(key, next, label) => updatePref(key as keyof TrainerPrefs, next, `${label}: ${next ? "on" : "off"}`)}
          />
          <HapticsCard
            checked={prefs.hapticsOn}
            onChange={(next) => {
              setHapticsEnabled(next);
              updatePref("hapticsOn", next, `Vibration: ${next ? "on" : "off"}`);
            }}
          />
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-w-surface-alt/65 px-3.5 py-2.5">
      <dt className="text-xs font-semibold text-w-muted">{label}</dt>
      <dd className="mt-0.5 break-words font-semibold text-w-ink">{value}</dd>
    </div>
  );
}

function MeSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading your profile">
      <SkeletonCard />
      <SkeletonRows rows={3} />
    </div>
  );
}
