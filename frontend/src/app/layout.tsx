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

export const metadata: Metadata = {
  title: "DevPilot AI — Build. Prepare. Get Hired.",
  description:
    "Build your skills, strengthen your engineering portfolio, master interviews and track your placement readiness — all in one intelligent workspace.",
  openGraph: {
    title: "DevPilot AI — Build. Prepare. Get Hired.",
    description:
      "Evidence-verified resume diagnostics, GitHub portfolio analysis, mock interviews, LeetCode AST complexity coaching, and placement tracking.",
    type: "website",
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
