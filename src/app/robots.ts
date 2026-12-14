import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

const disallow = ["/dashboard", "/onboarding", "/auth", "/r/", "/admin"];

// Search and AI answer-engine crawlers, named so it's explicit that Flowboc
// wants to be read and cited by them ("best booking app for yoga
// instructors in Africa"). Same private paths as everyone else.
const answerEngines = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: answerEngines, allow: "/", disallow },
      { userAgent: "*", allow: "/", disallow },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
