import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://www.devpilotai.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes: Array<{ path: string; priority: number; changeFrequency: "weekly" | "monthly" }> = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" },
    { path: "/features/resume-analyzer", priority: 0.95, changeFrequency: "weekly" },
    { path: "/features/github-analyzer", priority: 0.95, changeFrequency: "weekly" },
    { path: "/features/leetcode-analyzer", priority: 0.95, changeFrequency: "weekly" },
    { path: "/features/mock-interview", priority: 0.95, changeFrequency: "weekly" },
    { path: "/app/resume", priority: 0.85, changeFrequency: "weekly" },
    { path: "/app/github", priority: 0.85, changeFrequency: "weekly" },
    { path: "/app/leetcode", priority: 0.85, changeFrequency: "weekly" },
    { path: "/app/interview", priority: 0.8, changeFrequency: "weekly" },
    { path: "/app/dashboard", priority: 0.85, changeFrequency: "weekly" },
    { path: "/privacy", priority: 0.3, changeFrequency: "monthly" },
  ];

  return routes.map(({ path, priority, changeFrequency }) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));
}
