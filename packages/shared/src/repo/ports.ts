import type { AuditEvent, Booking, Branch, CheckIn, Consent, CreditLedgerEntry, EmailLogEntry, Exercise, GymPolicies, Invoice, Member, Membership, MemberSettings, Notification, Payment, StaffRole, Tenant, TrainerAssignment, TrainerReview, User, WorkoutLog, WorkoutPlanVersion } from "@/domain/types";

/**
 * The data the API needs, as interfaces. This file is portable: no Dexie, no browser types, nothing but the domain records, so the same service code can
 * later run on the server against Postgres (see docs/BACKEND.md). The Dexie implementation is in `dexie/`; the Postgres one will pass the same contract tests.
 *
 * One rule shapes every method: **a `GymRepos` is bound to one gym.** `get(id)` of another gym’s row returns `undefined`, lists never include another gym’s rows, and a
 * write of a row that carries another gym’s id throws. This is the browser’s version of Postgres row-level security (`gym_id = current_setting('app.gym_id')`): a
 * forgotten tenant check can no longer leak, because there is nothing to forget. In SQL, `tenantId` here is the `gym_id` column; the repository maps between them.
 *
 * Methods are named queries, not a generic `where`, so each one can be a single indexed SQL statement. Ports are added as files are converted; only what a
 * converted file uses is here.
 */

/** A write named a row that belongs to another gym. This is a bug in the caller, never a normal outcome, so it is not an ApiError. */
export class TenantMismatchError extends Error {
  constructor(what: string) {
    super(`${what} belongs to another gym.`);
    this.name = "TenantMismatchError";
  }
}

/** The fields a caller may change. The id and the gym never change. */
export type Patch<T extends { id: string; tenantId: string | null }> = Partial<Omit<T, "id" | "tenantId">>;

export interface UserRepo {
  get(id: string): Promise<User | undefined>;
  getMany(ids: string[]): Promise<User[]>;
  listByGym(): Promise<User[]>;
  add(user: User): Promise<void>;
}

export interface StaffRepo {
  /** The person’s role at this gym, if they have one. */
  byUser(userId: string): Promise<StaffRole | undefined>;
  listByGym(): Promise<StaffRole[]>;
}

export interface MemberSearch {
  /** Only members whose home branch is one of these. */
  branchIds: string[];
  /** Already trimmed and lowercased. Matches a name, three or more phone digits, a pass code, or an exact member id. */
  query: string;
  limit: number;
}

export interface MemberRepo {
  get(id: string): Promise<Member | undefined>;
  getMany(ids: string[]): Promise<Member[]>;
  /** The member whose pass carries this exact token. The server compares a hash. */
  findByQrToken(token: string): Promise<Member | undefined>;
  /** Not archived, at these branches. */
  listActive(branchIds: string[]): Promise<Member[]>;
  /** The desk’s search: members at the branches that match, those whose name starts with the query first, then by name. */
  search(q: MemberSearch): Promise<Member[]>;
  update(id: string, patch: Patch<Member>): Promise<void>;
}

export interface ConsentRepo {
  listForMembers(memberIds: string[]): Promise<Consent[]>;
}

export interface GymRepo {
  /** This gym’s own record. */
  get(): Promise<Tenant | undefined>;
  save(tenant: Tenant): Promise<void>;
}

export interface PolicyRepo {
  /** This gym’s policies row, or `undefined` for a gym that has none yet (callers fall back to the old defaults). */
  get(): Promise<GymPolicies | undefined>;
}

export interface BranchRepo {
  get(id: string): Promise<Branch | undefined>;
  list(): Promise<Branch[]>;
}

export interface MembershipRepo {
  listForMember(memberId: string): Promise<Membership[]>;
  listForMembers(memberIds: string[]): Promise<Membership[]>;
  update(id: string, patch: Patch<Membership>): Promise<void>;
}

export interface InvoiceRepo {
  listForMember(memberId: string): Promise<Invoice[]>;
}

export interface PaymentRepo {
  listForMember(memberId: string): Promise<Payment[]>;
}

export interface CheckInRepo {
  get(id: string): Promise<CheckIn | undefined>;
  add(row: CheckIn): Promise<void>;
  listForMember(memberId: string): Promise<CheckIn[]>;
  /** One branch, from `fromIso` up to but not including `toIso`, in any order. The caller turns a day into these two instants. */
  listForBranchBetween(branchId: string, fromIso: string, toIso: string): Promise<CheckIn[]>;
  /** Check-ins with the result “override” that this person recorded in the same range. */
  countOverridesBy(userId: string, fromIso: string, toIso: string): Promise<number>;
}

export interface TrainerAssignmentRepo {
  listForMember(memberId: string): Promise<TrainerAssignment[]>;
  listForTrainer(trainerId: string): Promise<TrainerAssignment[]>;
}

export interface PlanVersionRepo {
  /** Published versions only: a draft belongs to the trainer and is never part of a member’s view. */
  listPublishedForMember(memberId: string): Promise<WorkoutPlanVersion[]>;
}

export interface WorkoutLogRepo {
  listForMember(memberId: string): Promise<WorkoutLog[]>;
}

export interface CreditLedgerRepo {
  listForMember(memberId: string): Promise<CreditLedgerEntry[]>;
}

export interface BookingRepo {
  get(id: string): Promise<Booking | undefined>;
  listForMember(memberId: string): Promise<Booking[]>;
}

export interface ReviewRepo {
  listForMember(memberId: string): Promise<TrainerReview[]>;
}

export interface ExerciseRepo {
  /** In the order asked, `undefined` for an id that is not visible. A gym sees its own exercises and Ember’s shared library (no gym), never another gym’s. */
  getMany(ids: string[]): Promise<Array<Exercise | undefined>>;
}

export interface EmailLogRepo {
  add(row: EmailLogEntry): Promise<void>;
  put(row: EmailLogEntry): Promise<void>;
  get(id: string): Promise<EmailLogEntry | undefined>;
  listByGym(): Promise<EmailLogEntry[]>;
  listByCampaign(campaign: string): Promise<EmailLogEntry[]>;
}

export interface MemberSettingsRepo {
  listByGym(): Promise<MemberSettings[]>;
}

export interface NotificationRepo {
  /** Newest first, paged. */
  listForUser(userId: string, opts?: { limit?: number; offset?: number }): Promise<Notification[]>;
  unreadCount(userId: string): Promise<number>;
  markRead(recipientUserId: string, id: string): Promise<void>;
  markAllRead(userId: string): Promise<void>;
  /** Idempotent on `sourceKey` per gym: returns the existing row if already present. */
  add(notification: Notification): Promise<Notification>;
}

export interface AuditRepo {
  get(id: string): Promise<AuditEvent | undefined>;
  /** Inside a transaction, the event commits or rolls back with the action it describes. */
  append(event: AuditEvent): Promise<void>;
}

/** Everything one gym owns. */
export interface GymRepos {
  readonly tenantId: string;
  gym: GymRepo;
  policies: PolicyRepo;
  users: UserRepo;
  staff: StaffRepo;
  members: MemberRepo;
  consents: ConsentRepo;
  branches: BranchRepo;
  memberships: MembershipRepo;
  invoices: InvoiceRepo;
  payments: PaymentRepo;
  trainerAssignments: TrainerAssignmentRepo;
  planVersions: PlanVersionRepo;
  workoutLogs: WorkoutLogRepo;
  creditLedger: CreditLedgerRepo;
  bookings: BookingRepo;
  reviews: ReviewRepo;
  exercises: ExerciseRepo;
  checkIns: CheckInRepo;
  emailLog: EmailLogRepo;
  memberSettings: MemberSettingsRepo;
  notifications: NotificationRepo;
  audit: AuditRepo;
}

/**
 * The few reads that cannot be bound to a gym because the caller does not know the gym yet. Each is named and listed here, so a review can see every place
 * the wall has a door. Platform administration will add its own (tenants, plans) when it is converted.
 */
export interface GlobalRepos {
  users: {
    /** A login, before its gym is known. Platform administrators have no gym. */
    get(id: string): Promise<User | undefined>;
  };
  members: {
    /** The invitation link is the proof of who is asking, so there is no session and no gym yet. The server looks up a hash of the token. */
    findByInviteToken(token: string): Promise<Member | undefined>;
  };
}

export interface Repos {
  /** Reads and single writes in one gym. */
  forGym(tenantId: string): GymRepos;
  /** Several reads and writes that commit together or not at all, in one gym. Do not wait on anything but these repositories inside `fn`. */
  transaction<T>(tenantId: string, fn: (tx: GymRepos) => Promise<T>): Promise<T>;
  global: GlobalRepos;
}
