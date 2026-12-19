"use client";

import { FloatingFocusManager, FloatingPortal, autoUpdate, flip, offset, shift, useDismiss, useFloating, useInteractions, useRole } from "@floating-ui/react";
import { AnimatePresence, motion } from "framer-motion";
import type { ReactNode } from "react";
import { motion as tokens } from "@/lib/tokens";
import { CloseIcon } from "@/components/icons";

interface Props {
  anchor: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
}

/** Portal-rendered, collision-aware popover anchored to any element (network CPT cards). */
export function NodePopover({ anchor, open, onClose, title, children }: Props) {
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: (o) => !o && onClose(),
    elements: { reference: anchor },
    placement: "bottom",
    middleware: [offset(12), flip({ padding: 12 }), shift({ padding: 12 })],
    whileElementsMounted: autoUpdate,
  });
  const dismiss = useDismiss(context, { escapeKey: true, outsidePress: true });
  const role = useRole(context, { role: "dialog" });
  const { getFloatingProps } = useInteractions([dismiss, role]);

  return (
    <AnimatePresence>
      {open && anchor && (
        <FloatingPortal>
          <FloatingFocusManager context={context} modal={false} initialFocus={-1} returnFocus>
            <div
              ref={(node) => {
                refs.setFloating(node);
              }}
              style={{ ...floatingStyles, zIndex: 70 }}
              {...getFloatingProps()}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.12 } }}
                transition={tokens.pop}
                className="w-[min(360px,calc(100vw-24px))] rounded-card border border-line bg-white p-4 shadow-pop"
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-body outline-none hover:bg-accent-soft focus-visible:outline-[3px] focus-visible:outline-accent/60"
                  >
                    <CloseIcon size={20} />
                  </button>
                </div>
                {children}
              </motion.div>
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </AnimatePresence>
  );
}
