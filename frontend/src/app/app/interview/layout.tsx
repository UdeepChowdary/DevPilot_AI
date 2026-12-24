import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Mock Interview",
  description:
    "Resume-tailored technical and behavioral mock interviews with text or webm/opus audio answers, expectation-matched 4-dimension rubric grading, and adaptive follow-up probing.",
  alternates: { canonical: "/app/interview" },
  openGraph: {
    title: "AI Mock Interview | DevPilot AI",
    description:
      "Practice technical and behavioral interview loops with rubric grading and follow-up probes.",
    url: "/app/interview",
  },
};

export default function InterviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
