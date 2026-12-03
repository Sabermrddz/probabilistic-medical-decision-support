"use client";

import { useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Component, useRef, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { SystemIcon } from "@/components/icons";
import { SYSTEM_COLORS } from "@/lib/colors";
import type { DiseaseId } from "@/lib/ids";
import { useApp } from "@/store/useApp";
import { REGIONS, type Region } from "./bodyLayout";
import { BodyFallback } from "./BodyFallback";
import type { PointerState } from "./BodyScene";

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

let webglCache: boolean | null = null;
const subscribe = () => () => {};
function webglSnapshot(): boolean {
  if (webglCache === null) {
    try {
      const c = document.createElement("canvas");
      webglCache = Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
    } catch {
      webglCache = false;
    }
  }
  return webglCache;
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

/** Immersive holographic scan. Words stay in the panel beside it; the body itself is a quiet, clickable visual. */
export function HeroStage() {
  const reduce = useReducedMotion();
  const canRenderScene = useSyncExternalStore(subscribe, webglSnapshot, () => false) && !reduce;
  const pointer = useRef<PointerState>({ x: 0, y: 0 });
  const openRegion = useRegionOpener();

  const openDisease = (disease: DiseaseId) => {
    const region = REGIONS.find((r) => r.diseases.includes(disease));
    if (region) openRegion(region);
  };

  const track = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  };
  const reset = () => {
    pointer.current.x = 0;
    pointer.current.y = 0;
  };

  return (
    <div className="relative h-full min-h-[360px] overflow-hidden bg-[radial-gradient(circle_at_50%_38%,#EAF4FF_0%,#F7FBFF_56%,#EAF2FF_100%)] sm:min-h-[440px] lg:min-h-[620px]">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            "linear-gradient(rgba(187,215,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(187,215,255,.6) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
          maskImage: "radial-gradient(circle at 50% 48%, black 30%, transparent 76%)",
          WebkitMaskImage: "radial-gradient(circle at 50% 48%, black 30%, transparent 76%)",
        }}
      />
      <div aria-hidden="true" className="absolute -left-16 top-10 h-44 w-44 rounded-full bg-accent/10 blur-3xl" />
      <div aria-hidden="true" className="absolute -right-12 bottom-0 h-56 w-56 rounded-full bg-cyan-300/20 blur-3xl" />

      <div className="absolute inset-0" onPointerMove={track} onPointerLeave={reset}>
        {canRenderScene ? (
          <SceneBoundary fallback={<BodyFallback />}>
            <BodyScene pointer={pointer} reduce={!!reduce} onPick={openDisease} />
          </SceneBoundary>
        ) : (
          <BodyFallback />
        )}
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,transparent_56%,rgba(37,99,235,0.10)_100%)]" />

      <div aria-hidden="true" className="pointer-events-none absolute inset-3">
        <span className="absolute left-0 top-0 h-5 w-5 border-l-2 border-t-2 border-line-strong/80" />
        <span className="absolute right-0 top-0 h-5 w-5 border-r-2 border-t-2 border-line-strong/80" />
        <span className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-line-strong/80" />
        <span className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-line-strong/80" />
      </div>

      <div className="pointer-events-none absolute inset-x-4 top-4 flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-white/85 px-3 py-1.5 text-[11px] font-bold text-body shadow-sm backdrop-blur">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Live scan
        </span>
        <span className="num rounded-full border border-line-strong bg-white/85 px-3 py-1.5 text-[11px] font-bold text-accent-ink shadow-sm backdrop-blur">
          21 inputs → 11 conditions
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-4 flex justify-center px-3">
        <ul className="flex items-center gap-1.5 rounded-full border border-line-strong bg-white/85 p-1.5 shadow-card backdrop-blur" aria-label="Body regions">
          {REGIONS.map((region) => (
            <li key={region.system} className="group relative">
              <button
                type="button"
                onClick={() => openRegion(region)}
                aria-label={`Start diagnosis for ${region.label}`}
                className="grid h-9 w-9 place-items-center rounded-full text-white outline-none transition-transform hover:-translate-y-0.5 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent/60"
                style={{ backgroundColor: SYSTEM_COLORS[region.system] }}
              >
                <SystemIcon system={region.system} size={16} />
              </button>
              <span
                role="tooltip"
                className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 shadow-pop transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
              >
                {region.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
