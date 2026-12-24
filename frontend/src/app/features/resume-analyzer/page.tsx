import type { Metadata } from "next";
import { FeatureLanding } from "@/components/marketing/FeatureLanding";

export const metadata: Metadata = {
  title: "Free Open-Source Resume ATS Analyzer",
  description:
    "Evidence-verified resume ATS checker for software engineers. Parse PDF, DOCX, and TXT resumes, match job description skills, audit bullets without inventing metrics, and export PDF reports.",
  keywords: [
    "resume analyzer",
    "open source resume ATS analyzer",
    "free ATS resume checker without signup",
    "software engineer resume checker",
    "resume bullet audit",
    "DevPilot AI",
  ],
  alternates: { canonical: "/features/resume-analyzer" },
  openGraph: {
    title: "Free Open-Source Resume ATS Analyzer | DevPilot AI",
    description:
      "Section-weighted resume ATS scoring, JD skill tiers, skill evidence verification, and honest bullet auditing — no signup required.",
    url: "/features/resume-analyzer",
    images: [{ url: "/features/resume-analyzer.png", width: 1024, height: 635, alt: "DevPilot AI Resume ATS Analyzer" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Open-Source Resume ATS Analyzer | DevPilot AI",
    description: "Evidence-verified ATS scoring and honest bullet audits with zero invented percentages.",
    images: ["/features/resume-analyzer.png"],
  },
};

export default function ResumeAnalyzerFeaturePage() {
  return (
    <FeatureLanding
      slug="resume-analyzer"
      eyebrow="Feature · Resume Diagnostics"
      headline="Open-Source"
      highlightWord="Resume ATS Analyzer"
      subheadline="Parse PDF, DOCX, or TXT resumes with section-weighted ATS scoring, job description skill matching, and honest bullet audits that flag missing numbers instead of inventing fake metrics."
      appHref="/app/resume"
      appCtaLabel="Launch Resume Analyzer"
      imageSrc="/features/resume-analyzer.png"
      imageAlt="DevPilot AI Resume ATS Analyzer showing score breakdown and bullet audit"
      contrastTypical="Invents fake impact percentages like 'improved latency by 35%' on bullets that contain no numbers."
      contrastDevPilot="Preserves your real metrics and flags missing outcomes with [add measured impact] so you never fabricate claims in an interview."
      highlights={[
        {
          title: "PDF, DOCX & TXT Parsing",
          description: "Extracts sections accurately — separating projects, certifications, awards, leadership, and extracurriculars.",
        },
        {
          title: "Section-Weighted ATS Score",
          description: "Scores formatting, action verbs, quantification, keyword coverage, and section completeness transparently.",
        },
        {
          title: "JD Required vs. Preferred Tiers",
          description: "Paste any target job description to inspect matched skills, missing requirements, and alias normalization.",
        },
        {
          title: "Skill Evidence Verification",
          description: "Cross-checks listed skills against your actual project and experience bullets (proven vs. claimed).",
        },
        {
          title: "Honest Bullet Rewrites",
          description: "Rule-based rewrites work offline; optional BYOK Gemini upgrades phrasing while keeping numbers truthful.",
        },
        {
          title: "PDF Report Export",
          description: "Download a clean, structured ATS diagnostic PDF ready to share with mentors or save for iteration.",
        },
      ]}
      steps={[
        {
          num: "01",
          title: "Upload your resume",
          body: "Drop a PDF, DOCX, or TXT resume — or click 1-click Demo Mode to explore immediately with zero uploads.",
        },
        {
          num: "02",
          title: "Add an optional job description",
          body: "Unlock required vs. preferred keyword tiers and see exactly which claimed skills lack bullet evidence.",
        },
        {
          num: "03",
          title: "Fix flagged gaps & export",
          body: "Inspect side-by-side bullet audits, add your real measured metrics, and export a structured PDF report.",
        },
      ]}
      faqs={[
        {
          q: "Is the DevPilot AI Resume Analyzer free without signing up?",
          a: "Yes. You can run the Resume Analyzer and explore Demo Mode completely free without creating an account or entering an API key.",
        },
        {
          q: "Do I need a Gemini API key for ATS scoring?",
          a: "No. Resume parsing, section-weighted ATS scoring, skill alias matching, and rule-based bullet auditing all run deterministically without any API key. Gemini BYOK is optional and stays only in your browser sessionStorage.",
        },
        {
          q: "Why does it insert [add measured impact] instead of a percentage?",
          a: "Invented percentages hurt candidates in technical interviews when recruiters ask how a number was measured. DevPilot AI flags where a metric belongs so you fill in your real data.",
        },
      ]}
      relatedLinks={[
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
        {
          href: "/features/mock-interview",
          label: "AI Mock Interview",
          desc: "Practice resume-tailored technical and behavioral loops with rubric grading.",
        },
      ]}
    />
  );
}
