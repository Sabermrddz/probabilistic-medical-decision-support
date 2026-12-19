"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Method } from "./ids";
import { infer, type Evidence, type InferenceResult } from "./inference";
import { MODEL, type Model } from "./model";

/** Observe an element's width (used to keep SVG label text at a true 13px+). */
export function useContainerWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export function useInference(evidence: Evidence, method: Method, model: Model = MODEL): InferenceResult {
  return useMemo(() => infer(model, evidence, method), [model, evidence, method]);
}

const noopSubscribe = () => () => {};

/** True once the component has mounted on the client. */
export function useMounted(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

const WELCOME_KEY = "medibayes:welcome";

function readWelcomeSeen(): boolean {
  try {
    return sessionStorage.getItem(WELCOME_KEY) === "1";
  } catch {
    return false;
  }
}

/** True once the welcome overlay has been dismissed in this session. */
export function useWelcomeSeen(): boolean {
  return useSyncExternalStore(noopSubscribe, readWelcomeSeen, () => false);
}

export function markWelcomeSeen() {
  try {
    sessionStorage.setItem(WELCOME_KEY, "1");
  } catch {
    /* storage unavailable: the welcome simply shows again next load */
  }
}
