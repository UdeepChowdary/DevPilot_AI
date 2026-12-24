import type { Metadata } from "next";
import { FeatureLanding } from "@/components/marketing/FeatureLanding";

export const metadata: Metadata = {
  title: "Free AI Mock Interview for Software Engineers",
  description:
    "Open-source AI mock interview room tailored to your resume. Practice technical and behavioral questions via text or audio with 4-dimension rubric grading, adaptive follow-up probes, and PDF audit export.",
  keywords: [
    "AI mock interview",
    "free mock interview software engineer",
    "technical interview practice",
    "behavioral STAR interview coach",
    "open source mock interview",
    "DevPilot AI",
  ],
  alternates: { canonical: "/features/mock-interview" },
  openGraph: {
    title: "Free AI Mock Interview for Software Engineers | DevPilot AI",
    description:
      "Resume-tailored technical and behavioral interview loops with expectation-matched rubric grading and follow-up probes.",
    url: "/features/mock-interview",
    images: [{ url: "/features/mock-interview.png", width: 1024, height: 635, alt: "DevPilot AI Mock Interview Scorecard" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free AI Mock Interview for Software Engineers | DevPilot AI",
    description: "Practice technical and behavioral interviews with 4-dimension rubric scoring and PDF audit export.",
    images: ["/features/mock-interview.png"],
  },
};

export default function MockInterviewFeaturePage() {
  return (
    <FeatureLanding
      slug="mock-interview"
      eyebrow="Feature · Interview Room"
      headline="Resume-Tailored"
      highlightWord="AI Mock Interview"
      subheadline="Practice technical and behavioral loops tailored to your role and resume inside a distraction-free interview room with expectation-matched rubric grading and adaptive follow-up probes."
      appHref="/app/interview"
      appCtaLabel="Launch Mock Interview"
      imageSrc="/features/mock-interview.png"
      imageAlt="DevPilot AI Mock Interview scorecard showing 76/100 grade and 4 rubric dimensions"
      contrastTypical="Grades every answer against generic buzzwords and loses your session if you accidentally refresh."
      contrastDevPilot="Matches question-specific expectations, probes the exact concept you missed, and persists your active draft and scores in browser sessionStorage."
      highlights={[
        {
          title: "Role & Company-Style Loops",
          description: "Choose Backend, Frontend, Full-Stack, ML/AI, DevOps, or Graduate SDE-1 with FAANG, Unicorn, FinTech, or Startup bars.",
        },
        {
          title: "4-Dimension Rubric Grading",
          description: "Evaluates Technical Depth, Structure/STAR, Communication, and Tradeoffs & Metrics — each out of 25.",
        },
        {
          title: "Adaptive Follow-Up Probes",
          description: "Identifies missed concepts in your response and surfaces a targeted follow-up question to deepen practice.",
        },
        {
          title: "Text or Audio Input",
          description: "Type answers with zero API keys, or record low-bitrate webm/opus audio with optional BYOK Gemini transcription.",
        },
        {
          title: "Reload-Safe Session State",
          description: "Saves active questions, background context, answers, evaluations, and scores in sessionStorage automatically.",
        },
        {
          title: "PDF Interview Audit",
          description: "Export a complete post-interview scorecard with strengths, improvements, and reference model answers.",
        },
      ]}
      steps={[
        {
          num: "01",
          title: "Configure your loop",
          body: "Pick your target role, company bar, question count, and optionally paste or upload resume context.",
        },
        {
          num: "02",
          title: "Answer & get rubric feedback",
          body: "Respond by text or mic, track filler words live, and review matched vs. missed concepts immediately.",
        },
        {
          num: "03",
          title: "Export your scorecard",
          body: "Finish the session to compute your composite grade and download a structured PDF interview audit.",
        },
      ]}
      faqs={[
        {
          q: "Do I need a Gemini API key to practice mock interviews?",
          a: "No. Text answers, question generation, and expectation-matched rubric grading work without any API key. Optional BYOK Gemini unlocks spoken audio transcription and richer LLM critiques.",
        },
        {
          q: "Will I lose my interview progress if I refresh the tab?",
          a: "No. Non-demo interview sessions automatically persist your role, context, active question, answers, evaluations, and score in browser sessionStorage.",
        },
        {
          q: "Can I preview the scorecard before starting a full loop?",
          a: "Yes — click 1-click Demo Mode inside /app/interview to inspect a sample graded scorecard immediately.",
        },
      ]}
      relatedLinks={[
        {
          href: "/features/resume-analyzer",
          label: "Resume ATS Analyzer",
          desc: "Section-weighted ATS scoring, JD matching, and honest bullet audits.",
        },
        {
          href: "/features/github-analyzer",
          label: "GitHub Analyzer",
          desc: "Audit repo trees for tests, CI/CD, Dockerfiles, README depth, and real commit counts.",
        },
        {
          href: "/features/leetcode-analyzer",
          label: "LeetCode & AST Analyzer",
          desc: "8-pillar DSA radar diagnostics and real Python ast.NodeVisitor complexity analysis.",
        },
      ]}
    />
  );
}
