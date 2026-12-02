import type { ReactNode } from "react";
import { useTheme, type ThemeMode } from "@/design/ThemeContext";

export type ThemePreference = ThemeMode;

/**
 * Delegates workout theme state to the global ThemeProvider so entering or leaving
 * workout routes never overrides or resets the user's selected Light/Dark/System theme.
 */
export function WorkoutThemeProvider({ children }: { children: ReactNode }) {
  const { resolved } = useTheme();
  return <div className={resolved === "dark" ? "workout-dark text-w-ink" : ""}>{children}</div>;
}

export function useWorkoutTheme() {
  const { resolved, mode, setMode } = useTheme();
  return {
    theme: resolved,
    preference: mode,
    setPreference: setMode,
  };
}
