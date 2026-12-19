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
	{ href: "/patients", label: "Test patients" },
	{ href: "/methods", label: "Methods" },
] as const;

export function Nav() {
	const pathname = usePathname();
	return (
		<header className="sticky top-0 z-40 px-2 pt-2 sm:px-3 md:px-6 md:pt-3">
			<div className="mx-auto flex max-w-[1240px] flex-col gap-1 rounded-[18px] border border-line bg-white/95 px-2 py-1.5 shadow-card backdrop-blur-md sm:px-3 md:flex-row md:items-center md:justify-between md:rounded-panel md:px-4 md:py-2">
				<Link
					href="/"
					className="group flex items-center gap-2 rounded-control px-1.5 py-1 outline-none focus-visible:outline-[3px] focus-visible:outline-accent/60 sm:gap-3 sm:px-2"
					aria-label="MedBayes home"
				>
					<span className="inline-flex transition-transform duration-500 ease-out group-hover:-rotate-3 group-hover:scale-105 group-focus-visible:-rotate-3 group-focus-visible:scale-105">
						<LogoMark size={32} />
					</span>
					<span className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
						Med<span className="logo-word">Bayes</span>
					</span>
				</Link>
				<nav
					aria-label="Main"
					className="scroll-thin -mx-1 flex gap-1 overflow-x-auto px-1 pb-1 md:pb-0"
				>
					{LINKS.map((l) => {
						const active =
							l.href === "/"
								? pathname === "/"
								: pathname.startsWith(l.href);
						return (
							<Link
								key={l.href}
								href={l.href}
								aria-current={active ? "page" : undefined}
								className={cn(
									"relative shrink-0 rounded-control px-3 py-2 text-sm font-semibold outline-none transition-colors focus-visible:outline-[3px] focus-visible:outline-accent/60 sm:px-4 sm:text-base",
									active
										? "text-accent-ink"
										: "text-body hover:text-ink",
								)}
							>
								{active && (
									<motion.span
										layoutId="nav-pill"
										transition={tokens.snappy}
										className="absolute inset-0 -z-0 rounded-control bg-accent-soft ring-1 ring-line-strong"
									/>
								)}
								<span className="relative z-10">{l.label}</span>
							</Link>
						);
					})}
				</nav>
			</div>
		</header>
	);
}
