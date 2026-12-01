import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "katex/dist/katex.min.css";
import "./globals.css";
import { AppShell } from "@/components/shell/AppShell";

export const metadata: Metadata = {
  title: { default: "MediBayes — Bayesian decision support", template: "%s · MediBayes" },
  description: "Rank ten common conditions from symptoms with Naive Bayes and a Bayesian network, and see every multiplication behind the result.",
};

export const viewport: Viewport = {
  themeColor: "#E8F2FF",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

const WELCOME_SCRIPT = `try{if(sessionStorage.getItem('medibayes:welcome')==='1')document.documentElement.dataset.welcome='seen'}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: WELCOME_SCRIPT }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
