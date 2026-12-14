import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Fraunces for OG images, read from files in the repo (ImageResponse needs
// TTF/OTF, not woff2). Fetching it from Google Fonts timed out on Vercel's
// build machines, and several OG images are prerendered at build time, so a
// network dependency here could fail the whole deploy.
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 600; style: "normal" }[]> | null =
  null;

export function loadOgFonts() {
  fonts ??= Promise.all([
    readFile(join(process.cwd(), "src/assets/og-fonts/fraunces-500.ttf")),
    readFile(join(process.cwd(), "src/assets/og-fonts/fraunces-600.ttf")),
  ]).then(([regular, semibold]) => [
    { name: "Fraunces", data: regular, weight: 500, style: "normal" },
    { name: "Fraunces", data: semibold, weight: 600, style: "normal" },
  ]);
  return fonts;
}
