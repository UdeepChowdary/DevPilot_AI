import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Resume ATS Analyzer",
  description:
    "Evidence-verified resume ATS scoring for PDF, DOCX, and TXT resumes with section weights, JD skill matching, and honest bullet audits that flag missing impact instead of inventing stats.",
  alternates: { canonical: "/app/resume" },
  openGraph: {
    title: "Resume ATS Analyzer | DevPilot AI",
    description:
      "Section-weighted resume ATS scoring, JD skill tiers, skill evidence verification, and honest bullet auditing.",
    url: "/app/resume",
  },
};

export default function ResumeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
