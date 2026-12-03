"use client";

import { AnimatePresence, MotionConfig } from "framer-motion";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { HintHost } from "@/components/hint/HintHost";
import { useApp } from "@/store/useApp";
import { Nav } from "./Nav";
import { Welcome } from "./Welcome";

const SESSION_KEY = "medibayes:welcome";

export function AppShell({ children }: { children: ReactNode }) {
  const [welcome, setWelcome] = useState(true);
  const setWelcomeDone = useApp((s) => s.setWelcomeDone);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      seen = false;
    }
    if (seen) {
      setWelcome(false);
      setWelcomeDone();
    }
  }, [setWelcomeDone]);

  const enter = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* storage unavailable: the welcome simply shows again next load */
    }
    setWelcomeDone();
    setWelcome(false);
  }, [setWelcomeDone]);

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main"
        className="fixed left-4 top-4 z-[120] -translate-y-24 rounded-control bg-accent px-4 py-3 font-semibold text-white outline-none transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <Nav />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1240px] px-2 pb-16 pt-4 outline-none sm:px-3 md:px-6 md:pb-24 md:pt-6"
      >
        {children}
      </main>
      <HintHost />
      <AnimatePresence
        onExitComplete={() => {
          document.documentElement.dataset.welcome = "seen";
          document.getElementById("main")?.focus({ preventScroll: true });
        }}
      >
        {welcome && <Welcome key="welcome" onEnter={enter} />}
      </AnimatePresence>
    </MotionConfig>
  );
}
