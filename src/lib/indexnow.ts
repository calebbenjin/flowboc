import "server-only";
import { indexNowKey, siteHost, siteUrl } from "@/lib/site";

// Tells IndexNow search engines (Bing, Yandex, Seznam…) that pages changed,
// so they're recrawled in minutes instead of days. Bing's index also feeds
// ChatGPT search. Production only: previews and local runs would announce
// URLs that aren't live. Never throws — indexing is best-effort.
export async function pingIndexNow(paths: string[]) {
  if (process.env["VERCEL_ENV"] !== "production" || paths.length === 0) return;
  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: siteHost,
        key: indexNowKey,
        keyLocation: `${siteUrl}/${indexNowKey}.txt`,
        urlList: paths.map((path) => `${siteUrl}${path}`),
      }),
    });
    if (!res.ok && res.status !== 202) {
      console.error(`IndexNow ping failed: ${res.status}`);
    }
  } catch (error) {
    console.error("IndexNow ping failed:", error);
  }
}
