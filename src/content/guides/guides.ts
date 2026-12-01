import type { Guide } from "./types";
import { SOURCES as S } from "./sources";

const REVIEWED = "2026-12-01";

/**
 * SettleMate editorial guides (English). Keep statements general unless an
 * official source listed on the guide says it, and keep the sources current.
 */
export const GUIDES: Guide[] = [
  {
    slug: "first-weeks-in-warsaw",
    category: "everyday",
    title: "Your first weeks in Warsaw: a checklist",
    summary: "The order most newcomers tackle things in: address registration, PESEL, online access, health care, work and taxes.",
    reviewedOn: REVIEWED,
    readMinutes: 4,
    sections: [
      {
        heading: "Why the order matters",
        body: [
          "Many Polish services depend on each other. Registering your address can give you a PESEL number, a PESEL number makes it much easier to use online government services, and online access saves you trips to offices later.",
          "Nobody's situation is identical, so treat this as a starting point. Your employer, university or the office handling your case may ask for things in a different order.",
        ],
      },
      {
        heading: "A practical order",
        steps: [
          "Keep your passport, visa or residence document and your rental agreement together in one safe place, with copies.",
          "Register your address (zameldowanie) at the municipal office. Non-EU citizens have a short deadline, so plan this for your first days. See the guide on registering your address.",
          "Get a PESEL number. You usually receive one when you register your address for more than 30 days; if you can't register, you can apply for one separately.",
          "Set up a trusted profile (Profil Zaufany) or mObywatel so you can use government services online.",
          "If you are working, check with your employer that you are reported for health insurance, and find a GP (POZ) clinic near you.",
          "If you are applying for a residence permit, note every date and letter in your SettleMate case tracker so nothing gets missed.",
          "Open a bank account. Most employers and landlords expect payments by bank transfer.",
          "In the new year, check your annual tax return in Twój e-PIT.",
        ],
      },
      {
        heading: "Keep a paper trail",
        body: [
          "Keep every confirmation you receive: registration certificates, application receipts, letters from the office and payment confirmations. Upload copies to your private SettleMate documents so you can find them when an office asks.",
        ],
        note: "SettleMate never needs your passport or PESEL number. Don't type them into the assistant or into notes.",
      },
    ],
    sources: [S.meldunekForeigners, S.peselForeigners, S.trustedProfile],
    related: ["register-your-address", "get-a-pesel-number", "trusted-profile-and-mobywatel", "health-care-basics"],
  },
  {
    slug: "register-your-address",
    category: "government",
    title: "Registering your address (zameldowanie)",
    summary: "Who has to register, the 4-day deadline for non-EU citizens, what to bring to the office and what it costs.",
    reviewedOn: REVIEWED,
    readMinutes: 5,
    sections: [
      {
        heading: "Do you need to register?",
        body: [
          "According to gov.pl, if you live in Poland you must register for permanent or temporary residence. Temporary registration covers stays longer than 3 months; short stays such as a holiday do not need registration.",
        ],
      },
      {
        heading: "The deadline",
        body: [
          "If you are not an EU or EFTA citizen, gov.pl says you must register no later than the 4th day after you start living at the address. EU and EFTA citizens and their family members have 30 days.",
        ],
        note: "Four days is short. If you are moving into a new flat, ask your landlord in advance to sign the form (see below).",
      },
      {
        heading: "Where to go",
        body: [
          "Go to the municipal office (urząd gminy) for the area where you live. In Warsaw this is the office of your district (dzielnica). Most non-EU citizens cannot register online and must go in person; online registration is available to EU and EFTA citizens and their family members with a trusted profile or a qualified e-signature.",
        ],
      },
      {
        heading: "What to bring (non-EU citizens)",
        bullets: [
          "The completed registration form for permanent or temporary residence (you can download it from gov.pl or get it at the office).",
          "Your valid passport.",
          "Your residence document: for temporary registration, for example a visa, or another document listed on gov.pl if you are visa-free or waiting for a decision on a residence application; for permanent registration, for example a residence card.",
          "Proof of your right to live at the address, such as your rental agreement (umowa najmu).",
          "The owner or landlord's confirmation on the form that you live there. If you are not the owner, you may also need a document showing the landlord's right to the flat.",
        ],
      },
      {
        heading: "Cost and timing",
        bullets: [
          "Registering is free.",
          "A certificate of permanent registration is free the first time; a certificate of temporary registration costs 17 zł, and each additional certificate costs 17 zł.",
          "gov.pl says non-EU citizens are registered straight away once the office accepts the application.",
        ],
      },
      {
        heading: "PESEL",
        body: [
          "If you register for a stay of more than 30 days, the gov.pl PESEL page says you will get a PESEL number from the office. If you don't have a PESEL yet, go to the office in person. See the PESEL guide.",
        ],
      },
    ],
    sources: [S.meldunekForeigners, S.meldunekInfo, S.peselForeigners],
    related: ["get-a-pesel-number", "renting-a-flat"],
  },
  {
    slug: "get-a-pesel-number",
    category: "government",
    title: "Getting a PESEL number",
    summary: "How foreigners get a PESEL: automatically when registering an address, or by applying at any municipal office. Free of charge.",
    reviewedOn: REVIEWED,
    readMinutes: 3,
    sections: [
      {
        heading: "What PESEL is",
        body: [
          "PESEL is Poland's personal identification number. Employers, clinics, banks and online government services often ask for it.",
          "Treat your PESEL like a password: share it only with institutions that need it, and never post it online. SettleMate does not ask for it.",
        ],
      },
      {
        heading: "Route 1: when you register your address",
        body: ["gov.pl says you get a PESEL number from the office if you register your residence in Poland for a stay of more than 30 days."],
      },
      {
        heading: "Route 2: applying separately",
        body: [
          "If you cannot register your address but an office or institution needs your PESEL, you can apply for the number separately at any municipal office (urząd gminy), not only the one where you live.",
          "Most non-EU citizens must submit the application in person.",
        ],
        bullets: [
          "The PESEL application form, signed by hand.",
          "A document confirming your identity and the details on the form.",
          "The legal basis for needing a PESEL, i.e. why an institution needs it. The office may refuse an application that doesn't show this.",
        ],
      },
      {
        heading: "Cost and timing",
        bullets: [
          "The service is free.",
          "The official accepts the application on the spot. If there is a basis to give you a number, you receive a notification that it has been assigned.",
        ],
      },
    ],
    sources: [S.peselForeigners, S.meldunekForeigners],
    related: ["register-your-address", "trusted-profile-and-mobywatel"],
  },
  {
    slug: "trusted-profile-and-mobywatel",
    category: "government",
    title: "Trusted profile (Profil Zaufany) and mObywatel",
    summary: "The free online ID that lets you sign applications and log in to ZUS, the patient account and the tax office.",
    reviewedOn: REVIEWED,
    readMinutes: 3,
    sections: [
      {
        heading: "What a trusted profile is",
        body: [
          "Profil Zaufany is a free electronic identity. gov.pl says it lets you confirm who you are online and sign documents electronically, with the same legal effect as a handwritten signature.",
          "You can use it to log in to public services such as the ZUS online account (PUE/eZUS), the Internet Patient Account (IKP) and e-Urząd Skarbowy (the online tax office).",
        ],
      },
      {
        heading: "How to set it up",
        steps: [
          "Start the registration on the official gov.pl trusted profile page. Registration is free.",
          "If you need to confirm your identity in person, use the official finder to locate a confirmation point.",
          "Keep your login details private. Officials never need your password.",
        ],
        note: "You will usually need a PESEL number for a trusted profile. Get your PESEL first.",
      },
      {
        heading: "mObywatel",
        body: [
          "mObywatel is the government's app and online service. It is one of the ways to log in to government services, including Twój e-PIT.",
        ],
      },
    ],
    sources: [S.trustedProfile, S.trustedProfilePoints, S.mobywatel, S.twojEpit],
    related: ["get-a-pesel-number", "annual-tax-return-pit"],
  },
  {
    slug: "residence-permit-applications",
    category: "immigration",
    title: "Applying for a residence permit: the MOS online system",
    summary: "Residence applications are now filed online through MOS. What the portal covers and how to stay on top of your case.",
    reviewedOn: REVIEWED,
    readMinutes: 4,
    sections: [
      {
        heading: "Applications are online",
        body: [
          "The Office for Foreigners (UdSC) runs MOS (Moduł Obsługi Spraw), the online portal for residence applications. The UdSC website states that from 27 April 2026, applications for stay in Poland are accepted only through MOS.",
          "The portal is available in Polish, English, Ukrainian, Russian, Arabic, French and Vietnamese.",
        ],
      },
      {
        heading: "What MOS covers",
        bullets: [
          "Checking which residence options may fit your situation.",
          "Information and checklists for each procedure.",
          "Submitting the application online, and logging in to follow it.",
          "Procedures listed include the single work and residence permit, permits for studies, permanent residence, EU long-term resident status and residence cards.",
        ],
      },
      {
        heading: "Practical tips",
        steps: [
          "Read the checklist for your exact procedure on MOS before you start. Requirements differ between procedures.",
          "Prepare scans of every document the checklist asks for, in good quality.",
          "Save a copy of everything you submit and every confirmation you receive.",
          "Watch your email and the MOS account for messages. Offices set deadlines for missing documents or in-person appointments, such as giving fingerprints; missing one can delay or harm your case.",
          "Add your case to the SettleMate tracker and set reminders for every deadline and appointment.",
        ],
      },
      {
        heading: "Get advice for your own case",
        body: [
          "Immigration rules change and depend on your exact situation. For a decision about your case, rely on the office handling it, the official MOS information or a qualified adviser. SettleMate helps you stay organised; it doesn't decide cases or give legal advice.",
        ],
      },
    ],
    sources: [S.mos, S.udsc],
    related: ["first-weeks-in-warsaw", "working-in-poland-basics"],
  },
  {
    slug: "health-care-basics",
    category: "healthcare",
    title: "Health care basics: NFZ, your GP and emergencies",
    summary: "How public health insurance works for most newcomers, how to find a GP clinic and where to see your prescriptions.",
    reviewedOn: REVIEWED,
    readMinutes: 4,
    sections: [
      {
        heading: "Emergencies",
        body: ["In an emergency call 112, the European emergency number."],
      },
      {
        heading: "Public health insurance",
        body: [
          "Public health care in Poland is funded by the National Health Fund (NFZ). Most people are covered through health insurance contributions paid via ZUS. If you work, your employer or the company paying you normally reports you for insurance; ZUS publishes the rules on who is covered and how contributions are calculated.",
          "Your situation decides whether you are covered, for example your type of contract, whether you run a business, or whether you are a family member of an insured person. If you're unsure, ask your employer or ZUS.",
        ],
      },
      {
        heading: "Finding a GP (POZ) and other services",
        steps: [
          "Use the NFZ facility finder to find clinics near your home that have a contract with NFZ.",
          "Choose a GP clinic (POZ) and fill in its declaration form so it becomes your family doctor's practice.",
          "Ask the clinic what you need to bring. Most will ask for your PESEL and proof of insurance.",
        ],
      },
      {
        heading: "Internet Patient Account (IKP)",
        body: [
          "The Internet Patient Account (Internetowe Konto Pacjenta) shows e-prescriptions, referrals and your visit history. You can log in with a trusted profile or mObywatel.",
        ],
      },
    ],
    sources: [S.nfz, S.nfzFinder, S.ikp, S.zusHealth],
    related: ["trusted-profile-and-mobywatel", "working-in-poland-basics"],
  },
  {
    slug: "working-in-poland-basics",
    category: "jobs",
    title: "Working in Poland: contracts, ZUS and your right to work",
    summary: "The common contract types, why your residence document matters, and how to check your social insurance online.",
    reviewedOn: REVIEWED,
    readMinutes: 5,
    sections: [
      {
        heading: "Check your right to work first",
        body: [
          "Whether you may work, and for whom, depends on your citizenship and your residence document. Some permits are tied to a specific employer or job. Before you accept an offer or change jobs, check what your document allows using the official information on MOS or with the office that issued it.",
        ],
      },
      {
        heading: "Common types of contract",
        bullets: [
          "Umowa o pracę (employment contract): governed by the Labour Code, with paid leave, notice periods and employee protections.",
          "Umowa zlecenie (contract of mandate): a civil-law contract for services. Fewer employee rights than an employment contract.",
          "Umowa o dzieło (contract for a specific work): a civil-law contract for delivering a specific result.",
          "B2B: working as a business that invoices a client. You are responsible for your own taxes and contributions. See the guide on starting a business.",
        ],
        note: "Always get your contract in writing, in a language you understand, before you start work. Keep a signed copy.",
      },
      {
        heading: "ZUS and your contributions",
        body: [
          "Social and health insurance contributions are paid through ZUS. You can create a ZUS online account (eZUS/PUE) to check what has been reported for you.",
        ],
      },
      {
        heading: "Taxes",
        body: [
          "Employers usually take income tax advances from your salary and send you a PIT-11 summary after the year ends. You then file an annual return; see the tax guide.",
        ],
      },
    ],
    sources: [S.mos, S.ezus, S.zusHealth],
    related: ["annual-tax-return-pit", "starting-a-business", "residence-permit-applications"],
  },
  {
    slug: "annual-tax-return-pit",
    category: "government",
    title: "Your annual tax return (PIT) and Twój e-PIT",
    summary: "How the tax office's pre-filled return works and the ways to log in to check it.",
    reviewedOn: REVIEWED,
    readMinutes: 3,
    sections: [
      {
        heading: "What Twój e-PIT is",
        body: [
          "Twój e-PIT is a service in e-Urząd Skarbowy, the online tax office. The tax administration prepares a partly completed annual return from the data it holds. You can check it, accept it, change it (for example to add reliefs or deductions) and submit it.",
          "According to podatki.gov.pl it covers PIT-37, PIT-38, PIT-36, PIT-36L and PIT-28 returns.",
        ],
      },
      {
        heading: "How to log in",
        bullets: [
          "Through the gov.pl login: mObywatel, an e-ID card, online banking or a trusted profile.",
          "With your tax data: your PESEL or NIP and date of birth, plus amounts from your previous return and from one payer's information (for example the PIT-11 from your employer). This gives access only to Twój e-PIT.",
          "Through the e-Urząd Skarbowy mobile app.",
        ],
      },
      {
        heading: "Tips",
        steps: [
          "Wait for the PIT-11 forms from everyone who paid you, and compare them with the pre-filled return.",
          "Check the filing deadline for the year on podatki.gov.pl.",
          "If your situation is complicated (income from abroad, a business, several countries), consider a qualified tax adviser.",
        ],
      },
    ],
    sources: [S.twojEpit, S.pitBasics, S.eUrzad],
    related: ["trusted-profile-and-mobywatel", "working-in-poland-basics"],
  },
  {
    slug: "renting-a-flat",
    category: "housing",
    title: "Renting a flat in Warsaw",
    summary: "What to check before signing, what a good rental agreement includes, and the paperwork you'll need for registration.",
    reviewedOn: REVIEWED,
    readMinutes: 5,
    sections: [
      {
        heading: "Before you pay anything",
        steps: [
          "View the flat in person or by live video call. Be wary of anyone asking for a deposit before you have seen the flat or met the landlord.",
          "Ask who owns the flat. If you rent from someone who isn't the owner, ask to see their right to rent it out.",
          "Ask what the monthly cost includes: rent, the building administration fee (czynsz administracyjny), utilities, internet.",
        ],
      },
      {
        heading: "The rental agreement (umowa najmu)",
        bullets: [
          "Names of both parties, the address and the rental period.",
          "Rent, other fees, how and when to pay.",
          "The deposit (kaucja) amount and when it is returned.",
          "Notice period and how either side can end the agreement.",
          "A handover report (protokół zdawczo-odbiorczy) listing the flat's condition, furniture and meter readings, ideally with photos.",
        ],
        note: "Ask for the agreement in a language you understand, or a translation. Don't sign anything you don't understand.",
      },
      {
        heading: "Address registration",
        body: [
          "You will need your rental agreement and the landlord's signature on the registration form to register your address. Non-EU citizens must register within 4 days of moving in, so agree with the landlord before moving that they will sign it.",
        ],
      },
    ],
    sources: [S.meldunekForeigners],
    related: ["register-your-address", "opening-a-bank-account"],
  },
  {
    slug: "opening-a-bank-account",
    category: "banking",
    title: "Opening a bank account",
    summary: "Practical tips for choosing a bank and what you will usually be asked for.",
    reviewedOn: REVIEWED,
    readMinutes: 3,
    sections: [
      {
        heading: "Why it matters",
        body: ["Salaries, rent and most bills in Poland are paid by bank transfer, so an account is usually one of the first things newcomers set up."],
      },
      {
        heading: "What banks usually ask for",
        body: [
          "Each bank sets its own requirements for foreigners, and they change. Common requests are a passport, a residence document or visa, and sometimes a PESEL number or proof of address. Check the bank's own website or ask at a branch before you go.",
        ],
      },
      {
        heading: "Choosing an account",
        bullets: [
          "Compare monthly fees and the conditions for a free account.",
          "Check whether the app and customer support are available in a language you're comfortable with.",
          "Check fees for card payments and transfers in other currencies if you send money home.",
          "Online banking can also be used to log in to government services through the gov.pl login.",
        ],
        note: "This guide is practical advice from SettleMate, not an official source. Banks set their own rules.",
      },
    ],
    sources: [],
    related: ["first-weeks-in-warsaw"],
  },
  {
    slug: "exchange-a-foreign-driving-licence",
    category: "everyday",
    title: "Exchanging a foreign driving licence",
    summary: "Who can exchange a non-EU licence, where to apply in Warsaw, documents, the fee and how long it takes.",
    reviewedOn: REVIEWED,
    readMinutes: 4,
    sections: [
      {
        heading: "Do you need to exchange it?",
        bullets: [
          "A driving licence issued in an EU country is valid in Poland; you don't have to exchange it.",
          "A non-EU licence can be exchanged once you have lived in Poland for at least 185 days.",
          "An international driving permit cannot be exchanged.",
          "If your licence doesn't follow the Geneva or Vienna Convention model, you have to pass the theory part of the state driving test.",
        ],
      },
      {
        heading: "Where to apply",
        body: [
          "In Warsaw, apply at the district office (urząd dzielnicy) for your area. Elsewhere it is the county office (starostwo powiatowe) or the city office in cities with county rights. You can apply in person or by post.",
        ],
      },
      {
        heading: "Documents",
        bullets: [
          "The completed application form.",
          "A current photo.",
          "Your passport and residence document.",
          "Proof of your registered address, such as a registration certificate.",
          "A copy of your foreign driving licence.",
          "If your licence has expired: a medical certificate, and for some categories a psychological certificate.",
        ],
      },
      {
        heading: "Fee and timing",
        bullets: [
          "The fee is 100 zł for issuing the licence.",
          "The licence is issued within 9 working days after the office receives confirmation of your foreign licence data and your payment. gov.pl warns that confirming the data can take several weeks.",
          "If the exchange is refused, you can appeal within 14 days.",
        ],
      },
    ],
    sources: [S.drivingLicence],
    related: ["register-your-address"],
  },
  {
    slug: "starting-a-business",
    category: "business",
    title: "Starting a business as a foreigner",
    summary: "Where the official information lives, what to check about your status first, and the first registrations to expect.",
    reviewedOn: REVIEWED,
    readMinutes: 4,
    sections: [
      {
        heading: "Check whether you may register a business",
        body: [
          "The conditions for running a business in Poland differ for EU citizens and for citizens of other countries, and for non-EU citizens they depend on your residence status. biznes.gov.pl, the government's business portal, has a dedicated article on registering and running a business in Poland as a foreigner. Read it before you start.",
        ],
      },
      {
        heading: "Typical first steps",
        steps: [
          "Read the official information for foreigners on biznes.gov.pl and the business services on gov.pl.",
          "Decide on the legal form (for example a sole proprietorship or a company) and the tax form. A qualified accountant can help you choose.",
          "Register the business. Registration usually also covers the tax and ZUS registrations.",
          "Open a business bank account and set up invoicing and bookkeeping.",
          "Use the ZUS calculators to estimate your health contribution.",
        ],
      },
      {
        heading: "Get professional help",
        body: [
          "Taxes and contributions for businesses change often. Most foreign founders work with an accountant (biuro rachunkowe) from the start.",
        ],
      },
    ],
    sources: [S.biznes, S.bizStart, S.zusHealthCalculator],
    related: ["working-in-poland-basics", "annual-tax-return-pit"],
  },
  {
    slug: "learning-polish",
    category: "language",
    title: "Learning Polish: where to start",
    summary: "A realistic plan for your first months, and the words that come up at offices, clinics and work.",
    reviewedOn: REVIEWED,
    readMinutes: 3,
    sections: [
      {
        heading: "Start with what you need this month",
        body: [
          "You don't need perfect grammar to get things done. Learn the words you will meet at the office, the clinic and work first, then build from there.",
        ],
        bullets: [
          "Urząd: office. Wniosek: application. Formularz: form. Termin: deadline or appointment.",
          "Zameldowanie: address registration. Karta pobytu: residence card. Umowa: contract.",
          "Lekarz: doctor. Przychodnia: clinic. Recepta: prescription. Skierowanie: referral.",
          "Dzień dobry: good morning / hello. Dziękuję: thank you. Czy mówi Pan/Pani po angielsku?: Do you speak English?",
        ],
      },
      {
        heading: "Make it a habit",
        steps: [
          "Practise 15 to 20 minutes every day rather than once a week.",
          "Join a course: many universities, libraries and NGOs in Warsaw run Polish classes for foreigners.",
          "Use Polish in small, real situations: shops, cafés, public transport.",
          "Ask the SettleMate assistant to explain a letter or a word in your language. Don't paste personal numbers into it.",
        ],
        note: "This guide is practical advice from SettleMate, not an official source.",
      },
    ],
    sources: [],
    related: ["first-weeks-in-warsaw"],
  },
];
