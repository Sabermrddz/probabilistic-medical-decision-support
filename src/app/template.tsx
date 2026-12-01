"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { motion as tokens } from "@/lib/tokens";

/** Re-mounts on every navigation: gives each page a shared rise-in entrance. */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={tokens.soft}>
      {children}
    </motion.div>
  );
}
