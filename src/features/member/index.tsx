import { lazy } from "react";
import { AreaRoutes } from "@/app/AreaRoutes";
import { registerScreens } from "@/app/screens";
import { memberScreens } from "@/app/screens/member";
import { MemberShell } from "@/features/member/MemberShell";

registerScreens("member", memberScreens);

/** Member area. Each screen is a separate file, loaded when the member opens it. Keys are screen ids from src/app/screens.ts. */
const implemented = {
  today: lazy(() => import("@/features/member/Today")),
  program: lazy(() => import("@/features/member/Program")),
  workout: lazy(() => import("@/features/member/Workout")),
  exercises: lazy(() => import("@/features/member/workout/WorkoutHome")),
  "workout-overview": lazy(() => import("@/features/member/workout/WorkoutOverview")),
  "exercise-learn": lazy(() => import("@/features/member/workout/ExerciseLearn")),
  "exercise-learn-direct": lazy(() => import("@/features/member/workout/ExerciseLearn")),
  book: lazy(() => import("@/features/member/Bookings")),
  bookings: lazy(() => import("@/features/member/BookingsRedirect")),
  membership: lazy(() => import("@/features/member/Membership")),
  receipt: lazy(() => import("@/features/member/Receipt")),
  pass: lazy(() => import("@/features/member/Pass")),
  me: lazy(() => import("@/features/member/Me")),
  progress: lazy(() => import("@/features/member/Progress")),
  reviews: lazy(() => import("@/features/member/Reviews")),
  "workout-complete": lazy(() => import("@/features/member/WorkoutComplete")),
  notifications: lazy(() => import("@/features/notifications/NotificationsPage")),
};

export default function MemberArea() {
  return <AreaRoutes area="member" shell={<MemberShell />} implemented={implemented} />;
}
