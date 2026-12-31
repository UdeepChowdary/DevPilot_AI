import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DevPilotLogo } from "@/components/brand/DevPilotLogo";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How DevPilot AI handles resume uploads, browser-only BYOK API keys, Firebase cloud sync, cookies, and Google AdSense advertising.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS = [
  {
    title: "1. What DevPilot AI Processes",
    body: [
      "DevPilot AI provides career readiness utilities including resume ATS analysis, GitHub portfolio audits, LeetCode diagnostics, Python AST complexity analysis, mock interviews, and placement tracking.",
      "You can use all core tools and Demo Mode without creating an account. Resume files and code snippets submitted for analysis are processed statelessly by our FastAPI backend to return your results and are not permanently retained on server disks.",
    ],
  },
  {
    title: "2. Browser-Only BYOK API Keys",
    body: [
      "Optional Google Gemini API keys and GitHub Personal Access Tokens are stored strictly in your browser's sessionStorage and transmitted only per-request via explicit HTTP headers (X-Gemini-Api-Key / X-GitHub-Token). They are never logged or stored in our database.",
    ],
  },
  {
    title: "3. Optional Accounts & Cloud Sync",
    body: [
      "If you choose to sign in using Firebase Authentication, your saved module results, milestones, and application pipeline are synced to Google Cloud Firestore under your authenticated user ID so they persist across devices. Illustrative Demo Mode payloads are never saved over your account data.",
    ],
  },
  {
    title: "4. Cookies & Google AdSense",
    body: [
      "We use Google AdSense to help keep DevPilot AI free and open source. Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to this website or other websites.",
      "Google's use of advertising cookies enables it and its partners to serve ads to users based on their visit to DevPilot AI and/or other sites on the Internet. Users may opt out of personalized advertising by visiting Google Ads Settings (https://adssettings.google.com) or AboutAds (https://www.aboutads.info/choices/).",
    ],
  },
  {
    title: "5. External Public APIs",
    body: [
      "When you request a GitHub or LeetCode scan, our backend fetches publicly available profile and repository information from those platforms' public APIs. Short-lived in-memory caching (10 minutes) may be used for unauthenticated public GitHub scans to prevent hitting shared rate limits.",
    ],
  },
  {
    title: "6. Contact & Data Requests",
    body: [
      "DevPilot AI is an open-source project released under the MIT License. You can review the source code, raise questions, or contact the maintainer via GitHub at https://github.com/UdeepChowdary/DevPilot_AI.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-[100dvh] bg-canvas text-ink-primary">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[920px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="DevPilot AI Home">
            <DevPilotLogo variant="dark" size="sm" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted transition-colors hover:text-ink-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-[920px] px-5 py-12 sm:px-8 lg:py-16">
        <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-coral">
          Legal &amp; Privacy
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-ink-primary sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 font-mono text-xs text-ink-subtle">
          Last updated: December 31, 2026 · Applies to www.devpilotai.app
        </p>

        <div className="mt-10 space-y-8 border-t border-line pt-8">
          {SECTIONS.map((section) => (
            <section key={section.title} className="space-y-2.5">
              <h2 className="font-display text-lg font-semibold text-ink-primary">
                {section.title}
              </h2>
              {section.body.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="max-w-[70ch] text-sm leading-relaxed text-ink-secondary"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
