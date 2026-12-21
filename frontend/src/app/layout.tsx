import type { Metadata } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono, Michroma } from "next/font/google";
import { MotionConfig } from "framer-motion";
import { DevPilotProvider } from "@/lib/store";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

const michroma = Michroma({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-michroma",
});

export const metadata: Metadata = {
  title: "DevPilot AI — Build. Prepare. Get Hired.",
  description:
    "Your Career Copilot for Engineering Success. Build skills, analyse your profile, practise interviews and track your placement readiness — all in one place.",
  openGraph: {
    title: "DevPilot AI — Build. Prepare. Get Hired.",
    description:
      "Evidence-verified engineering career diagnostics across resumes, GitHub repositories, mock interviews, LeetCode AST complexity, and placement readiness.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} ${michroma.variable} dark`}
    >
      <body className="min-h-[100dvh] bg-canvas font-sans text-ink-primary antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-control focus:bg-emerald-brand focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#090D12]"
        >
          Skip to content
        </a>
        <MotionConfig reducedMotion="user">
          <DevPilotProvider>{children}</DevPilotProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
