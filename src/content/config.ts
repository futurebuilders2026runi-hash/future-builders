export const locales = ["he", "en"] as const;

export type Locale = (typeof locales)[number];

/** Hebrew is the primary site; English is the secondary translation. */
export const defaultLocale: Locale = "he";

export const dirFor = (locale: Locale): "ltr" | "rtl" =>
  locale === "he" ? "rtl" : "ltr";

export const isLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

/**
 * Contact + social details. Update these once the club's accounts are live —
 * every link in the site reads from here.
 */
export const contact = {
  email: "futurebuilders@post.runi.ac.il",
  whatsapp: "https://wa.me/972587878676",
  linkedin: "https://www.linkedin.com/",
  instagram: "https://www.instagram.com/future.builders.runi/",
  siteUrl: "https://www.future-builders.club",
};

export type ClubPartner = {
  id: string;
  /** Initials shown in place of a photo or logo. */
  monogram: string;
  name: Record<Locale, string>;
  eyebrow: Record<Locale, string>;
  role: Record<Locale, string>;
  description: Record<Locale, string>;
  resourceName: string;
  url: string;
  cta: Record<Locale, string>;
  /**
   * A members-only benefit. Kept as structured data so a future
   * "Community benefits" area can list every partner that has one.
   */
  perk?: { value: string; label: Record<Locale, string>; code?: string };
  guestNote?: Record<Locale, string>;
};

// Partnerships announced with the club's explicit authorization. Newsletter
// details checked against LernerPython; the future visit has no scheduled date.
export const partners: ClubPartner[] = [
  {
    id: "reuven-lerner",
    monogram: "RL",
    name: { he: "ראובן לרנר", en: "Reuven Lerner" },
    eyebrow: { he: "שותף לקהילה · אורח בהמשך", en: "COMMUNITY PARTNER · FUTURE GUEST" },
    role: { he: "מדריך Python ומחבר ספרים", en: "Python trainer and author" },
    description: {
      he: "ניוזלטר שבועי עם הסברים ודוגמאות לכתיבת Python ברורה ויעילה. נשלח בכל יום שני, באנגלית.",
      en: "A weekly newsletter with explanations and examples for writing clear, effective Python. Sent every Monday, in English.",
    },
    resourceName: "Better Developers",
    url: "https://lernerpython.com/become-a-better-developer/",
    cta: { he: "לניוזלטר של ראובן", en: "Read Reuven's newsletter" },
    guestNote: {
      he: "ראובן יתארח בהמשך באחד ממפגשי המועדון. פרטים על המפגש יפורסמו בהמשך.",
      en: "Reuven will join us at a future club session. Session details will be announced later.",
    },
  },
  {
    id: "itay-hacmon",
    monogram: "IH",
    name: { he: "איתי חכמון", en: "Itay Hacmon" },
    eyebrow: { he: "שותף לקהילה · הטבה לחברי הקהילה", en: "COMMUNITY PARTNER · MEMBER BENEFIT" },
    role: {
      he: "מייסד Impact with AI. מומחה לבניית מערכות AI ואוטומציות, מרצה ומלווה חברות בהטמעת פתרונות AI מתקדמים.",
      en: "Founder of Impact with AI. An expert in building AI systems and automations, a lecturer, and an advisor helping companies adopt advanced AI solutions.",
    },
    description: {
      he: "במסגרת שיתוף הפעולה עם Future Builders, חברי הקהילה נהנים מהנחה בלעדית של 30% לסדנת Claude Code המעשית של איתי.",
      en: "As part of the partnership with Future Builders, community members get an exclusive 30% discount on Itay's hands-on Claude Code workshop.",
    },
    resourceName: "Impact with AI",
    url: "https://impact-with.ai/he/claude-code-workshop",
    cta: { he: "לסדנה ולהטבה", en: "To the workshop & discount" },
    perk: {
      value: "30%",
      label: { he: "הנחה לסדנת Claude Code", en: "off the Claude Code workshop" },
      code: "future-builders30",
    },
  },
];

export type CompanyPartner = {
  id: string;
  name: string;
  logo?: string;
  url?: string;
  /** Optical width within a shared, fixed-height logo area. */
  logoWidth?: number;
};

/** Add another company and its official asset here to extend the logo grid. */
export const companyPartners: CompanyPartner[] = [
  { id: "wix", name: "Wix", logo: "/partners/wix.svg", url: "https://www.wix.com/", logoWidth: 88 },
  { id: "base44", name: "Base44", logo: "/partners/base44.svg", url: "https://base44.com/", logoWidth: 140 },
  // Keep the supplied name until the company's official website is identified.
  { id: "window", name: "Window" },
  { id: "genesis", name: "Genesis", logo: "/partners/genesis.svg", url: "https://genesis-accelerator.com/", logoWidth: 140 },
  { id: "claude", name: "Claude (Anthropic)", logo: "/partners/claude.svg", url: "https://claude.com/", logoWidth: 145 },
  { id: "nvidia", name: "NVIDIA", logo: "/partners/nvidia.svg", url: "https://www.nvidia.com/", logoWidth: 145 },
];

/**
 * Student projects. Empty until the first cohort ships — the Projects section
 * renders a "coming soon" state while there is nothing here.
 */
export type Project = {
  slug: string;
  name: string;
  summary: string;
  team: string[];
  stack: string[];
  model?: string;
  image?: string;
  demoUrl?: string;
  repoUrl?: string;
  siteUrl?: string;
};

export const projects: Project[] = [];

/**
 * Headshots for the people running the club, keyed by the `key` used in the
 * dictionaries. Drop the files in /public/team and point at them here — while a
 * key is missing the card falls back to the person's initials.
 *
 *   leadPhotos = { lia: "/team/lia.jpg", shoham: "/team/shoham.jpg" }
 */
export const leadPhotos: Record<string, string> = {
  lia: "/team/lia.jpg",
  shoham: "/team/shoham.jpg",
};

/** Optional LinkedIn profiles for the same people, same keys. */
export const leadLinks: Record<string, string> = {};

/**
 * Community photos (paths inside /public). While empty, the Community section
 * shows labelled placeholder tiles instead of a photo collage.
 */
export const communityPhotos: { src: string; alt: string }[] = [];

/**
 * Speakers and mentors. The Speakers section is hidden entirely while empty.
 */
export type Speaker = {
  name: string;
  role: string;
  company: string;
  session: string;
  photo?: string;
  tracks: ("ai" | "engineering" | "product" | "entrepreneurship")[];
};

export const speakers: Speaker[] = [];

/**
 * Future of AI 2026 conference page (/[lang]/future-of-ai). The registration
 * URL carries the community discount code — keep the query string intact.
 */
export const conference = {
  date: "2026-10-21",
  path: "/future-of-ai",
  image: "/events/future-of-ai-2026.jpg",
  /** 1200×630 link-preview image (WhatsApp, LinkedIn, X…). */
  ogImage: "/events/future-of-ai-og.jpg",
  registerUrl: "https://events.lynx.co/future-of-ai/?coupon_code=FB_AI_CLUB",
};

/**
 * Event records, including past/undated entries retained for future reuse.
 * Text for each key lives in the dictionaries under `events.items`.
 */
export type ClubEvent = {
  key: "future-of-ai" | "stripe-community" | "base44-workshop" | "claude-workshop";
  image?: string;
  /** Confirmed event date in Israel, YYYY-MM-DD. */
  date?: string;
  /** Show an announced event before its date is confirmed. */
  announced?: boolean;
  /** Internal page (prefixed with the locale) … */
  path?: string;
  /** … or an external site, opened in a new tab. */
  url?: string;
  /** Which side of the image to keep when a tall card crops it. Default: center. */
  focus?: "left" | "right";
  /** Square posters with text everywhere: show the whole image instead of cropping. */
  poster?: boolean;
};

export const claudeWorkshop = {
  date: "2027-01-03",
  url: "https://luma.com/claude-p33h",
  image: "/events/claude-workshop.png",
};

export const clubEvents: ClubEvent[] = [
  { key: "base44-workshop", date: "2026-12-23", image: "/events/base44-workshop.jpg", path: "/base44-workshop", poster: true },
  { key: "claude-workshop", ...claudeWorkshop, poster: true },
  { key: "future-of-ai", date: conference.date, image: conference.ogImage, path: conference.path },
  { key: "stripe-community", image: "/events/stripe-community-tlv.jpg", url: "https://www.stripecommunity.com/", focus: "left" },
];

/**
 * Club applications. While false, /apply shows a "registration opens soon"
 * notice instead of the form and /api/apply rejects submissions. Set to true
 * when registration opens (end of February 2027).
 */
export const clubApplicationsOpen = false;

export const workshopRegistrationOpen = false;

export type LearningResource = {
  id: string;
  /** Anchor on the AI Radar page, linked from the home page community list. */
  anchor: string;
  url: string;
  /** Who publishes it, shown in small type on the home page row. */
  source: string;
  /** Publisher's logo, shown beside the title on the home page and in the hub. */
  logo?: string;
  eyebrow: Record<Locale, string>;
  title: string;
  subtitle: Record<Locale, string>;
  intro: Record<Locale, string>;
  syllabus: { title: Record<Locale, string>; body: Record<Locale, string> }[];
  tip: { title: Record<Locale, string>; body: Record<Locale, string> };
  courseCta: Record<Locale, string>;
  videos: { url: string; image: string; label: Record<Locale, string>; title: Record<Locale, string>; meta: string }[];
  /** The row shown on the home page, directly above `homeBefore`'s partner row. */
  home: {
    badge: Record<Locale, string>;
    name: Record<Locale, string>;
    role: Record<Locale, string>;
    description: Record<Locale, string>;
    cta: Record<Locale, string>;
  };
  homeBefore: string;
};

/**
 * Learning resources featured in the AI Radar knowledge hub. Thumbnails are the
 * lectures' own YouTube thumbnails, saved locally in /public/knowledge.
 */
export const learningResources: LearningResource[] = [
  {
    id: "stanford-cs329z",
    anchor: "stanford-cs329z",
    url: "https://cs329z.stanford.edu/",
    source: "Stanford University",
    logo: "/knowledge/stanford-seal.png",
    eyebrow: {
      he: "קורס חינמי · אוניברסיטת סטנפורד · סתיו 2026",
      en: "Free course · Stanford University · Fall 2026",
    },
    title: "CS329Z: Engineering AI Agents",
    subtitle: {
      he: "הקורס של סטנפורד לבניית סוכני AI, פתוח עכשיו לצפייה בחינם",
      en: "Stanford's course on building AI agents, now free to watch",
    },
    intro: {
      he: "קורס לתארים מתקדמים בהנחיית Diyi Yang, Michael Ryan ו-John Yang, הזמין עכשיו לכולם: 19 הרצאות מוקלטות, 17 מצגות וחומרי קריאה עדכניים. הקורס מתחיל ביסודות של בניית סוכן מאפס ומגיע עד לפירוק הארכיטקטורה של Claude Code.",
      en: "A graduate course taught by Diyi Yang, Michael Ryan and John Yang, now open to everyone: 19 recorded lectures, 17 slide decks and up-to-date readings. It goes from the basics of building an agent from scratch all the way to taking apart the architecture of Claude Code.",
    },
    syllabus: [
      {
        title: { he: "יסודות ותשתית", en: "Foundations & infrastructure" },
        body: {
          he: "האנטומיה של סוכן, עקרונות LLM למפתחים (Decoding, Context Engineering ו-Structured I/O), בניית RAG מקצה לקצה וחיבור לכלים דרך Function Calling ו-MCP.",
          en: "The anatomy of an agent, LLM principles for developers (decoding, context engineering and structured I/O), end-to-end RAG, and connecting tools through function calling and MCP.",
        },
      },
      {
        title: { he: "ארכיטקטורה ובניית סוכנים", en: "Architecture & building agents" },
        body: {
          he: "הדגמות מעשיות ב-DSPy וב-LangGraph, תבניות עבודה כמו ReAct ו-CodeAct, ניהול Context, ארכיטקטורות זיכרון, תיאום מערכות Multi-Agent (כולל A2A) ואופטימיזציה של פרומפטים ומשקולות.",
          en: "Hands-on demos in DSPy and LangGraph, patterns such as ReAct and CodeAct, context management, memory architectures, multi-agent coordination (including A2A), and prompt and weight optimization.",
        },
      },
      {
        title: { he: "דאטה, הערכה ואבטחה", en: "Data, evals & security" },
        body: {
          he: "איסוף דאטה מ-Traces, תכנון בנצ'מרקים, LLM-as-Judge וההטיות שבמדידה, והרצאה ייעודית על אבטחת סוכנים: Prompt Injection, Sandboxing ו-Guardrails.",
          en: "Collecting data from traces, designing benchmarks, LLM-as-judge and measurement bias, plus a dedicated lecture on agent security: prompt injection, sandboxing and guardrails.",
        },
      },
      {
        title: { he: "הרצאות אורח", en: "Guest lectures" },
        body: {
          he: "היוצרים של Terminal-Bench ו-SWE-bench מסבירים איך מעריכים סוכנים בעולם האמיתי, ושיחה פתוחה עם Andrew Ng.",
          en: "The creators of Terminal-Bench and SWE-bench on evaluating agents in the real world, and an open conversation with Andrew Ng.",
        },
      },
      {
        title: { he: "סוכני קוד וסוכנים יוזמים", en: "Coding & proactive agents" },
        body: {
          he: "פירוק הארכיטקטורה של Claude Code, SWE-agent ו-OpenHands, ודיון ב-Proactive Agents: מתי סוכן אישי צריך ליזום פעולה במקום לחכות לבקשה.",
          en: "Taking apart Claude Code, SWE-agent and OpenHands, and a discussion of proactive agents: when should a personal agent act on its own instead of waiting to be asked?",
        },
      },
    ],
    tip: {
      title: { he: "מאיפה להתחיל?", en: "Where to start?" },
      body: {
        he: "רוצים להבין את התחום בצורה רוחבית, בלי לכתוב קוד? התחילו מהרצאת המבוא ועברו ישר להרצאות על סוכני קוד ועל סוכנים יוזמים.",
        en: "Want a broad understanding of the field without writing code? Start with the intro lecture, then jump straight to the lectures on coding agents and proactive agents.",
      },
    },
    courseCta: {
      he: "לאתר הקורס: כל ההקלטות, המצגות וחומרי הקריאה",
      en: "Course website: all recordings, slides and readings",
    },
    videos: [
      {
        url: "https://youtu.be/DGI4vucR71w",
        image: "/knowledge/cs329z-lecture-1.jpg",
        label: { he: "הרצאת המבוא", en: "Intro lecture" },
        title: { he: "מה הם סוכני AI?", en: "What are AI agents?" },
        meta: "Lecture 1 · Diyi Yang",
      },
      {
        url: "https://youtu.be/kx6314HoVPI",
        image: "/knowledge/cs329z-coding-agents.jpg",
        label: { he: "סוכני קוד", en: "Coding agents" },
        title: { he: "איך עובדים Claude Code ו-SWE-agent", en: "How Claude Code and SWE-agent work" },
        meta: "Lecture 15 · John Yang",
      },
      {
        url: "https://youtu.be/qGPH0rxoBwE",
        image: "/knowledge/cs329z-proactive-agents.jpg",
        label: { he: "סוכנים יוזמים", en: "Proactive agents" },
        title: { he: "מתי סוכן צריך ליזום בעצמו?", en: "When should AI act on its own?" },
        meta: "Lecture 16 · Diyi Yang",
      },
    ],
    home: {
      badge: { he: "חדש במרכז הידע", en: "New in the knowledge hub" },
      name: { he: "קורס חינמי מסטנפורד", en: "A free Stanford course" },
      // Shown after the course title, which is rendered as its own LTR segment.
      role: { he: "19 הרצאות מוקלטות", en: "19 recorded lectures" },
      description: {
        he: "הקורס של סטנפורד לבניית סוכני AI פתוח עכשיו לצפייה בחינם, מהיסודות ועד לפירוק הארכיטקטורה של Claude Code. ריכזנו במרכז הידע את הסילבוס, נקודת התחלה מומלצת וההרצאות שכדאי לראות.",
        en: "Stanford's course on building AI agents is now free to watch, from the basics to taking apart Claude Code. Our knowledge hub has the syllabus, a recommended starting point and the lectures worth watching.",
      },
      cta: { he: "לקורס במרכז הידע", en: "See it in the knowledge hub" },
    },
    homeBefore: "itay-hacmon",
  },
];
