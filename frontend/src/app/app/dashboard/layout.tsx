import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Placement Readiness Dashboard",
  description:
    "Unified 4-pillar Engineering Readiness Score (ERS), Tier-1/2/3 radar benchmark, 4-week sprint milestones, Kanban/Table application pipeline, and PDF dossier export.",
  alternates: { canonical: "/app/dashboard" },
  openGraph: {
    title: "Placement Readiness Dashboard | DevPilot AI",
    description:
      "Track your Engineering Readiness Score, sprint milestones, and job application pipeline in one console.",
    url: "/app/dashboard",
  },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
