import { isApiError, useSaveSettings } from "@/api";
import type { ProfileData } from "@/api";
import { setHapticsEnabled } from "@/design/haptics";
import { Switch } from "@/design/Switch";
import { useToast } from "@/design/Toast";
import { ThemeSegmentedControl } from "@/design/ThemeToggle";

const MESSAGES = [
  { key: "bookingReminders" as const, label: "Booking confirmations and reminders", description: "A confirmation when you book, move or cancel a session, and a reminder before it." },
  { key: "workoutUpdates" as const, label: "Workout updates", description: "When your trainer publishes or changes your plan, or shares a review with you." },
  { key: "renewalReminders" as const, label: "Renewal and payment reminders", description: "Before your membership ends, and when a payment is due." },
  { key: "inactivityPrompts" as const, label: "A nudge after a quiet spell", description: "A short note if you haven’t trained for a while." },
];

export interface NotificationOption {
  key: string;
  label: string;
  description: string;
  checked: boolean;
}

/** Reusable notification switches card shared by Member Me and Trainer Me. */
export function NotificationPrefsCard({
  email,
  options,
  disabled,
  footer,
  onToggle,
}: {
  email?: string;
  options: NotificationOption[];
  disabled?: boolean;
  footer?: string;
  onToggle: (key: string, next: boolean, label: string) => void;
}) {
  return (
    <section aria-labelledby="messages-title" className="w-card space-y-5 p-5 sm:p-6">
      <div>
        <h2 id="messages-title" className="text-lg font-bold text-w-ink">Emails we send you</h2>
        <p className="mt-0.5 text-[0.95rem] text-w-muted">
          {email ? `We only contact you by email, at ${email}.` : "We only contact you by email, and there is no email address on your account. Ask the front desk to add one."}
        </p>
      </div>
      <ul className="space-y-5">
        {options.map((m) => (
          <li key={m.key}>
            <Switch
              id={`msg-${m.key}`}
              checked={m.checked}
              disabled={disabled}
              onChange={(next) => onToggle(m.key, next, m.label)}
              label={m.label}
              description={m.description}
            />
          </li>
        ))}
      </ul>
      {footer && <p className="rounded-xl bg-w-surface-alt px-3.5 py-2.5 text-sm text-w-muted">{footer}</p>}
    </section>
  );
}

/** Reusable theme selector card shared by Member Me and Trainer Me. */
export function AppearanceCard() {
  return (
    <section aria-labelledby="theme-title" className="w-card space-y-3 p-5 sm:p-6">
      <h2 id="theme-title" className="text-lg font-bold text-w-ink">Appearance</h2>
      <ThemeSegmentedControl large />
    </section>
  );
}

/** Reusable haptics switch card shared by Member Me and Trainer Me. */
export function HapticsCard({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <section aria-labelledby="device-title" className="w-card space-y-3 p-5 sm:p-6">
      <h2 id="device-title" className="text-lg font-bold text-w-ink">On this phone</h2>
      <Switch
        id="haptics"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        label="Vibration"
        description="A short buzz when you log a set, set a record or check in. It works on Android phones."
      />
    </section>
  );
}

/** Which emails the member gets (O04), and whether their phone buzzes. Each choice saves at once. */
export function PreferencesCard({ p }: { p: ProfileData }) {
  const save = useSaveSettings();
  const toast = useToast();
  const apply = async (input: Parameters<typeof save.mutateAsync>[0], done: string) => {
    try {
      await save.mutateAsync(input);
      toast({ title: done, tone: "success" });
    } catch (e) {
      toast({ title: "We couldn’t save that", description: isApiError(e) ? e.message : "Check your connection and try again.", tone: "error" });
    }
  };
  return (
    <>
      <NotificationPrefsCard
        email={p.email}
        disabled={save.isPending}
        options={MESSAGES.map((m) => ({ ...m, checked: p.messages[m.key] }))}
        footer="Receipts and payment confirmations always reach you. Offers are under Consent."
        onToggle={(key, next, label) => void apply({ messages: { [key]: next } }, `${label}: ${next ? "on" : "off"}`)}
      />
      <AppearanceCard />
      <HapticsCard
        checked={p.hapticsOn}
        disabled={save.isPending}
        onChange={(next) => {
          setHapticsEnabled(next);
          void apply({ hapticsOn: next }, `Vibration: ${next ? "on" : "off"}`);
        }}
      />
    </>
  );
}
