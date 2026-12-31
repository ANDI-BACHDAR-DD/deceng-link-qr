"use client";

import { useEffect } from "react";
import { useAccount } from "@/stores/account";
import { useUi, type InstallPromptEvent } from "@/stores/ui";

/** Things that run once for the whole app: the service worker, installing, the session. */
export function Runtime() {
  useEffect(() => {
    const { setInstallPrompt } = useUi.getState();
    const offer = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const installed = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", installed);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    void useAccount.getState().boot();
    return () => {
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);
  return null;
}
