import Image from "next/image";
import Link from "next/link";
import { CookieSettingsButton } from "@/components/CookieBanner";
import { SocialLinks } from "@/components/landing/SocialLinks";
import { guides } from "@/lib/guides";
import { siteMarkets } from "@/lib/site";

// Link text doubles as search keywords, so each label names the thing an
// instructor would search for, and points at the page that answers it.
const columns: {
  title: string;
  links: { label: string; href: string; lang?: string | undefined }[];
}[] = [
  {
    title: "Features",
    links: [
      { label: "Class booking page", href: "/features#booking-page" },
      { label: "Recurring class scheduling", href: "/features#classes" },
      { label: "Online class payments", href: "/features#bookings-payments" },
      { label: "Class packs & memberships", href: "/features#bookings-payments" },
      { label: "Booking reminders", href: "/features#emails" },
      { label: "Student records & attendance", href: "/features#students" },
      { label: "Student newsletter", href: "/features#newsletter" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    title: "Who it's for",
    links: [
      { label: "Yoga instructors", href: "/" },
      { label: "Pilates booking software", href: "/for/pilates" },
      { label: "Barre booking software", href: "/for/barre" },
      { label: "Fitness & personal trainers", href: "/for/fitness" },
      ...siteMarkets.map((m) => ({ label: `Booking app ${m.country}`, href: `/in/${m.slug}` })),
    ],
  },
  {
    title: "Guides",
    links: [
      ...guides.map((g) => ({ label: g.shortTitle, href: `/guides/${g.slug}`, lang: g.lang })),
      { label: "All guides →", href: "/guides" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Referral program", href: "/referral-program" },
      { label: "Terms", href: "/terms" },
      { label: "Privacy", href: "/privacy" },
    ],
  },
];

export function LaunchFooter() {
  return (
    <footer className="px-5 py-14 sm:px-8">
      <div className="mx-auto grid w-full max-w-[1230px] gap-10 lg:grid-cols-[1.2fr_repeat(4,1fr)]">
        <div>
          <Image
            src="/flowboc-launch/assets/flowboc-logo.png"
            alt="Flowboc"
            width={132}
            height={35}
            className="h-auto w-[132px]"
          />
          <p className="mt-3 text-sm leading-[1.9] text-[#a78bb0]">
            The business home for
            <br />
            independent instructors.
          </p>
          <SocialLinks
            className="mt-4"
            linkClassName="border-[#eadfec] bg-white text-[#9a7da5] hover:border-[#6355ff] hover:text-[#6355ff]"
          />
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:contents">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-sm font-semibold text-[#272334]">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href + l.label} lang={l.lang}>
                    <Link
                      href={l.href}
                      className="text-sm leading-snug text-[#9a7da5] hover:text-[#6355ff]"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-12 flex w-full max-w-[1230px] flex-wrap items-center justify-between gap-3 border-t border-[#eadfec] pt-5 text-xs text-[#b69bbe]">
        <span>© 2026 Flowboc</span>
        <div className="flex items-center gap-5">
          <CookieSettingsButton className="hover:text-[#6355ff]" />
          <a href="#home" className="font-semibold text-[#272334] hover:text-[#6355ff]">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
