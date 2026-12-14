import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Button } from "@/components/ui/button";
import { LaunchDialogProvider } from "@/components/landing/launch/LaunchDialogContext";
import { LaunchNavbar } from "@/components/landing/launch/LaunchNavbar";
import { LaunchFinalCTA } from "@/components/landing/launch/LaunchFinalCTA";
import { LaunchFooter } from "@/components/landing/launch/LaunchFooter";
import { TawkToWidget } from "@/components/landing/TawkToWidget";
import { Providers } from "@/app/providers";
import { money } from "@/lib/demo";
import { TRIAL_DAYS } from "@/lib/trial";
import { siteName, siteUrl, type SiteMarket } from "@/lib/site";

export type CountryPrices = { starter: number; pro: number } | null;

// Everything on the page is written as answer-first facts, built from
// siteMarkets and live plan prices, so answer engines can quote it and it
// can't drift from what Flowboc actually offers.
export function countryCopy(market: SiteMarket, lang: "en" | "fr", prices: CountryPrices) {
  const cities = market.cities.join(", ");
  const methods = market.paymentMethods.join(lang === "fr" ? " et " : " and ");
  const starter = prices ? money(prices.starter, market.currency) : null;
  const pro = prices ? money(prices.pro, market.currency) : null;

  if (lang === "fr") {
    const methodsFr = market.paymentMethods
      .map((m) =>
        m === "card" ? "carte bancaire" : m === "mobile money" ? "mobile money" : "virement",
      )
      .join(" et ");
    return {
      title: `Logiciel de réservation pour professeurs de yoga en ${market.country}`,
      description: `Flowboc est une application de réservation et de paiement pour professeurs de yoga, pilates, barre et fitness indépendants en ${market.country}. Un seul lien pour réserver et payer en franc CFA, par ${methodsFr}.`,
      eyebrow: `Pour les professeurs en ${market.country}`,
      headline: `La réservation et le paiement de vos cours, en franc CFA.`,
      answer: `Flowboc est une application de réservation pour professeurs de yoga, pilates, barre et fitness indépendants à ${cities} et partout en ${market.country}. Vous partagez un lien, vos élèves choisissent un cours et paient en ligne en franc CFA (XOF) par ${methodsFr}, sans créer de compte. L'argent arrive sur votre compte ou portefeuille mobile money.${starter ? ` Les abonnements commencent à ${starter} par mois` : ""}, avec ${TRIAL_DAYS} jours d'essai gratuit.`,
      cta: "Commencer l'essai gratuit",
      faqHeading: "Questions fréquentes",
      faqs: [
        [
          `Comment mes élèves paient-ils en ${market.country} ?`,
          `En ligne, en franc CFA, par ${methodsFr} via Paystack. Les moyens de paiement affichés dépendent aussi de la configuration de votre compte Paystack.`,
        ],
        [
          "Mes élèves doivent-ils créer un compte ?",
          "Non. Ils choisissent un cours, saisissent leur nom et leur e-mail, et paient. C'est tout.",
        ],
        [
          "Flowboc prend-il une commission sur mes cours ?",
          "Non. Vous payez un abonnement mensuel ou annuel ; Paystack prélève ses frais de transaction habituels sur chaque paiement.",
        ],
        [
          "Puis-je vendre des carnets de cours et des abonnements ?",
          "Oui. Les carnets de cours sont inclus dans tous les forfaits, les abonnements mensuels dans le forfait Pro.",
        ],
        ...(starter && pro
          ? [
              [
                "Combien coûte Flowboc ?",
                `Starter coûte ${starter} par mois et Pro ${pro} par mois, avec ${TRIAL_DAYS} jours d'essai gratuit.`,
              ] as [string, string],
            ]
          : []),
      ] as [string, string][],
      pricingLink: "Voir les tarifs",
    };
  }

  return {
    title: `Booking app for yoga instructors in ${market.country}`,
    description: `Flowboc is booking and payment software for independent yoga, pilates, barre and fitness instructors in ${market.country}. One link to take bookings and get paid in ${market.currencyName} by ${methods}.`,
    eyebrow: `For instructors in ${market.country}`,
    headline: `Bookings and payments for your classes, in ${market.currencyName}.`,
    answer: `Flowboc is a booking app for independent yoga, pilates, barre and fitness instructors in ${cities} and across ${market.country}. You share one link; students pick a class and pay online in ${market.currencyName} (${market.currency}) by ${methods}, with no account to create. Money settles into your own payout account.${starter ? ` Plans start at ${starter} a month` : ""}, with a ${TRIAL_DAYS}-day free trial.`,
    cta: "Start your free trial",
    faqHeading: "Frequently asked questions",
    faqs: [
      [
        `How do students pay in ${market.country}?`,
        `Online in ${market.currencyName}, by ${methods}, through Paystack. Which methods appear at checkout also depends on how your Paystack account is set up.`,
      ],
      [
        "Do my students need an account?",
        "No. They pick a class, enter their name and email, and pay. That's it.",
      ],
      [
        "Does Flowboc take a cut of my class fees?",
        "No. You pay a monthly or annual subscription; Paystack charges its usual transaction fee on each payment.",
      ],
      [
        "Can I sell class packs and memberships?",
        "Yes. Class packs are on every plan; monthly memberships are on Pro.",
      ],
      ...(starter && pro
        ? [
            [
              `How much does Flowboc cost in ${market.country}?`,
              `Starter is ${starter} a month and Pro is ${pro} a month, billed in ${market.currencyName}, with a ${TRIAL_DAYS}-day free trial.`,
            ] as [string, string],
          ]
        : []),
    ] as [string, string][],
    pricingLink: "See pricing",
  };
}

export function CountryLanding({
  market,
  lang,
  prices,
}: {
  market: SiteMarket;
  lang: "en" | "fr";
  prices: CountryPrices;
}) {
  const copy = countryCopy(market, lang, prices);
  const path = lang === "fr" ? `/in/${market.slug}/fr` : `/in/${market.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: copy.title,
        description: copy.description,
        url: `${siteUrl}${path}`,
        inLanguage: lang === "fr" ? "fr-CI" : "en",
        about: { "@id": `${siteUrl}/#software` },
        publisher: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "FAQPage",
        mainEntity: copy.faqs.map(([question, answer]) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: siteName, item: siteUrl },
          { "@type": "ListItem", position: 2, name: market.country, item: `${siteUrl}${path}` },
        ],
      },
    ],
  };

  return (
    <Providers>
      <JsonLd data={jsonLd} />
      <LaunchDialogProvider>
        <div
          lang={lang === "fr" ? "fr" : undefined}
          className="min-h-screen overflow-x-clip bg-[#fcfbf7]"
        >
          <LaunchNavbar />
          <main>
            <section className="px-5 pb-12 pt-16 sm:px-8 lg:pt-24">
              <div className="mx-auto max-w-[760px] text-center">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.17em] text-primary">
                  {copy.eyebrow}
                </p>
                <h1 className="display mt-4 text-4xl leading-[1.08] tracking-tight text-[#272334] sm:text-5xl">
                  {copy.headline}
                </h1>
                <p className="mt-6 rounded-2xl border border-[#e9e2dc] bg-white p-6 text-left text-lg leading-[1.8] text-[#4a4152]">
                  {copy.answer}
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
                  <Button asChild size="xl" className="bg-[#6355ff] text-white hover:bg-[#5042e5]">
                    <Link href="/auth">{copy.cta}</Link>
                  </Button>
                  <Link
                    href="/pricing"
                    className="text-sm font-medium text-primary underline-offset-2 hover:underline"
                  >
                    {copy.pricingLink}
                  </Link>
                </div>
                {market.french ? (
                  <p className="mt-6 text-sm text-[#716277]">
                    {lang === "fr" ? (
                      <Link href={`/in/${market.slug}`} className="text-primary hover:underline">
                        Read in English
                      </Link>
                    ) : (
                      <Link href={`/in/${market.slug}/fr`} className="text-primary hover:underline">
                        Lire en français
                      </Link>
                    )}
                  </p>
                ) : null}
              </div>
            </section>

            <section className="px-5 pb-16 sm:px-8 lg:pb-24">
              <div className="mx-auto max-w-[760px]">
                <h2 className="display text-3xl text-[#272334]">{copy.faqHeading}</h2>
                <dl className="mt-6 space-y-6">
                  {copy.faqs.map(([q, a]) => (
                    <div key={q} className="rounded-2xl border border-[#e9e2dc] bg-white p-6">
                      <dt className="font-medium text-[#272334]">{q}</dt>
                      <dd className="mt-2 leading-[1.75] text-[#716277]">{a}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            <LaunchFinalCTA />
          </main>
          <LaunchFooter />
        </div>
        <TawkToWidget />
      </LaunchDialogProvider>
    </Providers>
  );
}
