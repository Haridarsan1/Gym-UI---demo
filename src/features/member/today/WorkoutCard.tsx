import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarClock, Check, ClipboardList, Clock, Dumbbell, Moon, Snowflake } from "lucide-react";
import type { TodayData } from "@/api/member";
import { Button3DLink } from "@/design/Button3D";
import { formatDate, formatDayMonth, formatWeekdayDate } from "@/lib/when";
import type { ReactNode } from "react";

function Card({ labelledBy, tone = "surface", children }: { labelledBy: string; tone?: "surface" | "sage" | "hero"; children: ReactNode }) {
  if (tone === "hero") {
    return (
      <section
        aria-labelledby={labelledBy}
        className="relative overflow-hidden rounded-[1.5rem] border border-[#2C2825] bg-[#1B1917] p-6 text-[#F5F0E6] shadow-[0_14px_34px_-18px_rgba(20,20,20,0.55)] dark:border-w-border-strong sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9AC79]/50 to-transparent"
        />
        <div className="relative">{children}</div>
      </section>
    );
  }
  const surface =
    tone === "sage"
      ? "rounded-[1.25rem] border border-w-sage/40 bg-w-sage-soft text-w-ink shadow-sm"
      : "w-card";
  return (
    <section aria-labelledby={labelledBy} className={`${surface} p-6`}>
      {children}
    </section>
  );
}

const coach = (name: string) => `Coach ${name.split(" ")[0]}`;

/**
 * The main card. It shows today’s workout, or a rest day, or says the plan is on its way, or explains that the
 * membership needs attention. A skipped or partly done workout is never shown in red.
 */
export function WorkoutCard({ t }: { t: TodayData }) {
  const m = t.membership;

  if (!m) {
    return (
      <Card labelledBy="hero-title">
        <ClipboardList className="h-7 w-7 text-w-muted" aria-hidden="true" />
        <h2 id="hero-title" className="mt-3 text-xl font-bold text-w-ink">No membership yet</h2>
        <p className="mt-1 text-w-muted">Ask the front desk to set up your membership, and your plan will appear here.</p>
      </Card>
    );
  }
  if (m.status === "frozen") {
    return (
      <Card labelledBy="hero-title">
        <Snowflake className="h-7 w-7 text-w-lavender-fg" aria-hidden="true" />
        <h2 id="hero-title" className="mt-3 text-xl font-bold text-w-ink">Taking a break</h2>
        <p className="mt-1 text-w-muted">Your workouts start again when your freeze ends{m.frozenUntil ? ` on ${formatDate(m.frozenUntil)}` : ""}. Your plan is waiting.</p>
      </Card>
    );
  }
  if (m.status === "expired" || m.status === "canceled" || m.status === "pending" || m.status === "scheduled") {
    const copy = {
      expired: ["Your membership has ended", `It ended on ${m.endsOn ? formatDate(m.endsOn) : "an earlier date"}. Renew to keep training and checking in.`, "Renew membership"],
      canceled: ["Your membership was canceled", "Renew to start training again. Your plan and history are kept.", "Renew membership"],
      pending: ["Your membership is waiting for payment", "Pay your invoice and your plan opens up.", "See invoice"],
      scheduled: ["Your membership starts soon", `It starts on ${formatDate(m.startsOn)}.`, ""],
    }[m.status];
    return (
      <Card labelledBy="hero-title">
        <CalendarClock className="h-7 w-7 text-w-muted" aria-hidden="true" />
        <h2 id="hero-title" className="mt-3 text-xl font-bold text-w-ink">{copy[0]}</h2>
        <p className="mt-1 text-w-muted">{copy[1]}</p>
        {copy[2] && (
          <Button3DLink to="/m/membership" size="lg" className="mt-5 w-full">
            {copy[2]}
          </Button3DLink>
        )}
      </Card>
    );
  }

  const p = t.plan;
  if (p.state === "no_plan") {
    return (
      <Card labelledBy="hero-title">
        <ClipboardList className="h-7 w-7 text-w-lavender-fg" aria-hidden="true" />
        <h2 id="hero-title" className="mt-3 text-xl font-bold text-w-ink">Your plan is on its way</h2>
        <p className="mt-1 text-w-muted">
          {t.trainerName
            ? `${coach(t.trainerName)} is putting your plan together. It will appear here as soon as it is ready.`
            : "Your gym will assign a trainer and publish your plan. Ask the front desk if it has been a while."}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button3DLink to="/m/pass" variant="white">
            Open check-in pass
          </Button3DLink>
        </div>
      </Card>
    );
  }
  if (p.state === "rest") {
    return (
      <Card labelledBy="hero-title">
        <Moon className="h-7 w-7 text-w-lavender-fg" aria-hidden="true" />
        <h2 id="hero-title" className="mt-3 text-xl font-bold text-w-ink">Rest day</h2>
        <p className="mt-1 text-w-muted">
          {p.next ? `Your next workout is ${formatWeekdayDate(p.next.date)}: ${p.next.title}.` : "Nothing is planned for the next few weeks."} Rest is part of the plan.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button3DLink to="/m/pass" variant="white" className="w-full sm:w-auto">
            Open check-in pass
          </Button3DLink>
          <Button3DLink to="/m/progress?log=weight" variant="white" className="w-full sm:w-auto">
            Log your weight
          </Button3DLink>
          <Button3DLink to="/m/bookings" variant="white" className="w-full sm:w-auto">
            Book a session
          </Button3DLink>
        </div>
      </Card>
    );
  }

  // A workout today.
  if (p.logStatus === "completed" || p.logStatus === "partial" || p.logStatus === "skipped") {
    const words = {
      completed: ["Workout done", "Nice work. Rest up and eat well."],
      partial: ["Workout partly done", "Every session counts. You can do the rest next time."],
      skipped: ["Skipped today", "That is fine. Your next workout is waiting when you are."],
    }[p.logStatus];
    return (
      <Card labelledBy="hero-title" tone={p.logStatus === "completed" ? "sage" : "surface"}>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-w-surface text-w-sage-fg">
          <Check className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 id="hero-title" className="mt-3 text-xl font-bold text-w-ink">{words[0]}</h2>
        <p className="mt-1 text-w-muted">{words[1]}</p>
        {p.logStatus !== "skipped" && (
          <Link to={`/m/workout/${p.date}/complete`} className="mt-4 inline-flex min-h-[2.75rem] items-center font-semibold text-w-ink underline underline-offset-4">
            See summary
          </Link>
        )}
      </Card>
    );
  }

  const resume = p.logStatus === "draft";
  return (
    <Card labelledBy="hero-title" tone="hero">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 text-xs font-semibold text-[#F29561]">
          Today’s workout, week {p.weekNumber}
        </span>
        <Link
          to="/m/workouts"
          className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#C9C1B6] transition-colors hover:bg-white/[0.08] hover:text-white"
        >
          Workout Studio
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <h2 id="hero-title" className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-[1.85rem]">
        {p.title}
      </h2>

      <div className="mt-2.5 flex flex-wrap items-center gap-3 text-sm text-[#B4ABA0]">
        <span className="inline-flex items-center gap-1.5">
          <Dumbbell className="h-4 w-4 text-[#E87536]" aria-hidden="true" />
          <Clock className="h-4 w-4 text-[#E87536]" aria-hidden="true" />
          {p.exerciseCount} exercises, about {p.minutes} min
        </span>
        {p.newPlan && (
          <>
            <span aria-hidden="true" className="text-[#5C554E]">·</span>
            <span className="inline-flex rounded-full bg-[#B7A2C9]/20 px-2.5 py-0.5 text-xs font-semibold text-[#D1C2DF]">
              New plan from {coach(p.authorName)}, {formatDayMonth(p.startedOn)}
            </span>
          </>
        )}
      </div>

      <ul aria-label="Exercises" className="mt-5 grid gap-2 sm:grid-cols-2">
        {p.exercises.map((name, idx) => (
          <li key={name} className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm font-medium text-[#F5F0E6]">
            <span aria-hidden="true" className="font-display text-base font-bold text-[#E87536] tabular">0{idx + 1}</span>
            <span className="truncate">{name}</span>
          </li>
        ))}
        {p.moreExercises > 0 && (
          <li className="flex items-center rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-3 py-2.5 text-sm font-semibold text-[#C9AC79]">
            +{p.moreExercises} more
          </li>
        )}
      </ul>

      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <Button3DLink to={`/m/workout/${p.date}`} size="lg" haptic className="flex-1">
          {resume ? "Continue workout" : "Start workout"}
        </Button3DLink>
        <Button3DLink to={`/m/workout/${p.date}/overview`} variant="white" size="lg" className="sm:w-auto">
          3D Overview
        </Button3DLink>
      </div>
      {resume && <p className="mt-3 text-center text-sm text-[#B4ABA0]">Your sets are saved. Carry on where you stopped.</p>}
    </Card>
  );
}
