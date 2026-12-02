import { useState } from "react";
import { Flame, Scale, Sparkles, TrendingUp } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useProgress } from "@/api";
import type { ProgressData } from "@/api";
import { SubNav } from "@/app/SubNav";
import { SCREENS } from "@/app/screens";
import { Button3D } from "@/design/Button3D";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard } from "@/design/Skeleton";
import { formatValue } from "@/design/charts/scale";
import { useSession } from "@/app/SessionContext";
import {
  RANGES,
  completionTotals,
  measurementInfo,
  planCharts,
  pointsFor,
  rangeStart,
  summarize,
  type ChartSlot,
  type MemberMeasurementKind,
  type PlannedChart,
  type RangeKey,
} from "@/domain/progress";
import { AttendanceCard, CompletionCard, MeasurementsCard, StrengthCard, VolumeCard, WeightCard, type Range } from "@/features/member/progress/Charts";
import { Goals } from "@/features/member/progress/Goals";
import { KeyStats } from "@/features/member/progress/KeyStats";
import { useRememberedFlag } from "@/features/member/progress/useRemembered";
import { LogSheet } from "@/features/member/progress/LogSheet";
import { Chips } from "@/features/member/progress/MetricCard";
import { Photos } from "@/features/member/progress/Photos";
import { RecordsShelf } from "@/features/member/progress/Records";
import { formatWeekdayDate } from "@/lib/when";

/** Progress: athletic performance journey with photographic hero, interactive charts, records, goals, and photos. */
export default function Progress() {
  const query = useProgress();
  const screen = SCREENS.member.find((s) => s.id === "progress")!;
  return (
    <div>
      <SubNav area="member" screen={screen} />
      <QueryBoundary query={query} errorTitle="We couldn’t load your progress" skeleton={<ProgressSkeleton />}>
        {(data) => <ProgressContent data={data} />}
      </QueryBoundary>
    </div>
  );
}

function buildInsight(data: ProgressData, range: Range): { headline: string; completionPct: number | null; completed: number; scheduled: number } {
  const done = completionTotals(data.completion.slice(range.firstWeek));
  const records = data.records.filter((r) => r.date >= range.from);
  const weight = summarize(pointsFor(data.measurements, "weight", range.from, range.to));
  const completionPct = done.completionRate === null ? null : Math.round(done.completionRate * 100);

  if (done.scheduled > 0 && completionPct !== null) {
    const base = `You’ve completed ${completionPct}% of your scheduled sessions (${done.completed} of ${done.scheduled})`;
    if (records.length > 0) {
      return {
        headline: `${base} and set ${records.length} personal ${records.length === 1 ? "record" : "records"} in this window.`,
        completionPct,
        completed: done.completed,
        scheduled: done.scheduled,
      };
    }
    if (weight && weight.change !== 0) {
      return {
        headline: `${base}, with weight ${weight.change < 0 ? "down" : "up"} ${formatValue(Math.abs(weight.change), 1)} kg.`,
        completionPct,
        completed: done.completed,
        scheduled: done.scheduled,
      };
    }
    return { headline: `${base}. Keep the momentum rolling.`, completionPct, completed: done.completed, scheduled: done.scheduled };
  }

  return {
    headline: "Every logged workout, lift, and measurement builds your training story here.",
    completionPct: null,
    completed: 0,
    scheduled: 0,
  };
}

function ProgressHero({
  data,
  range,
  insight,
  onLog,
}: {
  data: ProgressData;
  range: Range;
  insight: ReturnType<typeof buildInsight>;
  onLog: () => void;
}) {
  const activeGoal = data.goals.find((g) => g.status === "active" && g.fraction !== null);
  const goalPct = activeGoal?.fraction !== null && activeGoal?.fraction !== undefined ? Math.round(activeGoal.fraction * 100) : null;
  const ringPct = insight.completionPct ?? goalPct ?? 0;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(100, Math.max(0, ringPct)) / 100);

  return (
    <section
      aria-label="Fitness journey overview"
      className="relative overflow-hidden rounded-[1.75rem] border border-w-border bg-[#141210] text-white shadow-lg dark:ring-1 dark:ring-white/10"
    >
      <img
        src="/images/member/progress-hero.jpg"
        alt="Athlete preparing a barbell in the gym"
        className="absolute inset-0 h-full w-full object-cover object-[center_30%] opacity-95"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#12100e]/88 via-[#12100e]/45 to-[#12100e]/65 lg:bg-gradient-to-r lg:from-[#12100e]/90 lg:via-[#12100e]/52 lg:to-[#12100e]/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#fc5200]/15 blur-3xl"
      />

      <div className="relative z-10 grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-white/90 backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-[#fc5200]" aria-hidden="true" />
            <span>{formatWeekdayDate(data.today)}</span>
          </div>
          <h1 className="mt-3 font-display text-[2.45rem] font-extrabold leading-[0.95] tracking-tight text-white sm:text-[3.25rem]">
            Your fitness progress
          </h1>
          <p className="mt-3 max-w-[56ch] text-[0.98rem] leading-relaxed text-white/85">
            {insight.headline}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button3D variant="ember" onClick={onLog}>
              <Scale className="h-4 w-4" aria-hidden="true" />
              Log your weight or a measurement
            </Button3D>
            {activeGoal && goalPct !== null && (
              <div className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm">
                <Flame className="h-4 w-4 text-[#ff7a3d]" aria-hidden="true" />
                <span>
                  {activeGoal.title}: <strong className="text-white">{goalPct}%</strong>
                </span>
              </div>
            )}
          </div>
        </div>

        {(insight.completionPct !== null || goalPct !== null) && (
          <div className="flex items-center gap-4 self-start rounded-2xl border border-white/15 bg-black/45 p-4 backdrop-blur-md lg:self-center">
            <div className="relative grid h-24 w-24 shrink-0 place-items-center">
              <svg viewBox="0 0 104 104" className="h-full w-full -rotate-90" aria-hidden="true">
                <circle cx="52" cy="52" r={radius} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="9" />
                <circle
                  cx="52"
                  cy="52"
                  r={radius}
                  fill="none"
                  stroke="#fc5200"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  className="transition-[stroke-dashoffset] duration-700 ease-out"
                />
              </svg>
              <span className="absolute font-display text-2xl font-extrabold text-white tabular">
                {ringPct}%
              </span>
            </div>
            <div className="min-w-[8.5rem]">
              <p className="text-xs font-semibold tracking-wider text-white/65">
                {insight.completionPct !== null ? "Consistency" : "Active goal"}
              </p>
              <p className="mt-0.5 text-sm font-bold text-white">
                {insight.completionPct !== null
                  ? `${insight.completed} of ${insight.scheduled} workouts`
                  : activeGoal?.title}
              </p>
              <p className="mt-1 text-xs text-white/70">
                {range.from === data.weeks[0] ? "All time" : "Selected range"}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function ProgressContent({ data }: { data: ProgressData }) {
  const [params, setParams] = useSearchParams();
  const asked = params.get("log");
  const [key, setKey] = useState<RangeKey>("12w");
  const [logging, setLogging] = useState<MemberMeasurementKind | null>(asked && measurementInfo(asked) ? (asked as MemberMeasurementKind) : null);
  const [lastKind, setLastKind] = useState<MemberMeasurementKind>("weight");

  const earliest = data.weeks[0] ?? data.today;
  const start = rangeStart(key, data.today, earliest);
  const from = start < earliest ? earliest : start;
  const range: Range = { from, to: data.today, firstWeek: Math.max(0, data.weeks.findIndex((w) => w >= from)) };
  const { session } = useSession();
  const [more, setMore] = useRememberedFlag(`ember.progress.moreCharts.${session?.userId ?? "anonymous"}`);
  const plan = planCharts(data.goals, data.strength.map((x) => x.exerciseId));
  const insight = buildInsight(data, range);

  const chart = (c: PlannedChart | { slot: ChartSlot }) => {
    const planned = c as PlannedChart;
    switch (c.slot) {
      case "weight": return <WeightCard key="weight" data={data} range={range} onLog={() => open("weight")} />;
      case "measurements": return <MeasurementsCard key="measurements" data={data} range={range} onLog={() => open("waist")} initialKind={planned.kind} />;
      case "strength": return <StrengthCard key="strength" data={data} range={range} initialExerciseId={planned.exerciseId} />;
      case "volume": return <VolumeCard key="volume" data={data} range={range} />;
      case "attendance": return <AttendanceCard key="attendance" data={data} range={range} />;
    }
  };
  const open = (kind: MemberMeasurementKind) => {
    setLastKind(kind);
    setLogging(kind);
  };
  const close = () => {
    setLogging(null);
    if (params.has("log")) {
      params.delete("log");
      setParams(params, { replace: true });
    }
  };

  return (
    <div className="space-y-7">
      <ProgressHero data={data} range={range} insight={insight} onLog={() => open("weight")} />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Chips label="Date range" value={key} options={RANGES.map((r) => ({ value: r.key, label: r.label }))} onChange={setKey} />
        <p className="text-xs font-medium text-w-muted">Showing data from {range.from} to {range.to}</p>
      </div>

      <KeyStats data={data} range={range} />

      <section aria-labelledby="perf-heading" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <TrendingUp className="h-5 w-5 text-w-accent-fg" aria-hidden="true" />
          <h2 id="perf-heading" className="font-display text-2xl font-extrabold tracking-tight text-w-ink">
            Performance &amp; transformation
          </h2>
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-2">
          {plan.linked.map((c) => chart(c))}
          <CompletionCard data={data} range={range} />
          {plan.rest.length > 0 && (
            <details open={more} onToggle={(e) => setMore(e.currentTarget.open)} className="w-card px-5 lg:col-span-2">
              <summary className="flex min-h-[3.5rem] cursor-pointer items-center justify-between gap-3 text-lg font-bold text-w-ink">
                More charts
                <span className="rounded-full bg-w-surface-alt px-2.5 py-0.5 text-sm font-semibold text-w-muted">{plan.rest.length}</span>
              </summary>
              <div className="grid items-start gap-5 pb-5 pt-2 lg:grid-cols-2">{plan.rest.map((slot) => chart({ slot }))}</div>
            </details>
          )}
        </div>
      </section>

      <div className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-5 w-5 text-w-champagne-fg" aria-hidden="true" />
          <h2 id="achieve-heading" className="font-display text-2xl font-extrabold tracking-tight text-w-ink">
            Achievements &amp; targets
          </h2>
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <RecordsShelf data={data} />
          <Goals goals={data.goals} />
        </div>
      </div>

      <Photos />
      <LogSheet open={logging !== null} initialKind={logging ?? lastKind} data={data} onClose={close} />
    </div>
  );
}

function ProgressSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading your progress">
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </div>
  );
}
