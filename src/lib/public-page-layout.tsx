import {
  Instagram,
  Music2,
  Youtube,
  Facebook,
  Twitter,
  MessageCircle,
  Linkedin,
  Repeat,
  Music,
  CirclePlay,
  MapPin,
  ShoppingBag,
  CalendarDays,
  ClipboardList,
  FileText,
  Link2,
} from "lucide-react";
import type { CurrencyCode, SocialPlatform } from "@/lib/demo";
import type { PublicPageTemplate } from "@/lib/public-page-theme";

export type PageLayout = "CLASSIC" | "COMPACT" | "COVER_GRID";
export type BackgroundType = "IMAGE" | "COLOR" | "GRADIENT";

export type PublicInstructor = {
  newsletterEnabled?: boolean;
  pageTemplate?: PublicPageTemplate;
  pageFont?: "EDITORIAL" | "LITERARY" | "MODERN";
  coverImageUrl?: string | null;
  name: string;
  slug: string;
  photoUrl: string | null;
  bio: string | null;
  location: string | null;
  email: string;
  phone: string | null;
  consultationLink: string | null;
  specialties: string[];
  currency: CurrencyCode;
  themeColor: string;
  backgroundType: BackgroundType;
  backgroundImageUrl: string | null;
  backgroundColor: string | null;
  backgroundGradientFrom: string | null;
  backgroundGradientTo: string | null;
  pageLayout: PageLayout;
  videoCallEnabled: boolean;
  videoCallTitle: string | null;
  videoCallDescription: string | null;
  videoCallImageUrl: string | null;
  videoCallPrice: number | null;
  ebookEnabled: boolean;
  ebookTitle: string | null;
  ebookDescription: string | null;
  ebookCoverUrl: string | null;
  ebookPrice: number | null;
  // Whether this instructor can actually receive a Paystack charge — a
  // priced video call (or ebook) stays "Coming soon" on the public page
  // until this is true, rather than letting a student fill out the form and
  // hit a dead end.
  payoutConnected: boolean;
  // Class packs and memberships on sale (see src/lib/passes.ts). Optional
  // so previews that don't load them render without the block.
  passes?: {
    id: string;
    kind: "PACK" | "MEMBERSHIP";
    name: string;
    credits: number | null;
    price: number;
    validityDays: number;
  }[];
  socials: { platform: string; handle: string }[];
  links: { id: string; label: string; url: string; imageUrl: string | null }[];
};

export type PublicClass = {
  id: string;
  seriesId: string | null;
  recurringLabel: string | null;
  name: string;
  coverUrl: string | null;
  description: string | null;
  startAt: Date;
  timezone: string;
  durationMinutes: number;
  mode: "IN_PERSON" | "ONLINE";
  location: string | null;
  price: number;
  originalPrice: number | null;
  capacity: number;
  spots: number;
};

export const socialIcons: Record<string, typeof Instagram> = {
  instagram: Instagram,
  tiktok: Music2,
  youtube: Youtube,
  facebook: Facebook,
  twitter: Twitter,
  whatsapp: MessageCircle,
  linkedin: Linkedin,
};

export function socialHref(platform: string, handle: string) {
  if (/^https?:\/\//.test(handle)) return handle;
  switch (platform as SocialPlatform) {
    case "instagram":
      return `https://instagram.com/${handle.replace(/^@/, "")}`;
    case "tiktok":
      return `https://tiktok.com/@${handle.replace(/^@/, "")}`;
    case "youtube":
      return `https://youtube.com/${handle.replace(/^@/, "@")}`;
    case "facebook":
      return `https://${handle.replace(/^https?:\/\//, "")}`;
    case "twitter":
      return `https://x.com/${handle.replace(/^@/, "")}`;
    case "whatsapp":
      return `https://wa.me/${handle.replace(/[^\d]/g, "")}`;
    case "linkedin":
      return `https://${handle.replace(/^https?:\/\//, "")}`;
    default:
      return handle;
  }
}

export type PublicClassGroup =
  | { type: "single"; cls: PublicClass }
  | { type: "series"; seriesId: string; occurrences: PublicClass[] };

export function groupPublicClasses(classes: PublicClass[]): PublicClassGroup[] {
  const seriesOccurrences = new Map<string, PublicClass[]>();
  const order: Array<{ type: "single"; cls: PublicClass } | { type: "series"; seriesId: string }> =
    [];

  for (const c of classes) {
    if (!c.seriesId) {
      order.push({ type: "single", cls: c });
      continue;
    }
    const existing = seriesOccurrences.get(c.seriesId);
    if (existing) {
      existing.push(c);
    } else {
      seriesOccurrences.set(c.seriesId, [c]);
      order.push({ type: "series", seriesId: c.seriesId });
    }
  }

  return order.map((entry) =>
    entry.type === "single"
      ? entry
      : {
          type: "series" as const,
          seriesId: entry.seriesId,
          // Set right before pushing to `order`, so this is always present.
          occurrences: seriesOccurrences.get(entry.seriesId)!,
        },
  );
}

/** "Every Tuesday · 5 more dates" under a repeating class. The card shows the
 * next bookable date; students pick another one on the booking page. */
export function SeriesLine({ label, moreDates }: { label: string | null; moreDates: number }) {
  return (
    <p className="mt-2 flex items-center gap-1.5 text-xs font-medium">
      <Repeat className="size-3.5 shrink-0" aria-hidden="true" />
      {label ?? "Repeats"} · {moreDates} more {moreDates === 1 ? "date" : "dates"}
    </p>
  );
}

export type ClassCardProps = {
  c: PublicClass;
  slug: string;
  currency: CurrencyCode;
  onWaitlist: boolean;
  onJoinWaitlist: () => void;
  /** Other upcoming dates in the same series, for the SeriesLine. */
  moreDates?: number;
};

// Custom links get an icon picked from their address, so every row lines up
// even without an uploaded image (which always takes priority).
const LINK_ICON_RULES: [RegExp, typeof Link2][] = [
  [/spotify\.com|music\.apple\.com|soundcloud\.com|audiomack\.com/, Music],
  [/youtube\.com|youtu\.be|vimeo\.com/, CirclePlay],
  [
    /maps\.google\.|google\.[a-z.]+\/maps|goo\.gl\/maps|maps\.app\.goo\.gl|maps\.apple\.com/,
    MapPin,
  ],
  [/shopify|selar\.co|paystack\.shop|etsy\.com|jumia\./, ShoppingBag],
  [/calendly\.com|cal\.com/, CalendarDays],
  [/wa\.me|whatsapp\.com|t\.me\/|telegram\./, MessageCircle],
  [/forms\.gle|docs\.google\.com\/forms|typeform\.com|tally\.so/, ClipboardList],
  [/\.pdf(\?|#|$)|drive\.google\.com|docs\.google\.com/, FileText],
];

export function linkIconFor(url: string) {
  const value = url.toLowerCase();
  return LINK_ICON_RULES.find(([pattern]) => pattern.test(value))?.[1] ?? Link2;
}
