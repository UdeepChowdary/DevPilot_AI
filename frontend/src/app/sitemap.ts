import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://dev-pilot3-ai.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes: Array<{ path: string; priority: number; changeFrequency: "weekly" | "monthly" }> = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" },
    { path: "/app/resume", priority: 0.9, changeFrequency: "weekly" },
    { path: "/app/github", priority: 0.9, changeFrequency: "weekly" },
    { path: "/app/leetcode", priority: 0.9, changeFrequency: "weekly" },
    { path: "/app/interview", priority: 0.85, changeFrequency: "weekly" },
    { path: "/app/dashboard", priority: 0.9, changeFrequency: "weekly" },
  ];

  return routes.map(({ path, priority, changeFrequency }) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));
}
