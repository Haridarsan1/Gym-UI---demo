import { useState } from "react";
import { Scale } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useProgress } from "@/api";
import type { ProgressData } from "@/api";
import { Button3D } from "@/design/Button3D";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard } from "@/design/Skeleton";
import {
  RANGES,
  measurementInfo,
  planCharts,
  rangeStart,
  type ChartSlot,
  type MemberMeasurementKind,
  type PlannedChart,
  type RangeKey,
} from "@/domain/progress";
import { AttendanceCard, CompletionCard, MeasurementsCard, StrengthCard, VolumeCard, WeightCard, type Range } from "@/features/member/progress/Charts";
import { Goals } from "@/features/member/progress/Goals";
import { KeyStats } from "@/features/member/progress/KeyStats";
import { LogSheet } from "@/features/member/progress/LogSheet";
import { Chips } from "@/features/member/progress/MetricCard";
import { Photos } from "@/features/member/progress/Photos";
import { RecordsShelf } from "@/features/member/progress/Records";
import { ProgressTabs, type ProgressTab } from "@/features/member/progress/ProgressTabs";
import { formatValue } from "@/design/charts/scale";

/** Progress: a summary strip and the active goal, then Body and Training (Reviews is its own page). */
export default function Progress() {
  const query = useProgress();
  return (
    <div>
      <QueryBoundary query={query} errorTitle="We couldn’t load your progress" skeleton={<ProgressSkeleton />}>
        {(data) => <ProgressContent data={data} />}
      </QueryBoundary>
    </div>
  );
}

const BODY_SLOTS: ChartSlot[] = ["weight", "measurements"];

/** The goal that is being worked on now, in one line with a bar. The full list of goals is under Body. */
function ActiveGoal({ data }: { data: ProgressData }) {
  const g = data.goals.find((x) => x.status === "active");
  if (!g) return null;
  const pct = g.fraction === null ? null : Math.round(g.fraction * 100);
  const left = g.current === undefined ? null : Math.abs(g.target - g.current);
  return (
    <section aria-label="Active goal" className="w-card p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="min-w-0 truncate font-bold text-w-ink">{g.title}</h2>
        {pct !== null && <span className="shrink-0 font-display text-2xl font-extrabold text-w-ink tabular">{pct}%</span>}
      </div>
      {pct !== null && (
        <div role="progressbar" aria-label={`${g.title}, progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="mt-2 h-2.5 overflow-hidden rounded-full bg-w-border">
          <div className="h-full rounded-full bg-w-ember transition-all" style={{ width: `${pct}%` }} />
        </div>
      )}
      <p className="mt-1.5 text-sm text-w-muted">{pct !== null && pct >= 100 ? "At your target" : left === null ? `Target ${formatValue(g.target, 1)} ${g.unit}` : `${formatValue(left, 1)} ${g.unit} to go`}</p>
    </section>
  );
}

function ProgressContent({ data }: { data: ProgressData }) {
  const [params, setParams] = useSearchParams();
  const asked = params.get("log");
  const tab: ProgressTab = params.get("tab") === "training" ? "training" : "body";
  const [key, setKey] = useState<RangeKey>("12w");
  const [logging, setLogging] = useState<MemberMeasurementKind | null>(asked && measurementInfo(asked) ? (asked as MemberMeasurementKind) : null);
  const [lastKind, setLastKind] = useState<MemberMeasurementKind>("weight");

  const earliest = data.weeks[0] ?? data.today;
  const start = rangeStart(key, data.today, earliest);
  const from = start < earliest ? earliest : start;
  const range: Range = { from, to: data.today, firstWeek: Math.max(0, data.weeks.findIndex((w) => w >= from)) };
  const plan = planCharts(data.goals, data.strength.map((x) => x.exerciseId));

  const open = (kind: MemberMeasurementKind) => {
    setLastKind(kind);
    setLogging(kind);
  };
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
  const close = () => {
    setLogging(null);
    if (params.has("log")) {
      params.delete("log");
      setParams(params, { replace: true });
    }
  };
  // Charts for a goal come first, then the rest. Workout completion follows the goal charts on Training.
  const inTab = (slot: ChartSlot) => (BODY_SLOTS.includes(slot) ? "body" : "training") === tab;
  const linked = plan.linked.filter((c) => inTab(c.slot));
  const rest = plan.rest.filter(inTab);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[2.2rem] font-extrabold leading-none tracking-tight text-w-ink sm:text-[2.6rem]">Progress</h1>
        <Button3D variant="ember" onClick={() => open("weight")}>
          <Scale className="h-4 w-4" aria-hidden="true" />
          Log your weight or a measurement
        </Button3D>
      </header>

      <KeyStats data={data} range={range} />
      <ActiveGoal data={data} />

      <ProgressTabs current={tab} />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Chips label="Date range" value={key} options={RANGES.map((r) => ({ value: r.key, label: r.label }))} onChange={setKey} />
        <p className="text-xs font-medium text-w-muted">Showing data from {range.from} to {range.to}</p>
      </div>

      {tab === "body" ? (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          {linked.map((c) => chart(c))}
          {rest.map((slot) => chart({ slot }))}
          <Goals goals={data.goals} />
          <div className="lg:col-span-2"><Photos /></div>
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          {linked.map((c) => chart(c))}
          <CompletionCard data={data} range={range} />
          {rest.map((slot) => chart({ slot }))}
          <div className="lg:col-span-2"><RecordsShelf data={data} /></div>
        </div>
      )}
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
