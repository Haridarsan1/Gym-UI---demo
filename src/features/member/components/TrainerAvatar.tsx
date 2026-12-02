import { useState } from "react";
import { cn } from "@/lib/format";

/** Known coach portraits stored locally in public/images/member/. */
const COACH_PORTRAITS: Record<string, string> = {
  meera: "/images/member/coach-portrait.jpg",
};

/**
 * Trainer portrait with intentional top-aligned crop and automatic monogram fallback.
 */
export function TrainerAvatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const firstName = name.split(" ")[0] ?? name;
  const key = firstName.toLowerCase();
  const src = COACH_PORTRAITS[key];
  const [failed, setFailed] = useState(false);

  const sizeClass =
    size === "lg"
      ? "h-16 w-16 text-xl"
      : size === "md"
        ? "h-11 w-11 text-sm"
        : "h-9 w-9 text-xs";

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={`Coach ${firstName}`}
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn(
          "shrink-0 rounded-full border-2 border-w-border-strong object-cover object-top shadow-sm",
          sizeClass,
          className,
        )}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full border border-w-border-strong bg-w-surface-alt font-display font-extrabold text-w-ink",
        sizeClass,
        className,
      )}
    >
      {firstName.charAt(0).toUpperCase()}
    </span>
  );
}
