import { useEffect, useSyncExternalStore } from "react";
import { DEMO_MODE } from "@/app/mode";

/**
 * Presenter mode shows the demo-only controls (making payments fail, sending a gateway event again, scanning the pass at
 * the door, the role switcher). It is off by default, so a screen shared with a customer shows no engineering. It is
 * remembered in this browser. Switch it on from the demo guide, or press Shift and P three times.
 * This file is small and imports nothing heavy: the demo guide page is part of the marketing bundle.
 */
const KEY = "ember.presenter";
const CHANGED = "ember:presenter";
const SEQUENCE = 3;
const WITHIN_MS = 1500;

export function isPresenter(): boolean {
  if (!DEMO_MODE) return false;
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setPresenter(on: boolean): void {
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    /* Storage is blocked: the mode simply stays off. */
  }
  window.dispatchEvent(new Event(CHANGED));
}

const subscribe = (notify: () => void) => {
  window.addEventListener(CHANGED, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(CHANGED, notify);
    window.removeEventListener("storage", notify);
  };
};

/** True when the demo-only controls should show. */
export function usePresenter(): boolean {
  return useSyncExternalStore(subscribe, isPresenter, () => false);
}

/**
 * Pure rule for the key sequence: true when this press completes SEQUENCE presses of Shift+P, each within WITHIN_MS of the
 * one before. `times` are the earlier presses, oldest first; the result says whether to switch, and what to remember.
 */
export function nextPresses(times: number[], now: number): { fire: boolean; times: number[] } {
  const last = times[times.length - 1];
  const chain = last !== undefined && now - last <= WITHIN_MS ? [...times, now] : [now];
  return chain.length >= SEQUENCE ? { fire: true, times: [] } : { fire: false, times: chain };
}

/** Shift+P three times switches presenter mode, unless someone is typing. `onChange` can tell the person. */
export function usePresenterShortcut(onChange?: (on: boolean) => void): void {
  useEffect(() => {
    if (!DEMO_MODE) return;
    let times: number[] = [];
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "P" || !e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const el = e.target as HTMLElement | null;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
      const next = nextPresses(times, Date.now());
      times = next.times;
      if (!next.fire) return;
      const on = !isPresenter();
      setPresenter(on);
      onChange?.(on);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onChange]);
}
