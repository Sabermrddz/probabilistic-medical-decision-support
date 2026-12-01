"use client";

import katex from "katex";
import { memo, useMemo } from "react";
import { cn } from "@/lib/utils";

const cache = new Map<string, string>();

export function renderTex(tex: string, display: boolean): string {
  const key = `${display ? "d" : "i"}:${tex}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const html = katex.renderToString(tex, {
    displayMode: display,
    throwOnError: false,
    strict: false,
    trust: (ctx) => ctx.command === "\\htmlClass",
    output: "html",
  });
  if (cache.size > 4000) cache.clear();
  cache.set(key, html);
  return html;
}

interface Props {
  tex: string;
  display?: boolean;
  className?: string;
}

/** KaTeX renderer with a memo cache (hundreds of cells in the math tables). */
export const Tex = memo(function Tex({ tex, display = false, className }: Props) {
  const html = useMemo(() => renderTex(tex, display), [tex, display]);
  return <span className={cn(className)} dangerouslySetInnerHTML={{ __html: html }} />;
});
