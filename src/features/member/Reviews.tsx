import { useEffect, useRef, useState } from "react";
import { CalendarCheck, ChevronDown, ChevronUp, Lock, MessageSquareText, Sparkles } from "lucide-react";
import { useMarkReviewsRead, useReviews } from "@/api";
import type { CheckInView, ReviewView } from "@/api";
import { SubNav } from "@/app/SubNav";
import { SCREENS } from "@/app/screens";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard } from "@/design/Skeleton";
import { EmptyState } from "@/design/States";
import { istDateOf } from "@/domain/dates";
import { TrainerAvatar } from "@/features/member/components/TrainerAvatar";
import { CheckInForm, RECOVERY_WORDS } from "@/features/member/reviews/CheckInForm";
import { formatDate, formatDayMonth } from "@/lib/when";

/** “Effort 8 of 10, recovery: tired”, or just the part that was answered. */
function checkInLine(c: CheckInView): string {
  const parts = [
    c.effort !== undefined ? `effort ${c.effort} of 10` : "",
    c.recovery !== undefined ? `recovery: ${RECOVERY_WORDS[c.recovery - 1]!.toLowerCase()}` : "",
  ].filter(Boolean);
  const line = parts.join(", ");
  return line ? line.charAt(0).toUpperCase() + line.slice(1) : "Note only";
}

/** Reviews: personal coaching journal with featured latest review, coaching insights, timeline, and check-ins. */
export default function Reviews() {
  const query = useReviews();
  const screen = SCREENS.member.find((s) => s.id === "reviews")!;
  return (
    <div>
      <SubNav area="member" screen={screen} />
      <QueryBoundary query={query} errorTitle="We couldn’t load your reviews" skeleton={<SkeletonCard label="Loading your reviews" />}>
        {(data) => <ReviewsContent reviews={data.reviews} checkIns={data.checkIns} />}
      </QueryBoundary>
    </div>
  );
}

function ReviewsHero({ latest, latestCheckIn, totalReviews }: { latest?: ReviewView; latestCheckIn?: CheckInView; totalReviews: number }) {
  const firstName = latest ? (latest.trainerName.split(" ")[0] ?? latest.trainerName) : "Your coach";
  const todayIso = istDateOf(new Date().toISOString());

  return (
    <section
      aria-label="Personal coaching journal"
      className="relative overflow-hidden rounded-[1.75rem] border border-w-border bg-[#161412] text-white shadow-lg dark:ring-1 dark:ring-white/10"
    >
      <img
        src="/images/member/reviews-hero.jpg"
        alt="Training studio floor and strength equipment"
        className="absolute inset-0 h-full w-full object-cover object-[center_45%] opacity-90"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#141210]/85 via-[#141210]/50 to-[#141210]/75 lg:bg-gradient-to-r lg:from-[#141210]/88 lg:via-[#141210]/52 lg:to-[#141210]/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-12 -bottom-16 h-60 w-60 rounded-full bg-[#fc5200]/12 blur-3xl"
      />

      <div className="relative z-10 grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] lg:items-center lg:gap-8">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 backdrop-blur-sm">
            <Lock className="h-3.5 w-3.5 text-[#ff7a3d]" aria-hidden="true" />
            <span>Coaching journal, private notes stay with your coach</span>
          </div>
          <h1 className="mt-3 font-display text-[2.35rem] font-extrabold leading-[0.95] tracking-tight text-white sm:text-[3.1rem]">
            Reviews &amp; check-ins
          </h1>
          <p className="mt-2.5 max-w-[54ch] text-sm leading-relaxed text-white/80 sm:text-[0.95rem]">
            Shared feedback from your trainer alongside your training check-ins, effort, and recovery signals.
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-3 sm:max-w-md">
            <div className="rounded-xl border border-white/12 bg-white/8 px-3.5 py-2.5 backdrop-blur-sm">
              <dt className="text-[0.7rem] font-semibold tracking-wide text-white/65">Shared reviews</dt>
              <dd className="mt-0.5 font-display text-2xl font-extrabold text-white tabular">{totalReviews}</dd>
            </div>
            <div className="rounded-xl border border-white/12 bg-white/8 px-3.5 py-2.5 backdrop-blur-sm">
              <dt className="text-[0.7rem] font-semibold tracking-wide text-white/65">Latest check-in</dt>
              <dd className="mt-0.5 truncate text-sm font-bold text-white">
                {latestCheckIn
                  ? latestCheckIn.effort !== undefined
                    ? `Effort ${latestCheckIn.effort}/10`
                    : formatDayMonth(istDateOf(latestCheckIn.createdAt))
                  : "None yet"}
              </dd>
            </div>
          </dl>
        </div>

        {latest ? (
          <article
            aria-label={`Featured review from Coach ${firstName}`}
            className="rounded-2xl border border-white/15 bg-black/50 p-5 backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <TrainerAvatar name={latest.trainerName} size="md" className="border-white/30" />
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#ff7a3d]">Latest coaching note</p>
                  <h2 className="font-bold text-white">Coach {firstName}</h2>
                  <p className="text-xs text-white/70">{formatDate(istDateOf(latest.createdAt))}</p>
                </div>
              </div>
              {latest.unread && (
                <span className="rounded-full bg-[#fc5200] px-2.5 py-1 text-xs font-bold text-white">New</span>
              )}
            </div>
            <blockquote className="mt-3.5 border-l-2 border-[#fc5200] pl-3.5 text-[0.95rem] leading-relaxed text-white/95">
              {latest.body}
            </blockquote>
            {latest.followUpOn && (
              <div className="mt-3.5 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
                <CalendarCheck className="h-3.5 w-3.5 text-[#ff7a3d]" aria-hidden="true" />
                <span>
                  Follow-up {latest.followUpOn < todayIso ? "was" : "is"} on {formatDate(latest.followUpOn)}.
                </span>
              </div>
            )}
          </article>
        ) : (
          <div className="rounded-2xl border border-white/15 bg-black/45 p-5 backdrop-blur-md">
            <p className="text-xs font-semibold tracking-wide text-[#ff7a3d]">Coaching spotlight</p>
            <p className="mt-1.5 text-sm leading-relaxed text-white/85">
              When your trainer shares a review of your block, it appears here with your next follow-up date.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function ReviewsContent({ reviews, checkIns }: { reviews: ReviewView[]; checkIns: CheckInView[] }) {
  const markRead = useMarkReviewsRead();
  const sent = useRef(false);
  // Which reviews were new when the screen opened stays on screen, even though opening it marks them read.
  const [wasNew] = useState(() => new Set(reviews.filter((r) => r.unread).map((r) => r.id)));
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(reviews[0] ? [reviews[0].id] : []));

  useEffect(() => {
    if (wasNew.size && !sent.current) {
      sent.current = true;
      markRead.mutate();
    }
  }, [wasNew, markRead]);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const todayIso = istDateOf(new Date().toISOString());
  const latest = reviews[0];
  const latestCheckIn = checkIns[0];

  return (
    <div className="space-y-7">
      <ReviewsHero
        latest={latest ? { ...latest, unread: wasNew.has(latest.id) } : undefined}
        latestCheckIn={latestCheckIn}
        totalReviews={reviews.length}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-8">
        <section aria-labelledby="shared-title" className="min-w-0 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-w-accent-fg" aria-hidden="true" />
              <h2 id="shared-title" className="font-display text-2xl font-extrabold tracking-tight text-w-ink">
                Shared with you
              </h2>
            </div>
            {reviews.length > 0 && (
              <span className="rounded-full bg-w-surface-alt px-3 py-1 text-xs font-semibold text-w-muted">
                {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
              </span>
            )}
          </div>

          {reviews.length === 0 ? (
            <EmptyState icon={MessageSquareText} title="No reviews yet">
              When your trainer shares a review of your progress it appears here, newest first.
            </EmptyState>
          ) : (
            <ol className="relative space-y-4 before:absolute before:bottom-4 before:left-[1.35rem] before:top-4 before:w-px before:bg-w-border">
              {reviews.map((r, idx) => {
                const isNew = wasNew.has(r.id);
                const isLatest = idx === 0;
                const firstName = r.trainerName.split(" ")[0] ?? r.trainerName;
                const isLong = r.body.length > 160;
                const isOpen = !isLong || expanded.has(r.id);

                return (
                  <li key={r.id} className="relative pl-12">
                    <span
                      aria-hidden="true"
                      className={`absolute left-3 top-5 grid h-5 w-5 place-items-center rounded-full border-2 ${isNew
                        ? "border-w-accent bg-w-accent"
                        : isLatest
                          ? "border-w-ink bg-w-ink"
                          : "border-w-border-strong bg-w-surface"
                        }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${isNew || isLatest ? "bg-white" : "bg-w-muted"}`} />
                    </span>

                    <article
                      aria-label={`Review from Coach ${firstName}, ${formatDayMonth(istDateOf(r.createdAt))}`}
                      className={`rounded-[1.25rem] border p-5 transition-colors sm:p-6 ${isNew
                        ? "border-w-lavender bg-w-lavender-soft text-w-ink"
                        : isLatest
                          ? "w-card border-w-border-strong"
                          : "w-card"
                        }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <TrainerAvatar name={r.trainerName} size="sm" />
                          <div>
                            <h3 className="font-bold text-w-ink">Coach {firstName}</h3>
                            <p className="text-xs text-w-muted">{formatDate(istDateOf(r.createdAt))}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {isLatest && !isNew && (
                            <span className="rounded-full border border-w-border bg-w-surface-alt px-2.5 py-1 text-xs font-semibold text-w-muted">
                              Latest
                            </span>
                          )}
                          {isNew && (
                            <span className="rounded-full border border-w-lavender bg-w-surface px-2.5 py-1 text-xs font-bold text-w-ink">
                              New
                            </span>
                          )}
                        </div>
                      </div>

                      <p className={`mt-3 max-w-[70ch] text-[0.95rem] leading-relaxed text-w-ink ${!isOpen ? "line-clamp-3" : ""}`}>
                        {r.body}
                      </p>

                      {isLong && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(r.id)}
                          className="mt-2 inline-flex min-h-[2.75rem] items-center gap-1 text-xs font-bold text-w-accent-fg underline-offset-4 hover:underline"
                        >
                          {isOpen ? (
                            <>
                              Show less <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </>
                          ) : (
                            <>
                              Read full review <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </>
                          )}
                        </button>
                      )}

                      {r.followUpOn && (
                        <p className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-w-border bg-w-surface-alt px-3 py-1.5 text-sm font-semibold text-w-ink">
                          <CalendarCheck className="h-4 w-4 text-w-accent-fg" aria-hidden="true" />
                          Follow-up {r.followUpOn < todayIso ? "was" : "is"} on {formatDate(r.followUpOn)}.
                        </p>
                      )}
                    </article>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="min-w-0 space-y-5 lg:sticky lg:top-6">
          <CheckInForm />
          <section aria-labelledby="mine-title" className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="mine-title" className="font-display text-xl font-extrabold tracking-tight text-w-ink">
                Your check-ins
              </h2>
              {checkIns.length > 0 && (
                <span className="text-xs font-semibold text-w-muted">{checkIns.length} logged</span>
              )}
            </div>
            {checkIns.length === 0 ? (
              <p className="rounded-xl border border-w-border bg-w-surface-alt px-4 py-4 text-[0.95rem] text-w-muted">
                You have not sent a check-in yet. It takes two taps.
              </p>
            ) : (
              <ol className="space-y-2.5">
                {checkIns.map((c) => (
                  <li key={c.id} className="w-card px-4 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-w-muted">{formatDate(istDateOf(c.createdAt))}</p>
                      {c.effort !== undefined && (
                        <span className="rounded-full bg-w-surface-alt px-2 py-0.5 text-[0.7rem] font-bold text-w-ink">
                          RPE {c.effort}/10
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-semibold text-w-ink">{checkInLine(c)}</p>
                    {c.obstacles && <p className="mt-1 text-[0.92rem] text-w-muted">{c.obstacles}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
