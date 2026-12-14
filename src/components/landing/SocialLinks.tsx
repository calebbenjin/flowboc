import { Facebook, Instagram } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { siteSocialLinks } from "@/lib/site";
import { cn } from "@/lib/utils";

// lucide has no TikTok mark, so it's drawn inline.
function TikTok(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.6 2.6 0 0 1-2.59-2.6 2.6 2.6 0 0 1 3.36-2.48V9.66a5.73 5.73 0 0 0-.77-.05A5.68 5.68 0 0 0 4.19 15.3 5.68 5.68 0 0 0 9.86 21a5.68 5.68 0 0 0 5.68-5.69V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
    </svg>
  );
}

const icons: Record<string, ComponentType<{ className?: string }>> = {
  instagram: Instagram,
  tiktok: TikTok,
  facebook: Facebook,
};

// Flowboc's social profiles (siteSocialLinks), as icon links for footers.
export function SocialLinks({
  className,
  linkClassName,
}: {
  className?: string;
  linkClassName?: string;
}) {
  return (
    <ul className={cn("flex gap-2", className)}>
      {siteSocialLinks.map((s) => {
        const Icon = icons[s.platform] ?? Instagram;
        return (
          <li key={s.platform}>
            <a
              href={s.href}
              target="_blank"
              rel="noopener noreferrer me"
              aria-label={`Flowboc on ${s.label}`}
              className={cn(
                "grid size-10 place-items-center rounded-full border transition-colors",
                linkClassName,
              )}
            >
              <Icon className="size-[18px]" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
