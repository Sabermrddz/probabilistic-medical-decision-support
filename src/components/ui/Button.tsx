"use client";

import Link from "next/link";
import { motion, useMotionValue, useReducedMotion, useSpring, type HTMLMotionProps } from "framer-motion";
import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { motion as tokens } from "@/lib/tokens";
import { CheckIcon, SpinnerIcon } from "@/components/icons";

export const buttonStyles = cva(
  "group relative inline-flex select-none items-center justify-center gap-2 overflow-hidden whitespace-nowrap font-semibold outline-none transition-colors duration-150 disabled:cursor-not-allowed focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent/60",
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-white shadow-[0_6px_16px_-6px_rgba(37,99,235,.65)] hover:bg-accent-hover active:bg-accent-pressed disabled:bg-[#BFD3F7] disabled:text-[#334155] disabled:shadow-none",
        secondary:
          "border border-line-strong bg-white text-accent-ink hover:bg-accent-soft active:bg-[#D6E6FF] disabled:border-line disabled:bg-white disabled:text-muted",
        ghost: "bg-transparent text-accent-ink hover:bg-accent-soft active:bg-[#D6E6FF] disabled:text-muted",
      },
      size: {
        sm: "h-10 rounded-control px-4 text-sm",
        md: "h-12 rounded-control px-6 text-base",
        lg: "h-14 rounded-[14px] px-8 text-lg",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type StyleProps = VariantProps<typeof buttonStyles>;

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

function useMagnet(enabled: boolean) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, tokens.magnet);
  const sy = useSpring(y, tokens.magnet);
  const active = enabled && !reduce;
  const onMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (!active || e.pointerType !== "mouse") return;
      const r = e.currentTarget.getBoundingClientRect();
      x.set((e.clientX - (r.left + r.width / 2)) * 0.22);
      y.set((e.clientY - (r.top + r.height / 2)) * 0.3);
    },
    [active, x, y],
  );
  const onLeave = useCallback(() => {
    x.set(0);
    y.set(0);
  }, [x, y]);
  return { style: { x: sx, y: sy }, onMove, onLeave };
}

function useRipples() {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const next = useRef(0);
  const add = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2;
    const id = next.current++;
    setRipples((rs) => [...rs, { id, x: e.clientX - r.left - size / 2, y: e.clientY - r.top - size / 2, size }]);
    window.setTimeout(() => setRipples((rs) => rs.filter((x) => x.id !== id)), 650);
  }, []);
  const layer = (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {ripples.map((r) => (
        <span
          key={r.id}
          className="absolute rounded-full bg-white/60"
          style={{ left: r.x, top: r.y, width: r.size, height: r.size, animation: "ripple .65s ease-out forwards" }}
        />
      ))}
    </span>
  );
  return { add, layer };
}

interface ButtonProps extends StyleProps, Omit<HTMLMotionProps<"button">, "children" | "ref"> {
  children: ReactNode;
  icon?: ReactNode;
  iconPosition?: "left" | "right";
  loading?: boolean;
  success?: boolean;
  magnetic?: boolean;
}

function Inner({ children, icon, iconPosition = "right", loading, success }: Pick<ButtonProps, "children" | "icon" | "iconPosition" | "loading" | "success">) {
  const glyph = loading ? <SpinnerIcon size={20} /> : success ? <CheckIcon size={20} /> : icon;
  const shift = iconPosition === "right" ? "group-hover:translate-x-0.5" : "group-hover:-translate-x-0.5";
  return (
    <>
      {iconPosition === "left" && glyph && <span className={cn("transition-transform duration-150", shift)}>{glyph}</span>}
      <span>{children}</span>
      {iconPosition === "right" && glyph && <span className={cn("transition-transform duration-150", shift)}>{glyph}</span>}
    </>
  );
}

export function Button({ variant, size, className, children, icon, iconPosition, loading, success, magnetic = true, disabled, onPointerDown, type = "button", ...rest }: ButtonProps) {
  const magnet = useMagnet(magnetic && !disabled);
  const ripples = useRipples();
  return (
    <motion.button
      type={type}
      className={cn(buttonStyles({ variant, size }), className)}
      style={magnet.style}
      onPointerMove={magnet.onMove}
      onPointerLeave={magnet.onLeave}
      onPointerDown={(e) => {
        if (!disabled) ripples.add(e);
        onPointerDown?.(e);
      }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={tokens.snappy}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {ripples.layer}
      <Inner icon={icon} iconPosition={iconPosition} loading={loading} success={success}>
        {children}
      </Inner>
    </motion.button>
  );
}

interface LinkButtonProps extends StyleProps {
  href: string;
  children: ReactNode;
  icon?: ReactNode;
  iconPosition?: "left" | "right";
  className?: string;
  onClick?: () => void;
  magnetic?: boolean;
}

export function LinkButton({ href, variant, size, className, children, icon, iconPosition, onClick, magnetic = true }: LinkButtonProps) {
  const magnet = useMagnet(magnetic);
  const ripples = useRipples();
  return (
    <motion.span style={magnet.style} onPointerMove={magnet.onMove} onPointerLeave={magnet.onLeave} whileTap={{ scale: 0.96 }} transition={tokens.snappy} className="inline-flex">
      <Link href={href} onClick={onClick} onPointerDown={ripples.add} className={cn(buttonStyles({ variant, size }), className)}>
        {ripples.layer}
        <Inner icon={icon} iconPosition={iconPosition}>
          {children}
        </Inner>
      </Link>
    </motion.span>
  );
}
