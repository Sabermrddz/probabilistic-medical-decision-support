"use client";

import { FloatingArrow, FloatingPortal, arrow, autoUpdate, flip, offset, shift, useFloating } from "@floating-ui/react";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { isDiseaseId, isSymptomId, type DiseaseId, type SymptomId } from "@/lib/ids";
import { motion as tokens } from "@/lib/tokens";
import { DiseaseCard, PriorCard, SymptomCard } from "./HintCard";

type Term = { kind: "symptom"; id: SymptomId } | { kind: "disease"; id: DiseaseId } | { kind: "prior" };
type Active = { el: HTMLElement; term: Term };

const HINT_ID = "medibayes-hint";
const OPEN_DELAY = tokens.hintDelayMs;
const CLOSE_DELAY = 110;

function readTerm(el: HTMLElement): Active["term"] | null {
  const kind = el.dataset.term;
  const id = el.dataset.termId ?? "";
  if (kind === "prior") return { kind };
  if (kind === "symptom" && isSymptomId(id)) return { kind, id };
  if (kind === "disease" && isDiseaseId(id)) return { kind, id };
  return null;
}

function setHintOpen(el: HTMLElement, open: boolean) {
  if (open) {
    el.setAttribute("aria-describedby", HINT_ID);
    el.dataset.open = "true";
  } else {
    el.removeAttribute("aria-describedby");
    delete el.dataset.open;
  }
}

const ORIGIN: Record<string, string> = {
  top: "bottom center",
  bottom: "top center",
  left: "center right",
  right: "center left",
};

/**
 * One portal-rendered hint card for the whole app. Terms (<TermHint>) are plain spans with data attributes;
 * this host delegates hover (150ms open delay), keyboard focus, tap, Escape and outside-tap.
 */
export function HintHost() {
  const [shown, setShown] = useState<Active | null>(null);
  const [open, setOpen] = useState(false);
  const [arrowEl, setArrowEl] = useState<SVGSVGElement | null>(null);
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const openRef = useRef(false);
  const shownRef = useRef<Active | null>(null);

  const { refs, floatingStyles, context, placement } = useFloating({
    open,
    elements: { reference: shown?.el ?? null },
    placement: "top",
    middleware: [offset(12), flip({ padding: 12 }), shift({ padding: 12 }), arrow({ element: arrowEl })],
    whileElementsMounted: autoUpdate,
  });

  const clearTimers = useCallback(() => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  }, []);

  const doOpen = useCallback((el: HTMLElement) => {
    const term = readTerm(el);
    if (!term) return;
    const next = { el, term };
    shownRef.current = next;
    openRef.current = true;
    setShown(next);
    setOpen(true);
  }, []);

  const doClose = useCallback(() => {
    openRef.current = false;
    setOpen(false);
  }, []);

  useEffect(() => {
    const find = (t: EventTarget | null): HTMLElement | null => (t instanceof Element ? t.closest<HTMLElement>("[data-term]") : null);
    const inCard = (t: EventTarget | null) => t instanceof Element && t.closest("[data-hint-card]") !== null;

    const scheduleOpen = (el: HTMLElement, delay: number) => {
      window.clearTimeout(closeTimer.current);
      if (openRef.current && shownRef.current?.el === el) return;
      window.clearTimeout(openTimer.current);
      openTimer.current = window.setTimeout(() => doOpen(el), openRef.current ? 0 : delay);
    };
    const scheduleClose = () => {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
      closeTimer.current = window.setTimeout(doClose, CLOSE_DELAY);
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const el = find(e.target);
      if (el) scheduleOpen(el, OPEN_DELAY);
      else if (inCard(e.target)) window.clearTimeout(closeTimer.current);
    };
    const onOut = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (find(e.target) || inCard(e.target)) scheduleClose();
    };
    const onFocusIn = (e: FocusEvent) => {
      const el = find(e.target);
      if (el) scheduleOpen(el, 0);
    };
    const onFocusOut = (e: FocusEvent) => {
      if (find(e.target)) scheduleClose();
    };
    const onDown = (e: PointerEvent) => {
      const el = find(e.target);
      if (e.pointerType === "touch" && el) {
        if (openRef.current && shownRef.current?.el === el) doClose();
        else {
          clearTimers();
          doOpen(el);
        }
        return;
      }
      if (!el && !inCard(e.target)) {
        clearTimers();
        doClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openRef.current) {
        clearTimers();
        doClose();
      }
    };

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      clearTimers();
    };
  }, [clearTimers, doClose, doOpen]);

  // aria-describedby + open marker on the active term; close if the term leaves the DOM.
  useEffect(() => {
    if (!open) return;
    const el = shownRef.current?.el;
    if (!el) return;
    setHintOpen(el, true);
    const watch = window.setInterval(() => {
      if (!el.isConnected) doClose();
    }, 400);
    return () => {
      setHintOpen(el, false);
      window.clearInterval(watch);
    };
  }, [open, shown, doClose]);

  const side = placement.split("-")[0];

  return (
    <FloatingPortal>
      {shown && (
        <div
          ref={(node) => {
            refs.setFloating(node);
          }}
          data-hint-card
          style={{ ...floatingStyles, zIndex: 90, pointerEvents: open ? "auto" : "none" }}
        >
          <AnimatePresence>
            {open && (
              <motion.div
                id={HINT_ID}
                role="tooltip"
                initial={{ opacity: 0, scale: 0.9, y: side === "top" ? 6 : -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.1 } }}
                transition={tokens.pop}
                style={{ transformOrigin: ORIGIN[side] ?? "center" }}
                className="relative w-[320px] max-w-[calc(100vw-24px)] rounded-card border border-line bg-white p-4 text-base text-ink shadow-pop"
              >
                {shown.term.kind === "symptom" ? (
                  <SymptomCard id={shown.term.id} />
                ) : shown.term.kind === "disease" ? (
                  <DiseaseCard id={shown.term.id} />
                ) : (
                  <PriorCard />
                )}
                <FloatingArrow ref={setArrowEl} context={context} width={18} height={9} fill="#ffffff" stroke="#D6E6FF" strokeWidth={1} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </FloatingPortal>
  );
}
