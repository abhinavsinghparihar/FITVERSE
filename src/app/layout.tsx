import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import { FitverseProvider } from "@/components/providers/FitverseProvider";
import { FamilyProvider } from "@/components/fv/FamilyProvider";
import { DemoStrip } from "@/components/fv/DemoStrip";
import { SnowFall } from "@/components/fv/SnowFall";
import { THEME_INIT_SCRIPT } from "@/components/fv/ThemeToggle";
import { PERF_DETECT_SCRIPT } from "@/lib/perf";

export const metadata: Metadata = {
  title: {
    default: "FITVERSE — One Body. Every Brand.",
    template: "%s · FITVERSE",
  },
  description:
    "FITVERSE is a universal clothing fit intelligence platform. Create one private Fit Passport and get measurement-based size recommendations across brands and products.",
  applicationName: "FITVERSE",
  keywords: ["clothing size", "fit passport", "size recommendation", "fit intelligence", "FITVERSE"],
  authors: [{ name: "Abhinav Singh Parihar", url: "https://github.com/abhinavsinghparihar" }],
  robots: { index: true, follow: true },
  openGraph: {
    title: "FITVERSE — One Body. Every Brand.",
    description:
      "Stop guessing your size. One Fit Passport gives you measurement-based size matches across supported fashion brands.",
    type: "website",
    siteName: "FITVERSE",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F5F3EF",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PERF_DETECT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link
          href="https://api.fontshare.com/v2/css?f[]=satoshi@300,400,500,700,900&display=swap"
          rel="stylesheet"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <FitverseProvider>
          <FamilyProvider>
          <SmoothScroll />
          <div className="grain-overlay" aria-hidden="true" />
          <a
            href="#main"
            className="sr-only z-[100] rounded-full bg-foreground px-4 py-2 text-sm text-background focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            Skip to content
          </a>
          <Navbar />
          <main id="main">{children}</main>
          <Footer />
          <DemoStrip />
          <SnowFall />
          </FamilyProvider>
        </FitverseProvider>
      </body>
    </html>
  );
}
