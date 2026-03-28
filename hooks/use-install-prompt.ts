"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type DeferredInstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

declare global {
  interface WindowEventMap {
    beforeinstallprompt: Event;
  }

  interface Navigator {
    standalone?: boolean;
  }
}

export function useInstallPrompt() {
  const deferredPromptRef = useRef<DeferredInstallPrompt | null>(null);
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    setIsInstalled(standalone);

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js");
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      deferredPromptRef.current = event as DeferredInstallPrompt;
      setCanInstall(true);
    };

    const handleInstalled = () => {
      deferredPromptRef.current = null;
      setCanInstall(false);
      setIsInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const installLabel = useMemo(() => {
    if (isInstalled) {
      return "Installed";
    }
    return canInstall ? "Install app" : "Add to Home Screen";
  }, [canInstall, isInstalled]);

  async function promptInstall() {
    if (isInstalled) {
      return { error: null, installed: true };
    }

    const deferredPrompt = deferredPromptRef.current;
    if (!deferredPrompt) {
      return { error: "Use your browser menu and choose Add to Home Screen.", installed: false };
    }

    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      deferredPromptRef.current = null;
      setCanInstall(false);
      return { error: null, installed: true };
    }

    return { error: "Install was dismissed.", installed: false };
  }

  return {
    canInstall,
    isInstalled,
    installLabel,
    promptInstall,
  };
}
