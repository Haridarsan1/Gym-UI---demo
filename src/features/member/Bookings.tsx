import { useState } from "react";
import { CalendarPlus, Clock, MapPin, ShieldCheck, Ticket } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useBookings } from "@/api";
import type { BookingsData, BookingView } from "@/api";
import { Button3D, Button3DLink } from "@/design/Button3D";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard, SkeletonRows } from "@/design/Skeleton";
import { EmptyState } from "@/design/States";
import { MEDIA, useMediaQuery } from "@/design/useMediaQuery";
import { istDateOf, weekStart } from "@/domain/dates";
import { BookFlow } from "@/features/member/bookings/BookFlow";
import { BookSheet } from "@/features/member/bookings/BookSheet";
import { PastCard, UpcomingCard } from "@/features/member/bookings/BookingCard";
import { CancelSheet } from "@/features/member/bookings/CancelSheet";
import { WeeklySchedule } from "@/features/member/bookings/WeeklySchedule";
import { TrainerAvatar } from "@/features/member/components/TrainerAvatar";
import { Chips } from "@/features/member/progress/MetricCard";
import { formatTime, formatWeekdayDate, freeCancellationText } from "@/lib/when";

const PAST_SHOWN = 6;

/** Bookings: personal gym schedule with featured upcoming session, weekly calendar, credits, and 1:1 booking flow. */
export default function Bookings() {
  const query = useBookings();
  return (
    <QueryBoundary query={query} errorTitle="We couldn’t load your bookings" skeleton={<BookingsSkeleton />}>
      {(d) => <BookingsContent d={d} />}
    </QueryBoundary>
  );
}

function BookingsHero({
  d,
  nextSession,
  onBook,
  onReschedule,
  onCancel,
}: {
  d: BookingsData;
  nextSession?: BookingView;
  onBook: () => void;
  onReschedule: (b: BookingView) => void;
  onCancel: (b: BookingView) => void;
}) {
  const noCredits = d.credits.available === 0;
  const coachName = nextSession ? `Coach ${nextSession.trainerName.split(" ")[0]}` : "";

  return (
    <section
      aria-labelledby="credits-title"
      className="relative overflow-hidden rounded-[1.75rem] border border-w-border bg-[#141210] text-white shadow-lg dark:ring-1 dark:ring-white/10"
    >
      <img
        src="/images/member/bookings-hero.jpg"
        alt="Kettlebells and weight plates in the training studio"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-95"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#12100e]/82 via-[#12100e]/45 to-[#12100e]/72 lg:bg-gradient-to-r lg:from-[#12100e]/88 lg:via-[#12100e]/48 lg:to-[#12100e]/18"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-60 w-60 rounded-full bg-[#fc5200]/15 blur-3xl"
      />

      <div className="relative z-10 grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center lg:gap-8">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-[#fc5200]" aria-hidden="true" />
            <span>{formatWeekdayDate(d.today)}, 1:1 personal training</span>
          </div>

          <h1 className="mt-3 font-display text-[2.4rem] font-extrabold leading-[0.95] tracking-tight text-white sm:text-[3.1rem]">
            Bookings
          </h1>

          <div className="mt-4">
            <h2 id="credits-title" className="text-xs font-semibold tracking-wide text-white/65">
              Training sessions
            </h2>
            {noCredits ? (
              <div className="mt-1.5">
                <p className="text-xl font-bold text-white">No training sessions left</p>
                <p className="mt-1 max-w-[50ch] text-sm text-white/80">
                  Each 1:1 session holds one credit.{" "}
                  {d.credits.reserved > 0
                    ? `${d.credits.reserved} ${d.credits.reserved === 1 ? "is" : "are"} held for your upcoming ${d.credits.reserved === 1 ? "booking" : "bookings"}. `
                    : ""}
                  Buy more sessions to book again.
                </p>
              </div>
            ) : (
              <div className="mt-1">
                <p className="flex items-baseline gap-2">
                  <span className="font-display text-5xl font-extrabold leading-none text-white tabular">
                    {d.credits.available}
                  </span>
                  {" "}
                  <span className="text-sm font-semibold text-white/80">
                    {d.credits.available === 1 ? "session left" : "sessions left"}
                  </span>
                </p>
                <p className="mt-1 text-xs text-white/70">
                  {d.credits.reserved} held for upcoming bookings, {d.credits.consumed} used.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90">
              <Clock className="h-3.5 w-3.5 text-[#ff7a3d]" aria-hidden="true" />
              {d.policy.sessionMinutes} min 1:1 session
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90">
              <ShieldCheck className="h-3.5 w-3.5 text-[#ff7a3d]" aria-hidden="true" />
              Free changes up to {d.policy.cancellationCutoffHours}h before
            </span>
          </div>

          {d.blockedReason && <p className="mt-3 text-sm text-amber-200">{d.blockedReason}</p>}

          <div className="mt-5">
            {noCredits ? (
              <Button3DLink to="/m/membership?buy=sessions" size="lg" className="w-full sm:w-auto sm:min-w-[15rem]">
                <Ticket className="h-5 w-5" aria-hidden="true" />
                Buy more sessions
              </Button3DLink>
            ) : (
              <Button3D size="lg" haptic className="w-full sm:w-auto sm:min-w-[15rem]" disabled={!!d.blockedReason} onClick={onBook}>
                <CalendarPlus className="h-5 w-5" aria-hidden="true" />
                Book a session
              </Button3D>
            )}
          </div>
        </div>

        {nextSession ? (
          <article
            aria-label={`Next session: ${formatWeekdayDate(istDateOf(nextSession.startsAt))}, ${formatTime(nextSession.startsAt)} with ${coachName}`}
            className="rounded-2xl border border-white/15 bg-black/55 p-5 backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#ff7a3d]">Next upcoming session</p>
                <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-white">
                  {formatWeekdayDate(istDateOf(nextSession.startsAt))}, {formatTime(nextSession.startsAt)}
                </h2>
                <p className="text-xs text-white/75">
                  {formatTime(nextSession.startsAt)} to {formatTime(nextSession.endsAt)}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-xs font-bold text-white">
                Booked
              </span>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <TrainerAvatar name={nextSession.trainerName} size="md" className="border-white/30" />
              <div>
                <p className="font-bold text-white">{coachName}</p>
                <p className="inline-flex items-center gap-1 text-xs text-white/75">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {nextSession.branchName}
                </p>
              </div>
            </div>

            <p className="mt-3.5 rounded-xl border border-white/12 bg-white/8 px-3 py-2 text-xs text-white/85">
              {freeCancellationText(nextSession.freeUntil, d.nowIso, d.policy.lateCancelConsumesCredit)}
            </p>

            {nextSession.canCancel && (
              <div className="mt-4 flex gap-2.5">
                {nextSession.canReschedule && (
                  <Button3D variant="white" className="flex-1" onClick={() => onReschedule(nextSession)}>
                    Reschedule
                  </Button3D>
                )}
                <Button3D variant="white" className="flex-1" onClick={() => onCancel(nextSession)}>
                  Cancel
                </Button3D>
              </div>
            )}
          </article>
        ) : (
          <div className="rounded-2xl border border-white/15 bg-black/45 p-5 backdrop-blur-md">
            <p className="text-xs font-semibold tracking-wide text-[#ff7a3d]">Ready to train</p>
            <p className="mt-1.5 text-sm leading-relaxed text-white/85">
              You have no upcoming 1:1 sessions scheduled yet. Pick a coach and time slot to lock in your next workout.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function BookingsContent({ d }: { d: BookingsData }) {
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [weekMonday, setWeekMonday] = useState(() => weekStart(d.today));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [booking, setBooking] = useState<{ reschedule?: BookingView } | null>(params.get("book") ? {} : null);
  const [cancel, setCancel] = useState<BookingView | null>(null);
  const [allPast, setAllPast] = useState(false);
  const desktop = useMediaQuery(MEDIA.desktop);
  const noCredits = d.credits.available === 0;

  const close = () => {
    setBooking(null);
    if (params.has("book")) {
      params.delete("book");
      setParams(params, { replace: true });
    }
  };

  const dayUpcoming = selectedDay ? d.upcoming.filter((b) => istDateOf(b.startsAt) === selectedDay) : d.upcoming;
  const dayPast = selectedDay ? d.past.filter((b) => istDateOf(b.startsAt) === selectedDay) : d.past;
  const past = allPast ? dayPast : dayPast.slice(0, PAST_SHOWN);
  // The cancel sheet reads the live booking, so its words follow the clock if the free time ends while it is open.
  const cancelling = cancel ? (d.upcoming.find((b) => b.id === cancel.id) ?? null) : null;

  return (
    <div className="space-y-6">
      <BookingsHero
        d={d}
        nextSession={d.upcoming[0]}
        onBook={() => setBooking({})}
        onReschedule={(b) => setBooking({ reschedule: b })}
        onCancel={(b) => setCancel(b)}
      />

      {desktop && booking !== null && (
        <section aria-label={booking.reschedule ? "Move your session" : "Book a session"} className="w-card p-6">
          <BookFlow key={booking.reschedule?.id ?? "new"} layout="split" reschedule={booking.reschedule} credits={d.credits.available} policy={d.policy} onClose={close} />
        </section>
      )}

      <WeeklySchedule
        today={d.today}
        weekMonday={weekMonday}
        selectedDay={selectedDay}
        upcoming={d.upcoming}
        past={d.past}
        onSelectDay={setSelectedDay}
        onChangeWeek={setWeekMonday}
      />

      <Chips
        label="Which sessions"
        value={tab}
        options={[
          { value: "upcoming", label: `Upcoming (${dayUpcoming.length})` },
          { value: "past", label: `Past (${dayPast.length})` },
        ]}
        onChange={setTab}
      />

      {tab === "upcoming" ? (
        dayUpcoming.length === 0 ? (
          <EmptyState
            icon={CalendarPlus}
            title={selectedDay ? "No sessions on this day" : "No sessions booked"}
            action={
              selectedDay ? (
                <Button3D variant="white" onClick={() => setSelectedDay(null)}>
                  Show all upcoming
                </Button3D>
              ) : noCredits ? undefined : (
                <Button3D variant="white" disabled={!!d.blockedReason} onClick={() => setBooking({})}>
                  Book a session
                </Button3D>
              )
            }
          >
            {selectedDay
              ? "Select another day on the calendar or clear the day filter to see all upcoming bookings."
              : noCredits
                ? "Buy more sessions to book your next one."
                : "Book a session with your trainer. You will see its free-cancellation time before you confirm."}
          </EmptyState>
        ) : (
          <ol className="grid items-start gap-4 md:grid-cols-2" aria-label="Upcoming sessions">
            {dayUpcoming.map((b) => (
              <li key={b.id}>
                <UpcomingCard b={b} policy={d.policy} nowIso={d.nowIso} onReschedule={() => setBooking({ reschedule: b })} onCancel={() => setCancel(b)} />
              </li>
            ))}
          </ol>
        )
      ) : dayPast.length === 0 ? (
        <EmptyState icon={CalendarPlus} title={selectedDay ? "No past sessions on this day" : "No past sessions yet"}>
          {selectedDay ? "Clear the day filter to view your full session history." : "Sessions you attend, cancel or miss are listed here, newest first."}
        </EmptyState>
      ) : (
        <>
          <ol className="grid gap-3 md:grid-cols-2" aria-label="Past sessions">
            {past.map((b) => (
              <li key={b.id}>
                <PastCard b={b} />
              </li>
            ))}
          </ol>
          {dayPast.length > PAST_SHOWN && (
            <button type="button" onClick={() => setAllPast(!allPast)} className="min-h-[2.75rem] font-semibold text-w-ink underline underline-offset-4">
              {allPast ? "Show fewer" : `Show all ${dayPast.length} past sessions`}
            </button>
          )}
        </>
      )}

      <BookSheet open={booking !== null && !desktop} reschedule={booking?.reschedule} credits={d.credits.available} policy={d.policy} onClose={close} />
      <CancelSheet booking={cancelling} policy={d.policy} nowIso={d.nowIso} onClose={() => setCancel(null)} />
    </div>
  );
}

function BookingsSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading your bookings">
      <SkeletonCard />
      <SkeletonRows rows={3} />
    </div>
  );
}
