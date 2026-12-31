import type { Metadata, Viewport } from "next";
import { Space_Grotesk, DM_Sans, JetBrains_Mono, Michroma } from "next/font/google";
import { MotionConfig } from "framer-motion";
import { DevPilotProvider } from "@/lib/store";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const michroma = Michroma({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-michroma",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://www.devpilotai.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "DevPilot AI — Build. Prepare. Get Hired.",
    template: "%s | DevPilot AI",
  },
  description:
    "Open-source engineering career readiness platform: evidence-verified resume ATS scoring, deep GitHub portfolio audits, mock interviews, LeetCode Python AST complexity analysis, and placement tracking.",
  keywords: [
    "DevPilot AI",
    "resume ATS analyzer",
    "GitHub portfolio analyzer",
    "LeetCode coach",
    "Python AST complexity analyzer",
    "AI mock interview",
    "engineering placement readiness",
    "open source developer tools",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: "DevPilot AI — Build. Prepare. Get Hired.",
    description:
      "Evidence-verified resume diagnostics, GitHub portfolio analysis, mock interviews, LeetCode AST complexity coaching, and placement tracking.",
    url: SITE_URL,
    siteName: "DevPilot AI",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1440,
        height: 900,
        alt: "DevPilot AI v4.0.0 — Engineering Career Readiness Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DevPilot AI — Build. Prepare. Get Hired.",
    description:
      "Open-source resume ATS, GitHub repo audit, LeetCode Python AST analyzer, mock interview, and placement readiness platform.",
    images: ["/og-image.png"],
  },
  other: {
    "google-adsense-account": "ca-pub-3829994930743650",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${spaceGrotesk.variable} ${dmSans.variable} ${jetbrainsMono.variable} ${michroma.variable}`}
    >
      <head>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3829994930743650"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-[100dvh] bg-canvas font-sans text-ink-primary antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-coral focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <MotionConfig reducedMotion="user">
          <DevPilotProvider>{children}</DevPilotProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
