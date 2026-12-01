"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/icons";
import { motion as tokens } from "@/lib/tokens";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/diagnosis", label: "Diagnosis" },
  { href: "/model", label: "Model" },
  { href: "/sensitivity", label: "Sensitivity" },
  { href: "/patients", label: "Test patients" },
  { href: "/methods", label: "Methods" },
] as const;

export function Nav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 md:px-6">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-1 rounded-panel border border-line bg-white/90 px-3 py-2 shadow-card backdrop-blur-md md:flex-row md:items-center md:justify-between md:px-4">
        <Link href="/" className="flex items-center gap-3 rounded-control px-2 py-1 outline-none focus-visible:outline-[3px] focus-visible:outline-accent/60" aria-label="MediBayes home">
          <LogoMark size={36} />
          <span className="font-display text-2xl font-semibold tracking-tight text-ink">
            Medi<span className="text-accent">Bayes</span>
          </span>
        </Link>
        <nav aria-label="Main" className="scroll-thin -mx-1 flex gap-1 overflow-x-auto px-1 pb-1 md:pb-0">
          {LINKS.map((l) => {
            const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative shrink-0 rounded-control px-4 py-2 text-base font-semibold outline-none transition-colors focus-visible:outline-[3px] focus-visible:outline-accent/60",
                  active ? "text-accent-ink" : "text-body hover:text-ink",
                )}
              >
                {active && <motion.span layoutId="nav-pill" transition={tokens.snappy} className="absolute inset-0 -z-0 rounded-control bg-accent-soft ring-1 ring-line-strong" />}
                <span className="relative z-10">{l.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
