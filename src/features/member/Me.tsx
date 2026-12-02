import { useEffect } from "react";
import { MapPin, ShieldCheck, UserCheck } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useProfile } from "@/api";
import type { ProfileData } from "@/api";
import { Avatar } from "@/design/Avatar";
import { setHapticsEnabled } from "@/design/haptics";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard, SkeletonRows } from "@/design/Skeleton";
import { ConsentCard } from "@/features/member/me/ConsentCard";
import { DataRequests } from "@/features/member/me/DataRequests";
import { PreferencesCard } from "@/features/member/me/PreferencesCard";
import { formatDate } from "@/lib/when";

/** Me: your details, what you have agreed to, which emails you get, and requests for your data. */
export default function Me() {
  const query = useProfile();
  return (
    <div className="space-y-6">
      <QueryBoundary query={query} errorTitle="We couldn’t load your details" skeleton={<MeSkeleton />}>
        {(p) => <MeContent p={p} />}
      </QueryBoundary>
    </div>
  );
}

function MeContent({ p }: { p: ProfileData }) {
  const { hash } = useLocation();
  // The device keeps a copy of the vibration choice so a buzz doesn’t have to ask the database.
  useEffect(() => setHapticsEnabled(p.hapticsOn), [p.hapticsOn]);
  // Links such as /m/me#consent land on that section once it has loaded.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [hash]);

  return (
    <div className="space-y-6">
      <header className="relative overflow-hidden rounded-[1.75rem] border border-w-border bg-[#161412] p-6 text-white shadow-lg sm:p-8 dark:ring-1 dark:ring-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#fc5200]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-w-lavender/15 blur-3xl"
        />
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={p.name} className="h-16 w-16 shrink-0 border-2 border-white/25 text-xl shadow-md" />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-0.5 text-xs font-semibold text-white/90">
                <span className="h-2 w-2 rounded-full bg-[#fc5200]" aria-hidden="true" />
                <span>Your details and choices</span>
              </div>
              <h1 className="mt-2 font-display text-[2.35rem] font-extrabold leading-[0.95] tracking-tight text-white sm:text-[3rem]">
                Me
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
              <MapPin className="h-3.5 w-3.5 text-[#ff7a3d]" aria-hidden="true" />
              {p.branchName}
            </span>
            {p.trainerName && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
                <UserCheck className="h-3.5 w-3.5 text-[#ff7a3d]" aria-hidden="true" />
                Coach {p.trainerName.split(" ")[0]}
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="profile-title" className="w-card p-5 sm:p-6">
            <div className="flex items-center gap-4">
              <Avatar name={p.name} className="h-14 w-14 shrink-0" />
              <div className="min-w-0">
                <h2 id="profile-title" className="truncate text-xl font-bold text-w-ink">{p.name}</h2>
                <p className="text-sm text-w-muted">Member since {formatDate(p.joinedOn)}</p>
              </div>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-w-border pt-4 text-[0.95rem]">
              <Detail label="Mobile" value={p.phone} />
              <Detail label="Email" value={p.email ?? "None on file"} />
              <Detail label="Home branch" value={p.branchName} />
              <Detail label="Your trainer" value={p.trainerName ?? "Not assigned yet"} />
            </dl>
            <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-w-surface-alt px-3.5 py-2 text-xs font-medium text-w-muted">
              <ShieldCheck className="h-4 w-4 shrink-0 text-w-accent-fg" aria-hidden="true" />
              To change your details, ask the front desk.
            </p>
          </section>
          <ConsentCard consents={p.consents} />
        </div>

        <div className="min-w-0 space-y-6">
          <PreferencesCard p={p} />
          <DataRequests p={p} />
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
    <div className="space-y-5" role="status" aria-label="Loading your details">
      <SkeletonCard />
      <SkeletonRows rows={4} />
    </div>
  );
}
