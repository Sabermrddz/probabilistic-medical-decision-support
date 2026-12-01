"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

/** True once the component has mounted on the client. */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
