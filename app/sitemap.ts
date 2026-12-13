import type { MetadataRoute } from "next";
import { categories } from "@/lib/demo-data";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://event-aggregator-arkhangelsk.insideshminside.chatgpt.site";
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    ...categories.map((category) => ({
      url: `${base}/catalog/${category.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
