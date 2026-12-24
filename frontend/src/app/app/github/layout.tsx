import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "GitHub Profile Analyzer",
  description:
    "Deep GitHub portfolio audit inspecting repository file trees for automated tests, CI/CD workflows, Dockerfiles, README depth, and exact default-branch commit counts.",
  alternates: { canonical: "/app/github" },
  openGraph: {
    title: "GitHub Profile Analyzer | DevPilot AI",
    description:
      "Inspect public GitHub repos for tests, CI/CD, Dockerfiles, README depth, and exact Link-header commit totals.",
    url: "/app/github",
  },
};

export default function GitHubLayout({ children }: { children: React.ReactNode }) {
  return children;
}
