"use client";

import { useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { DiseaseHint } from "@/components/hint/TermHint";
import { SystemIcon } from "@/components/icons";
import { DISEASE_COLORS, SYSTEM_COLORS } from "@/lib/colors";
import { CONDITION_IDS } from "@/lib/ids";
import { cn } from "@/lib/utils";
import { useApp } from "@/store/useApp";
import { BodyFallback } from "./BodyFallback";
import type { PointerState } from "./BodyScene";
import { REGIONS, screenTopPct, type Region } from "./bodyLayout";

const BodyScene = dynamic(() => import("./BodyScene"), { ssr: false, loading: () => <BodyFallback loading /> });

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn("3D scene unavailable; showing the lightweight body instead.", error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

function useRegionOpener() {
  const router = useRouter();
  const setRegion = useApp((s) => s.setRegion);
  const setStep = useApp((s) => s.setStep);
  return (r: Region) => {
    setRegion(r.system);
    setStep(1);
    router.push("/diagnosis");
  };
}

function Pins() {
  const open = useRegionOpener();
  return (
    <div className="pointer-events-none absolute inset-0 z-10 hidden md:block">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {REGIONS.map((r) => (
          <path
            key={r.system}
            d={`M${r.side === "left" ? 30 : 70} ${screenTopPct(r.pinF) + 3} L50 ${screenTopPct(r.organF)}`}
            stroke={SYSTEM_COLORS[r.system]}
            strokeWidth={1.5}
            strokeDasharray="4 4"
            fill="none"
            opacity={0.75}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {REGIONS.map((r) => (
        <span key={`dot-${r.system}`} aria-hidden="true" className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white" style={{ left: "50%", top: `${screenTopPct(r.organF)}%`, backgroundColor: SYSTEM_COLORS[r.system] }} />
      ))}
      {REGIONS.map((r) => (
        <div key={r.system} className={cn("pointer-events-auto absolute w-[176px]", r.side === "left" ? "left-3" : "right-3")} style={{ top: `${screenTopPct(r.pinF)}%` }}>
          <div className="rounded-card border border-line bg-white/95 p-2.5 shadow-card backdrop-blur">
            <button
              type="button"
              onClick={() => open(r)}
              aria-label={`Show ${r.label} symptoms in the diagnosis`}
              className="flex w-full items-center gap-2 rounded-chip text-left text-sm font-bold text-ink outline-none transition-colors hover:text-accent-ink focus-visible:outline-[3px] focus-visible:outline-accent/60"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-white" style={{ backgroundColor: SYSTEM_COLORS[r.system] }}>
                <SystemIcon system={r.system} size={16} />
              </span>
              {r.label}
            </button>
            <ul className="mt-1.5 space-y-0.5 pl-1">
              {r.diseases.map((d) => (
                <li key={d} className="flex items-center gap-1.5 text-[13px] leading-5 text-ink">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: DISEASE_COLORS[d].base }} aria-hidden="true" />
                  <DiseaseHint id={d} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
}

function RegionChips() {
  const open = useRegionOpener();
  return (
    <ul className="flex flex-wrap gap-2 md:hidden" aria-label="Body regions">
      {REGIONS.map((r) => (
        <li key={r.system}>
          <button
            type="button"
            onClick={() => open(r)}
            className="flex items-center gap-2 rounded-full border border-line-strong bg-white px-3.5 py-2 text-sm font-semibold text-ink outline-none transition-colors hover:bg-accent-soft focus-visible:outline-[3px] focus-visible:outline-accent/60"
          >
            <span className="grid h-6 w-6 place-items-center rounded-full text-white" style={{ backgroundColor: SYSTEM_COLORS[r.system] }}>
              <SystemIcon system={r.system} size={14} />
            </span>
            {r.label}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Hero body: lazy 3D on capable desktops, lightweight SVG on mobile / no WebGL. Hotspots filter the symptom picker. */
export function HeroStage() {
  const welcomeDone = useApp((s) => s.welcomeDone);
  const reduce = useReducedMotion() ?? false;
  const [mode, setMode] = useState<"pending" | "3d" | "lite">("pending");
  const [visible, setVisible] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const pointer = useRef<PointerState>({ x: 0, y: 0 });

  useEffect(() => {
    if (!welcomeDone) return;
    const small = window.matchMedia("(max-width: 767px)").matches;
    const weak = (navigator.hardwareConcurrency ?? 8) <= 2;
    const id = window.setTimeout(() => setMode(small || weak || !hasWebGL() ? "lite" : "3d"), 250);
    return () => window.clearTimeout(id);
  }, [welcomeDone]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (mode !== "3d" || reduce) return;
    const move = (e: PointerEvent) => {
      pointer.current = {
        x: Math.max(-1, Math.min(1, (e.clientX / window.innerWidth - 0.5) * 2)),
        y: Math.max(-1, Math.min(1, (e.clientY / window.innerHeight - 0.5) * 2)),
      };
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [mode, reduce]);

  const lite = <BodyFallback />;
  return (
    <div className="space-y-3">
      <div ref={stage} className="relative h-[min(640px,78vh)] min-h-[480px] overflow-hidden rounded-card">
        {mode === "3d" ? (
          <SceneBoundary fallback={lite}>
            <BodyScene pointer={pointer} reduce={reduce} active={visible} />
          </SceneBoundary>
        ) : mode === "lite" ? (
          lite
        ) : (
          <BodyFallback loading />
        )}
        <Pins />
      </div>
      <RegionChips />
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Glow colors by condition">
        {CONDITION_IDS.map((d) => (
          <li key={d} className="flex items-center gap-1.5 text-sm text-ink">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: DISEASE_COLORS[d].base }} aria-hidden="true" />
            <DiseaseHint id={d} />
          </li>
        ))}
      </ul>
    </div>
  );
}
