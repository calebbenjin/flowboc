// Loads only the Fraunces glyphs actually used in an OG image, via Google
// Fonts' `text=` subsetting param — keeps the ImageResponse font payload
// small instead of shipping the whole typeface.
export async function loadFrauncesFont(weight: 500 | 600, text: string) {
  const css = await (
    await fetch(
      `https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,${weight}&text=${encodeURIComponent(
        text,
      )}`,
    )
  ).text();
  const match = css.match(/src: url\(([^)]+)\) format\('(opentype|truetype)'\)/);
  const fontUrl = match?.[1];
  if (!fontUrl) throw new Error("Could not find Fraunces font source");
  const res = await fetch(fontUrl);
  return res.arrayBuffer();
}

// Both Fraunces weights for an OG image. If Google Fonts can't be reached
// the image falls back to ImageResponse's built-in font instead of failing:
// several OG images are prerendered at build time, so a throw here would
// fail the whole deploy.
export async function loadOgFonts(text: string) {
  try {
    const [regular, semibold] = await Promise.all([
      loadFrauncesFont(500, text),
      loadFrauncesFont(600, text),
    ]);
    return [
      { name: "Fraunces", data: regular, weight: 500 as const, style: "normal" as const },
      { name: "Fraunces", data: semibold, weight: 600 as const, style: "normal" as const },
    ];
  } catch (error) {
    console.error("OG image font failed to load; using the default font.", error);
    return [];
  }
}
