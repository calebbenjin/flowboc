"use client";

import {
  SagePreview,
  SagePreviewClassCard,
  SagePreviewOffers,
} from "@/components/public/SagePreview";
import { publicFont } from "@/lib/public-page-theme";
import type { CSSProperties, ReactNode } from "react";
import { Instagram } from "lucide-react";
import { socialIcons, socialHref, type PageLayout } from "@/lib/public-page-layout";
import {
  timezoneLabel,
  instructor as demoInstructor,
  classes as demoClasses,
  type CurrencyCode,
} from "@/lib/demo";
import { cn } from "@/lib/utils";
import type { PublicPageTemplate } from "@/lib/public-page-theme";
import { useIsBrightImage } from "@/lib/use-image-brightness";
import {
  backgroundColorValue,
  backgroundImageValue,
  hasActiveBackground,
  isFlatBackgroundBright,
  type BackgroundType,
} from "@/lib/public-page-background";

export type PreviewInstructor = {
  newsletterEnabled?: boolean;
  pageTemplate?: PublicPageTemplate;
  pageFont?: "EDITORIAL" | "LITERARY" | "MODERN";
  coverImageUrl?: string | null;
  ebookEnabled?: boolean;
  ebookTitle?: string | null;
  ebookDescription?: string | null;
  ebookPrice?: number | null;
  ebookCoverUrl?: string | null;
  name: string;
  photoUrl: string | null;
  themeColor: string;
  backgroundType?: BackgroundType;
  backgroundImageUrl?: string | null;
  backgroundColor?: string | null;
  backgroundGradientFrom?: string | null;
  backgroundGradientTo?: string | null;
  pageLayout: PageLayout;
  bio?: string | null;
  socials?: { platform: string; handle: string }[];
  videoCallEnabled?: boolean;
  videoCallTitle?: string | null;
  videoCallDescription?: string | null;
  videoCallImageUrl?: string | null;
  videoCallPrice?: number | null;
  currency?: CurrencyCode;
};

export type PreviewClass = {
  description?: string | null;
  id: string;
  name: string;
  coverUrl: string | null;
  dateLabel: string;
  formatLabel?: string;
  price: number;
  originalPrice?: number | null;
  currency: CurrencyCode;
  spots?: number | null;
};

function buildDemoClasses(currency: CurrencyCode): PreviewClass[] {
  return demoClasses.slice(0, 3).map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    coverUrl: c.cover,
    dateLabel: `${c.date} · ${c.time} ${timezoneLabel(c.timezone)}`,
    formatLabel: `${c.mode === "Online" ? "Online" : "In studio"} · ${c.duration} min`,
    price: c.price,
    originalPrice: c.originalPrice ?? null,
    currency,
    spots: Math.max(0, c.capacity - c.booked),
  }));
}

export function PublicPagePreview({
  instructor,
  classes,
  size = "sm",
  showSampleClasses = true,
  emptyState,
  className,
}: {
  instructor: PreviewInstructor;
  classes: PreviewClass[];
  size?: "sm" | "md";
  showSampleClasses?: boolean;
  emptyState?: ReactNode;
  className?: string;
}) {
  const isDemo = showSampleClasses && classes.length === 0;
  const items = isDemo ? buildDemoClasses("NGN") : classes;
  const name = instructor.name || demoInstructor.name;
  const photoUrl = instructor.photoUrl ?? (isDemo ? demoInstructor.photo : null);
  const socials = instructor.socials ?? (isDemo ? demoInstructor.socials : []);

  const frameWidth = size === "md" ? "w-72" : "w-56";
  const screenHeight = size === "md" ? "h-[576px]" : "h-[448px]";
  const background = {
    backgroundType: instructor.backgroundType ?? "IMAGE",
    backgroundImageUrl: instructor.backgroundImageUrl ?? null,
    backgroundColor: instructor.backgroundColor ?? null,
    backgroundGradientFrom: instructor.backgroundGradientFrom ?? null,
    backgroundGradientTo: instructor.backgroundGradientTo ?? null,
  };
  const isImageBg = background.backgroundType === "IMAGE";
  const hasBg = hasActiveBackground(background);
  // Over a background image, pick white or black outright based on measured
  // brightness (no soft "muted" shades) and bump the weight to font-medium —
  // the extra contrast and heft are what keep the header legible over an
  // arbitrary photo. A flat color/gradient background has no pixels to
  // sample, so its brightness is read straight from the stored hex value(s).
  const imageIsBright = useIsBrightImage(isImageBg ? background.backgroundImageUrl : null);
  const bgIsBright = isImageBg ? imageIsBright : isFlatBackgroundBright(background);
  const heroTextClass = hasBg
    ? bgIsBright
      ? "text-black font-medium"
      : "text-white font-medium drop-shadow-sm"
    : undefined;
  const heroSecondaryTextClass = hasBg
    ? bgIsBright
      ? "text-black/80 font-medium"
      : "text-white/85 font-medium drop-shadow-sm"
    : "text-muted-foreground";

  if (instructor.pageTemplate === "SAGE")
    return (
      <SagePreview
        instructor={instructor}
        classes={items}
        emptyState={emptyState}
        size={size}
        {...(className ? { className } : {})}
      />
    );
  const font = publicFont(instructor.pageFont);
  return (
    <div className={cn("relative mx-auto", frameWidth, className)}>
      <div className="rounded-[2rem] border border-border bg-foreground p-2 shadow-(--shadow-lift)">
        <div
          className={cn(
            "public-personalized relative overflow-hidden rounded-[1.5rem] bg-white",
            screenHeight,
            hasBg && isImageBg ? "bg-cover bg-center" : undefined,
          )}
          style={
            {
              "--theme": instructor.themeColor,
              "--public-heading": font.heading,
              "--public-body": font.body,
              ...(backgroundColorValue(background)
                ? { backgroundColor: backgroundColorValue(background)! }
                : {}),
              ...(backgroundImageValue(background)
                ? { backgroundImage: backgroundImageValue(background)! }
                : {}),
            } as CSSProperties
          }
        >
          <div
            className={cn(
              "h-full overflow-y-auto",
              hasBg && isImageBg ? "bg-background/40 backdrop-blur-[1px]" : undefined,
            )}
          >
            <div
              className={cn(
                "flex items-center justify-between px-3 pb-1 pt-2.5 text-[0.55rem]",
                heroSecondaryTextClass,
              )}
            >
              <span>9:41</span>
              <span>flowboc</span>
            </div>

            <div className="flex flex-col items-center px-3 pb-3 pt-1 text-center">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={name}
                  className={cn(
                    "size-14 rounded-full object-cover",
                    hasBg && "ring-2 ring-white/80",
                  )}
                />
              ) : (
                <div
                  className={cn(
                    "grid size-14 place-items-center rounded-full bg-clay/15 text-xs font-medium text-clay",
                    hasBg && "ring-2 ring-white/80",
                  )}
                >
                  {name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
              )}
              <p className={cn("mt-2 text-xs font-semibold", heroTextClass)}>{name}</p>
              {instructor.bio ? (
                <p className={cn("mt-1 line-clamp-2 text-[0.62rem]", heroSecondaryTextClass)}>
                  {instructor.bio}
                </p>
              ) : null}
              {socials.length > 0 && (
                <div className="mt-2 flex items-center gap-1.5">
                  {socials.slice(0, 5).map((s) => {
                    const Icon = socialIcons[s.platform] ?? Instagram;
                    return (
                      <span
                        key={s.platform}
                        className={cn(
                          "grid size-5 place-items-center rounded-full bg-white text-muted-foreground",
                          hasBg ? "shadow-sm" : "border border-border",
                        )}
                        aria-hidden="true"
                      >
                        <Icon className="size-2.5" />
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 px-3 pb-2">
              <SagePreviewOffers instructor={instructor} />
            </div>

            <div className="flex flex-col gap-2 px-3 pb-4">
              {items.length === 0 && emptyState}
              {items.map((c) => (
                <SagePreviewClassCard key={c.id} cls={c} themeColor={instructor.themeColor} />
              ))}
            </div>
          </div>
        </div>
      </div>
      {isDemo && (
        <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-foreground px-2.5 py-0.5 text-[0.6rem] font-medium text-background shadow-sm">
          Sample preview
        </span>
      )}
    </div>
  );
}
