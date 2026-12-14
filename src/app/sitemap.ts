import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { LIVE_ACCOUNT } from "@/lib/account-status";
import { guides } from "@/lib/guides";
import { siteMarkets, siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();

  const routes: {
    path: string;
    priority: number;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  }[] = [
    { path: "", priority: 1, changeFrequency: "weekly" },
    { path: "/features", priority: 0.8, changeFrequency: "monthly" },
    { path: "/pricing", priority: 0.8, changeFrequency: "monthly" },
    { path: "/for/pilates", priority: 0.7, changeFrequency: "monthly" },
    { path: "/for/barre", priority: 0.7, changeFrequency: "monthly" },
    { path: "/for/fitness", priority: 0.7, changeFrequency: "monthly" },
    // /for/dance is left out (and noindexed) while dance is off the launch set.
    ...siteMarkets.flatMap((m) => [
      { path: `/in/${m.slug}`, priority: 0.8, changeFrequency: "monthly" as const },
      ...(m.french
        ? [{ path: `/in/${m.slug}/fr`, priority: 0.7, changeFrequency: "monthly" as const }]
        : []),
    ]),
    { path: "/about", priority: 0.6, changeFrequency: "monthly" },
    { path: "/guides", priority: 0.7, changeFrequency: "weekly" },
    { path: "/referral-program", priority: 0.6, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.5, changeFrequency: "monthly" },
    { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  ];

  const staticEntries = routes.map(({ path, priority, changeFrequency }) => ({
    url: `${siteUrl}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));

  // Published instructor pages — the actual product surface, left out of the
  // sitemap would mean it never gets discovered via search-engine crawling.
  const now = new Date();
  const [instructors, classes, passInstructors] = await Promise.all([
    prisma.instructor.findMany({
      where: { onboardingCompletedAt: { not: null }, user: LIVE_ACCOUNT },
      select: { slug: true, updatedAt: true },
    }),
    // Upcoming bookable classes: each booking page carries Event data, so
    // listing them gets them into event results sooner.
    prisma.yogaClass.findMany({
      where: {
        status: { in: ["PUBLISHED", "FULL"] },
        startAt: { gte: now },
        instructor: { onboardingCompletedAt: { not: null }, user: LIVE_ACCOUNT },
      },
      select: { id: true, updatedAt: true, instructor: { select: { slug: true } } },
      orderBy: { startAt: "asc" },
      take: 5000,
    }),
    prisma.instructor.findMany({
      where: {
        onboardingCompletedAt: { not: null },
        user: LIVE_ACCOUNT,
        passProducts: { some: { active: true } },
      },
      select: { slug: true, updatedAt: true },
    }),
  ]);

  const instructorEntries = instructors.map(({ slug, updatedAt }) => ({
    url: `${siteUrl}/${slug}`,
    lastModified: updatedAt,
    changeFrequency: "daily" as const,
    priority: 0.8,
  }));

  const guideEntries = guides.map(({ slug, updated }) => ({
    url: `${siteUrl}/guides/${slug}`,
    lastModified: new Date(updated),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const classEntries = classes.map(({ id, updatedAt, instructor }) => ({
    url: `${siteUrl}/${instructor.slug}/book/${id}`,
    lastModified: updatedAt,
    changeFrequency: "daily" as const,
    priority: 0.6,
  }));

  const passEntries = passInstructors.map(({ slug, updatedAt }) => ({
    url: `${siteUrl}/${slug}/passes`,
    lastModified: updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.5,
  }));

  return [...staticEntries, ...guideEntries, ...instructorEntries, ...classEntries, ...passEntries];
}
