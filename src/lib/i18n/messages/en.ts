/**
 * English source strings. Every other locale must satisfy the `Messages` type,
 * so a missing key is a type error, not a blank on screen.
 */
export const en = {
  meta: {
    title: "SettleMate — Your life in Poland, made easier",
    description:
      "AI-powered guidance for foreigners in Poland: residence permits, work, housing, PESEL, ZUS, NFZ and everyday life. In English, Polish, Nepali, Hindi and Ukrainian.",
  },
  common: {
    tagline: "Your life in Poland, made easier.",
    loading: "Loading…",
    save: "Save",
    cancel: "Cancel",
    back: "Back",
    continue: "Continue",
    optional: "Optional",
    required: "Required",
    learnMore: "Learn more",
    comingSoon: "Coming soon",
    skipToContent: "Skip to content",
    language: "Language",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    close: "Close",
    englishOnlyNotice: "This page is currently available in English only. Translations are on the way.",
  },
  nav: {
    home: "Home",
    howItWorks: "How It Works",
    services: "Services",
    about: "About",
    pricing: "Pricing",
    login: "Log in",
    getStarted: "Get Started",
    dashboard: "Dashboard",
    signOut: "Sign out",
    mainNavigation: "Main navigation",
  },
  hero: {
    eyebrow: "Built for foreigners in Warsaw and across Poland",
    title: "Starting a life in Poland? We've got you covered.",
    subtitle: "Your AI-powered guide to immigration, work, housing and everyday life in Poland.",
    primaryCta: "Get Started — It's Free",
    secondaryCta: "Explore Services",
    trust1: "Free to start",
    trust2: "5 languages",
    trust3: "Links to official sources",
    visualAlt:
      "Illustration of the SettleMate app: a residence permit tracker, a settlement checklist and an assistant answer, over a Warsaw skyline.",
    mockCaseTitle: "Temporary Residence Permit",
    mockCaseStage: "Fingerprints completed",
    mockChecklistTitle: "First month in Poland",
    mockChecklist1: "Find out if you can get a PESEL",
    mockChecklist2: "Compare bank account options",
    mockChecklist3: "Review your employment contract",
    mockAssistantQ: "How do I check my TRC application?",
    mockAssistantA: "Here's what you can do, step by step, with links to the official voivodeship office pages…",
    mockSample: "Sample",
  },
  services: {
    title: "Everything you need to settle in, in one place",
    subtitle: "Clear, practical guidance on the topics foreigners ask about most.",
    items: {
      immigration: {
        title: "Immigration & Residence Permits",
        description: "Understand TRC (Karta Pobytu), permanent residence and visas, and track your own application.",
      },
      assistant: {
        title: "AI Settlement Assistant",
        description: "Ask questions in your language and get step-by-step answers with links to official sources.",
      },
      jobs: {
        title: "Jobs & Employment",
        description: "Work permits, contract types and your rights as an employee, explained simply.",
      },
      housing: {
        title: "Housing & Renting",
        description: "How renting works in Poland, what to check in a rental agreement and where to start looking.",
      },
      government: {
        title: "Government & ZUS",
        description: "PESEL, ZUS, tax offices and other administration, demystified.",
      },
      healthcare: {
        title: "Healthcare & NFZ",
        description: "How public health insurance works and how to find a doctor.",
      },
      banking: {
        title: "Banking & Finance",
        description: "Opening a bank account, everyday payments and understanding taxes.",
      },
      language: {
        title: "Polish Language",
        description: "Useful phrases for offices and daily life, plus ways to keep learning.",
      },
      business: {
        title: "Business & Entrepreneurship",
        description: "Starting and running a business in Poland as a foreigner.",
      },
    },
  },
  howItWorks: {
    title: "How it works",
    subtitle: "Four simple steps from arrival to feeling at home.",
    steps: {
      s1: { title: "Create your free account", description: "Sign up with your email in under a minute." },
      s2: {
        title: "Tell us about your situation",
        description: "Your city, your status and what you need help with. Only what's useful, nothing more.",
      },
      s3: {
        title: "Get personalized guidance",
        description: "Guides, checklists and an assistant tailored to your situation and language.",
      },
      s4: {
        title: "Track your settlement progress",
        description: "Keep your application stages, documents and reminders organised in one place.",
      },
    },
  },
  why: {
    title: "Why SettleMate",
    subtitle: "Polish administration is manageable once someone explains it clearly. That's our job.",
    points: {
      p1: {
        title: "Plain-language explanations",
        description: "We turn official procedures into simple steps, without the jargon.",
      },
      p2: {
        title: "Grounded in official sources",
        description: "We link to gov.pl, the Office for Foreigners (UdSC), ZUS and NFZ, and show when information was last reviewed.",
      },
      p3: {
        title: "Your progress, organised",
        description: "One place for your application stages, documents, deadlines and checklists.",
      },
      p4: {
        title: "Private by design",
        description: "Your documents are stored privately and never shared with AI without your explicit consent.",
      },
    },
    disclaimer:
      "SettleMate provides general information, not legal advice. For complex cases, we'll always suggest speaking with a qualified professional.",
  },
  languages: {
    title: "Available in your language",
    subtitle: "Use SettleMate in any of these languages. Switch at any time from the menu or your settings.",
  },
  pricing: {
    title: "Simple pricing",
    subtitle: "Start free. Paid plans are not available yet. We'll announce them before anything changes.",
    perMonth: "/ month",
    free: "Free",
    mostPopular: "Most useful",
    notAvailable: "Not available yet",
    startFree: "Start for free",
    seeAll: "See full pricing",
    plans: {
      free: {
        name: "Free",
        description: "For getting started.",
        features: ["Basic guides", "Limited AI questions", "Basic settlement checklist"],
      },
      plus: {
        name: "Plus",
        description: "For people with an active application.",
        features: ["More AI questions", "Immigration case tracking", "Personalised settlement plan"],
      },
      premium: {
        name: "Premium",
        description: "For managing everything in one place.",
        features: ["Higher AI limits", "Advanced reminders", "Document organisation", "Additional personalised features"],
      },
    },
  },
  faq: {
    title: "Frequently asked questions",
    items: {
      q1: {
        q: "Is SettleMate free?",
        a: "Yes. You can create an account and use the core features for free. Paid plans are not available yet; we'll announce them clearly before they launch.",
      },
      q2: {
        q: "Is SettleMate legal advice?",
        a: "No. SettleMate provides general information and organisational tools. It is not a law firm and not a government service. For complex or urgent situations, please consult a qualified immigration lawyer or adviser.",
      },
      q3: {
        q: "Where does your information come from?",
        a: "Our guides are based on official Polish government sources such as gov.pl, the Office for Foreigners (UdSC), voivodeship offices, ZUS and NFZ. Each guide shows when it was last reviewed and links to the original source.",
      },
      q4: {
        q: "Can SettleMate submit my application for me?",
        a: "No. SettleMate helps you understand the process and keep track of it. Applications are submitted by you, through the official channels.",
      },
      q5: {
        q: "How do you protect my data?",
        a: "Your data is stored in the EU with access restricted to your account. Documents are kept in private storage, and we never send them to an AI model without your explicit consent. You can export or delete your data at any time.",
      },
      q6: {
        q: "Which cities do you support?",
        a: "We're starting in Warsaw and expanding across Poland. Most national procedures apply everywhere, and we note when something depends on your voivodeship.",
      },
    },
  },
  cta: {
    title: "Ready to make life in Poland easier?",
    subtitle: "Create your free account and get guidance tailored to your situation.",
    button: "Create free account",
  },
  footer: {
    product: "Product",
    company: "Company",
    legal: "Legal",
    about: "About",
    contact: "Contact",
    privacy: "Privacy Policy",
    terms: "Terms of Service",
    disclaimer: "Disclaimer",
    pricing: "Pricing",
    services: "Services",
    howItWorks: "How It Works",
    follow: "Follow us",
    rights: "All rights reserved.",
    notAdvice: "SettleMate is not a government service and does not provide legal advice.",
  },
  auth: {
    email: "Email",
    password: "Password",
    confirmPassword: "Confirm password",
    fullName: "Full name",
    fullNameHint: "How should we address you?",
    passwordHint: "At least 8 characters, with a letter and a number.",
    orContinueWith: "or",
    google: "Continue with Google",
    googleNotConfigured: "Google sign-in is not configured yet.",
    notConfigured:
      "Authentication is not connected yet. The site owner needs to add Supabase credentials before accounts can be created.",
    login: {
      title: "Welcome back",
      subtitle: "Log in to continue to your dashboard.",
      submit: "Log in",
      forgot: "Forgot password?",
      noAccount: "Don't have an account?",
      register: "Create one",
    },
    register: {
      title: "Create your free account",
      subtitle: "Get personalised guidance for your life in Poland.",
      submit: "Create account",
      consent: "I agree to the {terms} and have read the {privacy}.",
      haveAccount: "Already have an account?",
      login: "Log in",
    },
    forgot: {
      title: "Reset your password",
      subtitle: "Enter your email and we'll send you a link to reset your password.",
      submit: "Send reset link",
      sent: "If an account exists for that email, a reset link is on its way. Check your inbox.",
      backToLogin: "Back to log in",
    },
    reset: {
      title: "Choose a new password",
      subtitle: "Enter a new password for your account.",
      submit: "Update password",
      success: "Your password has been updated.",
      invalidLink: "This reset link is invalid or has expired. Please request a new one.",
    },
    verify: {
      title: "Check your email",
      subtitle: "We've sent a verification link to {email}. Click it to activate your account.",
      subtitleNoEmail: "We've sent you a verification link. Click it to activate your account.",
      resend: "Resend verification email",
      resent: "A new verification email has been sent.",
      verified: "Your email is verified. You can now continue.",
      failed: "We couldn't verify your email. The link may have expired. Request a new one below.",
      goToDashboard: "Go to dashboard",
    },
    errors: {
      invalidEmail: "Enter a valid email address.",
      passwordTooShort: "Password must be at least 8 characters.",
      passwordWeak: "Password must contain at least one letter and one number.",
      passwordsDontMatch: "Passwords don't match.",
      nameRequired: "Enter your name.",
      consentRequired: "You need to accept the terms to continue.",
      invalidCredentials: "Incorrect email or password.",
      emailNotConfirmed: "Please verify your email before logging in.",
      rateLimited: "Too many attempts. Please wait a moment and try again.",
      generic: "Something went wrong. Please try again.",
      userExists: "An account with this email may already exist. Try logging in.",
    },
  },
  dashboard: {
    welcome: "Welcome, {name}",
    welcomeNoName: "Welcome to SettleMate",
    phaseNote: "Your personalised dashboard is being set up.",
  },
  notFound: {
    title: "Page not found",
    description: "The page you're looking for doesn't exist or has moved.",
    home: "Back to home",
  },
  error: {
    title: "Something went wrong",
    description: "An unexpected error occurred. Please try again.",
    retry: "Try again",
  },
};

type DeepStringify<T> = T extends string
  ? string
  : T extends readonly string[]
    ? string[]
    : { [K in keyof T]: DeepStringify<T[K]> };

export type Messages = DeepStringify<typeof en>;
