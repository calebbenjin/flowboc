// Long-form guides for independent yoga and fitness instructors across Africa, served at
// /guides/{slug}. Plain data rather than MDX — there are only a handful, and
// keeping them typed means the index page, sitemap and Article structured
// data all read from the one list.
//
// Fee figures quoted here come from PAYSTACK_FEES in src/lib/payout.ts —
// update both together when Paystack changes its pricing.

export type GuideSection = {
  heading: string;
  paragraphs: string[];
  list?: string[];
};

export type Guide = {
  slug: string;
  title: string;
  description: string;
  published: string; // ISO date
  updated: string; // ISO date
  readMinutes: number;
  // A 40–60 word direct answer to the guide's question, shown first on the
  // page — the passage answer engines are most likely to quote.
  answer: string;
  // Short link text for the site footer.
  shortTitle: string;
  // Guides are English unless set; "fr" serves the CFA markets.
  lang?: "fr";
  // Cover photo under public/guides/, shown on the guide and the index and
  // published as the Article image.
  image: { src: string; alt: string };
  sections: GuideSection[];
};

export const guides: Guide[] = [
  {
    slug: "how-to-price-yoga-classes-in-nigeria",
    shortTitle: "Pricing yoga classes in Nigeria",
    title: "How to price your yoga classes in Nigeria",
    description:
      "A practical way to set drop-in, package and private-session prices for yoga classes in Lagos, Abuja and across Nigeria — including what payment fees really cost you.",
    published: "2026-11-26",
    updated: "2026-11-26",
    readMinutes: 6,
    image: {
      src: "/guides/pricing-nigeria.jpg",
      alt: "Rolled yoga mats on a wooden floor in morning sunlight",
    },
    answer:
      "Price from your costs, not your competitors. Add up what one class costs to run (venue, transport, props, software and payment fees), divide by your price per student to find your break-even class size, then offer three price points: a drop-in rate, a cheaper per-class rate for packs, and private sessions priced well above group rates.",
    sections: [
      {
        heading: "Start from what a class costs you, not what others charge",
        paragraphs: [
          "Most new instructors price by looking at what the studio down the road charges and going slightly lower. That tells you what the market tolerates, but not whether you'll earn a living. Begin with your own numbers instead.",
          "Add up what one class actually costs to run: venue hire or a share of your rent, transport to and from the venue (in Lagos traffic, this is real money and real time), props you replace, data and a subscription for online classes, and the time you spend messaging students before and after.",
        ],
        list: [
          "Venue or space cost per session",
          "Transport and time to get there",
          "Equipment wear — mats, blocks, straps",
          "Software, data and payment fees",
          "Your own hourly rate for teaching and admin",
        ],
      },
      {
        heading: "Work out your break-even class size",
        paragraphs: [
          "Divide the cost of running a class by your price per student. If a session costs you ₦30,000 to run and you charge ₦5,000 a head, you need six students just to cover costs — everything after that is income.",
          "If your break-even number is close to your usual attendance, your price is too low or your costs are too high. A smaller, regular group at a fair price is usually more sustainable than a big class that barely covers the venue.",
        ],
      },
      {
        heading: "Offer three price points",
        paragraphs: [
          "Students compare. Giving them a clear ladder makes the decision easier and nudges regulars towards commitment:",
        ],
        list: [
          "Drop-in: the single-class price. Keep it the highest per-class rate.",
          "Packs or recurring classes: a lower per-class rate in exchange for coming back. This is what fills your schedule predictably.",
          "Private sessions: priced well above group rates, because the whole hour is built around one person. A class with a capacity of one works for this.",
        ],
      },
      {
        heading: "Account for payment fees",
        paragraphs: [
          "Taking payment online is far easier than chasing bank transfers, but it isn't free. At the time of writing, Paystack's local card rate in Nigeria is 1.5% plus ₦100, with the ₦100 waived on payments under ₦2,500 and the total fee capped at ₦2,000.",
          "On a ₦5,000 class that's about ₦175. Depending on how your Paystack account is set up, either your student pays it on top or it comes out of what you receive — so decide which you want, and price with it in mind. Flowboc shows you an estimate of the fee as you set each class price.",
        ],
      },
      {
        heading: "Use introductory prices carefully",
        paragraphs: [
          "A launch discount is a good way to fill a new class, but make it obviously temporary. Showing the original price next to the discounted one tells students what the class is really worth, and makes raising the price later feel like the offer ending rather than a price hike.",
        ],
      },
      {
        heading: "Review every few months",
        paragraphs: [
          "Venue and transport costs move, and so does inflation. Look at your numbers each quarter. If classes are regularly full and you have a waitlist, that's a clear signal you can raise prices — or add another session.",
        ],
      },
    ],
  },
  {
    slug: "how-to-get-paid-for-yoga-classes-online-in-africa",
    shortTitle: "Getting paid online in Africa",
    title: "How to get paid for yoga classes online in Africa",
    description:
      "Taking payment for yoga classes in Nigeria, Ghana, Kenya, South Africa and Côte d'Ivoire: cards, bank payments, mobile money, payouts and fees, explained simply.",
    published: "2026-11-26",
    updated: "2026-11-26",
    readMinutes: 5,
    image: {
      src: "/guides/mobile-money.jpg",
      alt: "A student on a yoga mat smiling at a payment confirmation on her phone",
    },
    answer:
      "Take payment when students book, through a payment provider such as Paystack. Students pay by card, bank or mobile money (like M-Pesa) in naira, cedi, shilling, rand or CFA, without creating an account, and the money settles into your own bank account or mobile money wallet. Expect a fee of roughly 1.5–3.2% per payment, depending on the country.",
    sections: [
      {
        heading: "Why stop collecting payment by transfer",
        paragraphs: [
          "Plenty of instructors still run bookings over WhatsApp: a student messages, you send account details, they send a screenshot of the transfer, and you add them to a list. It works for five students. At twenty it means hours of checking statements, chasing people who said they'd pay, and no-shows who never did.",
          "Taking payment when someone books fixes most of this. The spot is only theirs once they've paid, you have a record of who's coming, and you're not doing bookkeeping between classes.",
        ],
      },
      {
        heading: "What your students can pay with",
        paragraphs: [
          "Most online payments across the continent go through a payment provider such as Paystack, which lets students pay with local cards and bank payments. In Ghana, Kenya and Côte d'Ivoire, mobile money is also widely used — which payment methods appear at checkout depends on the country and on how your payment account is configured.",
          'Your students shouldn\'t need to create an account to pay you. Every extra step between "I want this class" and "paid" loses people, especially on mobile.',
        ],
      },
      {
        heading: "Where the money goes",
        paragraphs: [
          "With Flowboc, each payment settles into a payout account in your own name — a bank account, or a mobile money wallet in Ghana, Kenya and Côte d'Ivoire. Flowboc doesn't take a cut of your class payments; you pay for the software through your subscription instead.",
          "When you connect a payout account, check that the account name matches your profile name. In Nigeria, Ghana and Kenya the account name can be verified before you save it, which catches typos in an account number before any money goes astray.",
        ],
      },
      {
        heading: "What it costs",
        paragraphs: [
          "Payment providers charge a fee on each transaction. At the time of writing, Paystack's published local card rates are:",
        ],
        list: [
          "Nigeria: 1.5% + ₦100 (₦100 waived under ₦2,500, capped at ₦2,000)",
          "Ghana: 1.95%",
          "Kenya: 2.9% (mobile money such as M-Pesa can be lower)",
          "South Africa: 2.9% + R1",
          "Côte d'Ivoire: 3.2%",
        ],
      },
      {
        heading: "Set clear rules before you take money",
        paragraphs: [
          "Once you're taking payment upfront, students will ask about cancellations and refunds. Decide in advance and write it on every class:",
        ],
        list: [
          "A booking deadline — how close to the start students can still book.",
          "A cancellation policy — whether and until when someone can cancel for a refund or credit.",
          "A capacity — so you never take payment for a spot that doesn't exist. A waitlist catches the overflow.",
        ],
      },
    ],
  },
  {
    slug: "how-to-start-teaching-yoga-independently",
    shortTitle: "Starting to teach independently",
    title: "How to start teaching yoga independently: a practical checklist",
    description:
      "Just finished your yoga teacher training in Lagos, Accra, Nairobi or Cape Town? A step-by-step checklist for running your own classes and finding your first students.",
    published: "2026-11-26",
    updated: "2026-11-26",
    readMinutes: 6,
    image: {
      src: "/guides/start-teaching.jpg",
      alt: "A yoga teacher in a low lunge on a seafront at sunset",
    },
    answer:
      "Pick a clear focus (who you teach and what), choose a format (in-person, online, private or corporate), find a space with a regular slot, and set up one link where people can book and pay. Then find your first ten students through people who already know you, and keep them with a consistent weekly schedule and reminders.",
    sections: [
      {
        heading: "Decide what you'll teach, and to whom",
        paragraphs: [
          '"Yoga for everyone" is hard to market. "Gentle morning yoga for office workers in Victoria Island" or "prenatal yoga online for mums in Nairobi" is easy to describe, easy to share, and easy for the right person to say yes to. You can widen later; a clear focus gets you your first regulars.',
        ],
      },
      {
        heading: "Choose your format",
        paragraphs: ["Each format has different costs and reach:"],
        list: [
          "In-person group classes: the strongest community, but you carry venue costs and are limited to people nearby.",
          "Online classes: no venue, students from any city or country, but you compete for attention with everything else on their screen.",
          "Private sessions: the highest rate per hour and the fastest way to earn while your groups grow.",
          "Corporate and community classes: offices, gyms, estates and churches often want a regular teacher — one contract can fill a weekday.",
        ],
      },
      {
        heading: "Find a space",
        paragraphs: [
          "You don't need your own studio. Rooftops, event spaces, co-working spaces, hotel gyms and quiet parks all host yoga classes. Ask for an off-peak rate or a revenue share while you build attendance, and agree a regular slot — a consistent day and time matters more than a perfect room.",
        ],
      },
      {
        heading: "Set up how people book and pay",
        paragraphs: [
          "Before you announce anything, make it easy to say yes. You need one link you can share everywhere that shows your upcoming classes, lets someone pick a spot, and takes payment — without them having to message you first.",
          'Put that link in your Instagram and WhatsApp bios and your WhatsApp status, and send it to everyone who asks "how do I join?".',
        ],
      },
      {
        heading: "Find your first ten students",
        paragraphs: [
          "Your first students will almost always come from people who already know you. Don't skip this step in favour of ads.",
        ],
        list: [
          "Message friends, colleagues and your teacher-training cohort directly with your first class date.",
          "Offer an introductory price for the first month.",
          "Post short clips of practice, not just announcements — people book teachers they feel they know.",
          "Partner with a café, gym or wellness brand for a launch class.",
          "Ask everyone who attends to bring a friend next time.",
        ],
      },
      {
        heading: "Keep them coming back",
        paragraphs: [
          "Getting someone to one class is the hard part; getting them to the tenth is where an independent teaching business lives. Run classes at the same time every week, send a reminder before each one, learn names, and follow up with people who stop coming. A short newsletter about what's coming up next month does more than you'd expect.",
        ],
      },
    ],
  },
  {
    slug: "how-to-price-classes-in-ghana-kenya-south-africa-and-cote-divoire",
    shortTitle: "Pricing classes in Ghana, Kenya, SA & CI",
    title: "How to price yoga and fitness classes in Ghana, Kenya, South Africa and Côte d'Ivoire",
    description:
      "A country-by-country way to set class prices in Accra, Nairobi, Cape Town, Johannesburg and Abidjan, including what payment fees cost in cedi, shilling, rand and CFA.",
    published: "2026-12-14",
    updated: "2026-12-14",
    readMinutes: 7,
    image: {
      src: "/guides/pricing-africa.jpg",
      alt: "A yoga instructor planning class prices in a notebook in a rooftop studio",
    },
    answer:
      "Use the same method in every country: add up what one class costs you to run, work out how many students you need to break even, and offer three price points (drop-in, a cheaper per-class rate for packs, and private sessions). Then adjust for local payment fees: about 1.95% in Ghana, 2.9% in Kenya, 2.9% + R1 in South Africa and 3.2% in Côte d'Ivoire.",
    sections: [
      {
        heading: "The method works everywhere; the numbers are local",
        paragraphs: [
          "Whether you teach in Accra, Nairobi, Cape Town or Abidjan, a sustainable price comes from your own costs, not from copying the studio down the road. Competitors tell you what students will tolerate. Your costs tell you whether you can keep teaching.",
          "List what one class costs to run: venue hire or your share of rent, transport (Nairobi and Johannesburg traffic is real time and money), props you replace, data and software for online classes, payment fees, and an hourly rate for your own teaching and admin time.",
        ],
      },
      {
        heading: "Work out your break-even class size",
        paragraphs: [
          "Divide what a class costs you by your price per student. Say a session costs you the equivalent of six drop-in fees to run: you need six students before you earn anything. If six is close to your usual attendance, either the price is too low or the costs are too high.",
          "A smaller, regular group at a fair price usually beats a big class that barely covers the venue, because regulars come back and bring friends.",
        ],
      },
      {
        heading: "Offer three price points",
        paragraphs: ["Give students a clear ladder so the decision is easy:"],
        list: [
          "Drop-in: your highest per-class rate, for people trying you out.",
          "Class packs (for example 5 or 10 classes): a lower per-class rate in exchange for commitment. This is what fills your schedule predictably.",
          "Private sessions and personal training: priced well above group rates, because the whole hour is built around one person.",
        ],
      },
      {
        heading: "What payment fees cost in each country",
        paragraphs: [
          "Online payment saves you hours of checking transfers, but each payment carries a fee. At the time of writing, Paystack's published local rates are:",
        ],
        list: [
          "Ghana (cedi): 1.95%. On a GH₵100 class, that's about GH₵1.95.",
          "Kenya (shilling): 2.9%. On a KSh1,000 class, about KSh29. Mobile money such as M-Pesa can be lower.",
          "South Africa (rand): 2.9% + R1. On a R150 class, about R5.35.",
          "Côte d'Ivoire (CFA franc): 3.2%. On a CFA 5,000 class, about CFA 160.",
        ],
      },
      {
        heading: "Decide who pays the fee",
        paragraphs: [
          "Depending on how your Paystack account is set up, either the student pays the fee on top or it comes out of what you receive. Either is fine. Just decide, and price with it in mind. Flowboc shows an estimate of the fee as you set each class price.",
        ],
      },
      {
        heading: "Review your prices every few months",
        paragraphs: [
          "Venue costs, transport and inflation move in every market. Look at your numbers each quarter. If classes are regularly full and you have a waitlist, that's your signal to raise prices or add another session.",
        ],
      },
    ],
  },
  {
    slug: "how-to-accept-mobile-money-for-classes",
    shortTitle: "Accepting M-Pesa & mobile money",
    title: "How to accept M-Pesa and mobile money for your classes",
    description:
      "How yoga, pilates and fitness instructors in Kenya, Ghana and Côte d'Ivoire can take mobile money payments for classes, and get paid out to a mobile money wallet.",
    published: "2026-12-14",
    updated: "2026-12-14",
    readMinutes: 5,
    image: {
      src: "/guides/mobile-money.jpg",
      alt: "A student on a yoga mat smiling at a payment confirmation on her phone",
    },
    answer:
      "Use a booking page connected to a payment provider such as Paystack. Students pick a class and pay at checkout with mobile money (such as M-Pesa in Kenya) or a card, without sending you screenshots. In Kenya, Ghana and Côte d'Ivoire you can also receive your payouts into a mobile money wallet in your own name instead of a bank account.",
    sections: [
      {
        heading: "Why not just share your till or phone number?",
        paragraphs: [
          "Plenty of instructors take bookings by sharing a till number or phone number, then matching incoming payments to names on a list. It works for a handful of students. With twenty, you're scrolling through messages to work out who paid, who sent the wrong amount, and who said they'd pay later and never did.",
          "When mobile money is part of checkout, the spot is only booked once it's paid, the payment is matched to the booking automatically, and you have a record of who's coming.",
        ],
      },
      {
        heading: "Which countries can use mobile money",
        paragraphs: [
          "Mobile money is widely used in Kenya (M-Pesa), Ghana and Côte d'Ivoire. Through Paystack, students there can pay with mobile money or a card. Which methods appear at checkout also depends on how your Paystack account is configured, so check your settings once you've connected.",
          "In Nigeria and South Africa, students mostly pay by card or bank payment instead.",
        ],
      },
      {
        heading: "Getting paid out to a mobile money wallet",
        paragraphs: [
          "With Flowboc, class payments settle into a payout account in your own name. In Kenya, Ghana and Côte d'Ivoire that can be a mobile money wallet rather than a bank account, which suits instructors who already run their business from their phone.",
          "When you add your payout details, check that the account name matches your profile name. In Ghana and Kenya the account name can be checked before you save it, which catches a mistyped number before money goes astray.",
        ],
      },
      {
        heading: "What it costs",
        paragraphs: [
          "Payment providers charge a fee per payment. At the time of writing, Paystack's published local rates are 2.9% in Kenya (mobile money such as M-Pesa can be lower), 1.95% in Ghana and 3.2% in Côte d'Ivoire. Flowboc doesn't take a cut of your class payments; you pay for the software through a subscription.",
        ],
      },
      {
        heading: "Make it easy for students to pay",
        paragraphs: ["A few habits help more students finish paying:"],
        list: [
          "Share one booking link everywhere: your WhatsApp status, Instagram bio and class group.",
          "Don't make students create an account. On Flowboc they enter a name and email and pay.",
          "Show the price in their currency, so there's no conversion surprise at checkout.",
          "Put your cancellation policy on every class before you take money.",
        ],
      },
    ],
  },
  {
    slug: "class-packs-vs-memberships",
    shortTitle: "Class packs vs memberships",
    title: "Class packs vs memberships: which should you sell?",
    description:
      "When to sell a 5- or 10-class pack, when a monthly membership makes more sense, and how to set expiry and cancellation rules for both, for yoga, pilates and fitness instructors.",
    published: "2026-12-14",
    updated: "2026-12-14",
    readMinutes: 6,
    image: {
      src: "/guides/packs-vs-memberships.jpg",
      alt: "A student practising in a sunlit home studio",
    },
    answer:
      "Sell class packs when students come irregularly or are still trying you out: they prepay a set number of classes at a lower per-class price, used within an expiry date. Sell a monthly membership when you have regulars who come every week: they pay one monthly price for unlimited classes. Many instructors offer both, with drop-ins for newcomers.",
    sections: [
      {
        heading: "What a class pack is",
        paragraphs: [
          "A class pack is a bundle of classes paid upfront, such as 5 or 10 classes, valid for a set period (for example 60 days). Each booking uses one class from the pack. The per-class price is lower than a drop-in, which rewards students for committing.",
          "Packs suit students who come once a week or less, whose schedule changes, or who are new to you. They're also easy to explain: you bought 10, you've used 4, you have 6 left.",
        ],
      },
      {
        heading: "What a membership is",
        paragraphs: [
          "A membership is a monthly price for unlimited classes. It suits regulars who come two or more times a week, because it gets cheaper per class the more they come, and it gives you predictable monthly income.",
          "The risk is the opposite case: a member who stops coming keeps paying until they notice. Be fair about that. A clear monthly renewal, rather than a charge they forget about, builds trust.",
        ],
      },
      {
        heading: "How to price them",
        paragraphs: ["Start from your drop-in price:"],
        list: [
          "A 5-class pack at roughly 10% off five drop-ins.",
          "A 10-class pack at roughly 15–20% off ten drop-ins.",
          "A monthly membership priced around what a student coming twice a week would pay with a 10-pack, so it's only the better deal for people who really come often.",
        ],
      },
      {
        heading: "Set expiry and cancellation rules up front",
        paragraphs: [
          "Packs need an expiry, or you end up owing classes indefinitely. Two to three months for a 10-class pack is common. Remind students before it runs out: Flowboc emails students whose pack is about to expire with classes left.",
          "Decide what happens on a late cancellation or a no-show. A common rule, and Flowboc's default, is that cancelling before the booking deadline returns the class to the pack, while a late cancel or no-show uses it. If you cancel the class yourself, the credit always goes back.",
        ],
      },
      {
        heading: "How students use them on Flowboc",
        paragraphs: [
          "Students buy a pack or membership from your passes page and pay in their local currency. When they book, they confirm their email with a 6-digit code and the class comes off their pack. There's no account to create. Class packs are available on every plan; monthly memberships are on Pro, renewed each month with a payment link sent by email.",
        ],
      },
    ],
  },
  {
    slug: "how-to-reduce-no-shows-for-classes",
    shortTitle: "Reducing no-shows",
    title: "How to reduce no-shows for your yoga and fitness classes",
    description:
      "Practical ways for independent instructors to cut no-shows and last-minute cancellations: take payment upfront, set a booking deadline and cancellation policy, send reminders and use a waitlist.",
    published: "2026-12-14",
    updated: "2026-12-14",
    readMinutes: 5,
    image: {
      src: "/guides/no-shows.jpg",
      alt: "Empty mats and cushions laid out by candlelight before a class",
    },
    answer:
      "Take payment when students book, so a spot is only theirs once it's paid. Write a clear cancellation policy and booking deadline on every class, send a reminder the day before, and keep a waitlist so a freed-up spot gets filled. Track attendance, and follow up with people who miss classes.",
    sections: [
      {
        heading: "Take payment when they book",
        paragraphs: [
          "The biggest single cause of no-shows is that booking costs nothing. \"I'll come\" on WhatsApp is a maybe. A paid booking is a commitment. Once students pay upfront, attendance usually rises and you're no longer holding spots for people who never intended to come.",
        ],
      },
      {
        heading: "Set a booking deadline and a cancellation policy",
        paragraphs: [
          "Decide how close to the start people can still book, and until when they can cancel for a refund or credit. Write it on every class so nobody is surprised:",
        ],
        list: [
          "Booking deadline: for example, up to 2 hours before class.",
          "Cancellation: for example, cancel up to 12 hours before for a credit; after that the class is used.",
          "Packs: a late cancel or no-show uses the class from the pack.",
        ],
      },
      {
        heading: "Send a reminder",
        paragraphs: [
          "People forget, especially for early-morning classes booked a week ago. A reminder the day before, with the time and place, prevents most honest no-shows. Flowboc sends a confirmation when someone books and a reminder email before class, automatically.",
        ],
      },
      {
        heading: "Use a waitlist",
        paragraphs: [
          "Even with good rules, some people cancel. A waitlist turns that into a filled spot instead of an empty mat. When a class is full, new students join the waitlist, and on Flowboc they're emailed when a spot opens up.",
        ],
      },
      {
        heading: "Track attendance and follow up",
        paragraphs: [
          "Mark who came to each class. Over a few weeks you'll see who misses often and which time slots suffer most. A short, friendly message to someone who's missed twice (\"we missed you on Tuesday, everything okay?\") brings many of them back, and tells you if a time slot no longer works.",
        ],
      },
    ],
  },
  {
    slug: "how-to-price-private-sessions-and-personal-training",
    shortTitle: "Pricing private sessions",
    title: "How to price private yoga sessions and personal training",
    description:
      "How independent yoga teachers and personal trainers across Africa can price 1:1 sessions, packages and home visits, in naira, cedi, shilling, rand or CFA.",
    published: "2026-12-14",
    updated: "2026-12-14",
    readMinutes: 5,
    image: {
      src: "/guides/private-sessions.jpg",
      alt: "A woman practising a standing pose alone in a sunlit studio",
    },
    answer:
      "Price a private session well above your group drop-in rate, commonly two to four times it, because the whole hour is built around one person and includes planning and travel. Add a travel charge for home visits, and sell packages of 5 or 10 sessions at a small discount so clients commit to regular training.",
    sections: [
      {
        heading: "Why private sessions cost more",
        paragraphs: [
          "In a group class, your hour is shared by everyone in the room. In a private session, one client gets all of it, plus the planning that goes into a programme built for them. Pricing a 1:1 close to a group rate means you earn far less per hour for more work.",
          "A useful starting point is two to four times your group drop-in price, then adjust for your experience, your speciality (prenatal, rehab, reformer, strength coaching) and your local market.",
        ],
      },
      {
        heading: "Account for travel",
        paragraphs: [
          "Home visits and office sessions cost you time and transport, and in Lagos, Nairobi or Johannesburg traffic that can double the hour. Either charge a travel fee by area, or set a higher price for sessions at the client's location than at your own space or online.",
        ],
      },
      {
        heading: "Sell packages, not single sessions",
        paragraphs: [
          "Results come from regular sessions, and so does a steady income. Offer packages of 5 or 10 sessions at a modest discount (around 10–15%), valid for a set period. Clients who prepay show up more consistently, and you can plan your week.",
        ],
      },
      {
        heading: "Small-group sessions in between",
        paragraphs: [
          "Some clients want personal attention but can't afford 1:1 prices every week. Semi-private sessions for two to four people, priced per person between your group and private rates, can earn you more per hour than either.",
        ],
      },
      {
        heading: "Taking bookings for 1:1 sessions",
        paragraphs: [
          "On Flowboc, a private session is a class with a capacity of one: clients see your available slots, book and pay upfront in their local currency, and get a reminder. Put your cancellation policy on each session, because a late cancellation of a 1:1 costs you the whole hour.",
        ],
      },
    ],
  },
  {
    slug: "comment-etre-paye-pour-ses-cours-en-ligne-en-cote-divoire",
    shortTitle: "Être payé en Côte d'Ivoire",
    lang: "fr",
    title: "Comment être payé pour ses cours de yoga et de fitness en ligne en Côte d'Ivoire",
    description:
      "Guide pour les professeurs de yoga, pilates et fitness indépendants à Abidjan et en Afrique de l'Ouest : paiement par carte ou mobile money en franc CFA, frais, versements et règles d'annulation.",
    published: "2026-12-14",
    updated: "2026-12-14",
    readMinutes: 5,
    image: {
      src: "/guides/abidjan-class.jpg",
      alt: "Une professeure de yoga guide un petit groupe dans un studio en plein air à Abidjan",
    },
    answer:
      "Utilisez une page de réservation reliée à un prestataire de paiement comme Paystack. Vos élèves choisissent un cours et paient en ligne en franc CFA, par carte ou mobile money, sans créer de compte. L'argent arrive sur un compte bancaire ou un portefeuille mobile money à votre nom. Comptez environ 3,2 % de frais par paiement.",
    sections: [
      {
        heading: "Pourquoi arrêter les paiements par transfert",
        paragraphs: [
          "Beaucoup de professeurs prennent encore les réservations sur WhatsApp : l'élève écrit, vous envoyez votre numéro, il envoie une capture du transfert, et vous l'ajoutez à une liste. Ça marche pour cinq élèves. À vingt, vous passez des heures à vérifier qui a payé et à relancer ceux qui ont promis de payer plus tard.",
          "Quand le paiement se fait au moment de la réservation, la place n'est réservée qu'une fois payée, et vous savez exactement qui vient.",
        ],
      },
      {
        heading: "Comment vos élèves peuvent payer",
        paragraphs: [
          "Via Paystack, les élèves en Côte d'Ivoire peuvent payer en franc CFA par carte ou par mobile money. Les moyens de paiement affichés dépendent aussi de la configuration de votre compte Paystack.",
          "Vos élèves ne devraient pas avoir à créer de compte pour vous payer. Chaque étape en plus entre « je veux ce cours » et « c'est payé » fait perdre des élèves, surtout sur mobile.",
        ],
      },
      {
        heading: "Où va l'argent",
        paragraphs: [
          "Avec Flowboc, chaque paiement est versé sur un compte à votre nom : un compte bancaire ou un portefeuille mobile money. Flowboc ne prend pas de commission sur vos cours ; vous payez le logiciel par un abonnement.",
        ],
      },
      {
        heading: "Combien ça coûte",
        paragraphs: [
          "Au moment de la rédaction, le tarif local publié par Paystack en Côte d'Ivoire est de 3,2 % par paiement. Sur un cours à 5 000 FCFA, cela fait environ 160 FCFA. Selon la configuration de votre compte, l'élève paie ces frais en plus ou ils sont déduits de ce que vous recevez : décidez-le et fixez vos prix en conséquence.",
        ],
      },
      {
        heading: "Fixez des règles claires avant d'encaisser",
        paragraphs: [
          "Une fois que vous encaissez à l'avance, les élèves poseront des questions sur les annulations. Décidez à l'avance et indiquez-le sur chaque cours :",
        ],
        list: [
          "Une date limite de réservation : jusqu'à combien de temps avant le cours on peut réserver.",
          "Une politique d'annulation : jusqu'à quand on peut annuler pour un remboursement ou un crédit.",
          "Une capacité maximale : pour ne jamais encaisser une place qui n'existe pas. Une liste d'attente récupère le surplus.",
        ],
      },
    ],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return guides.find((g) => g.slug === slug);
}
