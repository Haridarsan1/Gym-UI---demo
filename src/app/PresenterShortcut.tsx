import { useCallback } from "react";
import { usePresenterShortcut } from "@/app/presenter";
import { useToast } from "@/design/Toast";

/** Listens for Shift+P three times anywhere in the app and says what it did. */
export function PresenterShortcut() {
  const toast = useToast();
  const told = useCallback((on: boolean) => toast({ title: on ? "Presenter mode is on" : "Presenter mode is off", description: on ? "Demo controls are showing." : "Demo controls are hidden.", tone: "success" }), [toast]);
  usePresenterShortcut(told);
  return null;
}
