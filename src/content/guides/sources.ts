import type { GuideSource } from "./types";

/**
 * Official pages cited by the guides. Each URL was opened on the date given and
 * its content compared with what the guides say. Re-check them whenever a guide
 * is reviewed; replace or remove any link that moves or changes meaning.
 */
const CHECKED = "2026-12-01";
const gov = "Government of the Republic of Poland (gov.pl)";

export const SOURCES = {
  udsc: { name: "Office for Foreigners (Urząd do Spraw Cudzoziemców)", publisher: "Urząd do Spraw Cudzoziemców", url: "https://www.gov.pl/web/udsc", checkedOn: CHECKED },
  mos: { name: "MOS: online portal for residence applications", publisher: "Urząd do Spraw Cudzoziemców", url: "https://mos.cudzoziemcy.gov.pl/", checkedOn: CHECKED },
  meldunekForeigners: {
    name: "Register for permanent or temporary residence (for foreigners)",
    publisher: gov,
    url: "https://gov.pl/web/gov/zamelduj-sie-na-pobyt-staly-dla-cudzoziemcow",
    checkedOn: CHECKED,
  },
  meldunekInfo: { name: "Registration obligation: information", publisher: gov, url: "https://www.gov.pl/web/gov/obowiazek-meldunkowy", checkedOn: CHECKED },
  peselForeigners: { name: "Get a PESEL number: service for foreigners", publisher: gov, url: "https://www.gov.pl/web/gov/uzyskaj-numer-pesel-dla-cudzoziemcow", checkedOn: CHECKED },
  trustedProfile: { name: "Profil Zaufany (trusted profile)", publisher: gov, url: "https://www.gov.pl/web/profilzaufany", checkedOn: CHECKED },
  trustedProfilePoints: {
    name: "Find a trusted profile confirmation point",
    publisher: gov,
    url: "https://www.gov.pl/web/profilzaufany/znajdz-punkt-potwierdzajacy-placowke2",
    checkedOn: CHECKED,
  },
  mobywatel: { name: "mObywatel", publisher: gov, url: "https://www.mobywatel.gov.pl/mObywatel", checkedOn: CHECKED },
  drivingLicence: { name: "Exchange a foreign driving licence for a Polish one", publisher: gov, url: "https://www.gov.pl/web/gov/wymien-zagraniczne-prawo-jazdy-na-polskie", checkedOn: CHECKED },
  nfz: { name: "National Health Fund (NFZ): for patients", publisher: "Narodowy Fundusz Zdrowia", url: "https://www.nfz.gov.pl/dla-pacjenta/", checkedOn: CHECKED },
  nfzFinder: { name: "NFZ: where to get treatment (facility finder)", publisher: "Narodowy Fundusz Zdrowia", url: "https://gsl.nfz.gov.pl/GSL/", checkedOn: CHECKED },
  ikp: { name: "Internet Patient Account (IKP)", publisher: gov, url: "https://pacjent.gov.pl/internetowe-konto-pacjenta", checkedOn: CHECKED },
  zusHealth: {
    name: "ZUS: health insurance in Poland",
    publisher: "Zakład Ubezpieczeń Społecznych",
    url: "https://www.zus.pl/pracujacy/ubezpieczenie-zdrowotne-w-polsce/zasady-podlegania-ubezpieczeniu-zdrowotnemu",
    checkedOn: CHECKED,
  },
  ezus: { name: "ZUS eZUS (PUE) online account: register", publisher: "Zakład Ubezpieczeń Społecznych", url: "https://www.zus.pl/ezus/rejestracja?jezyk=pl", checkedOn: CHECKED },
  zusHealthCalculator: {
    name: "ZUS: health contribution calculator for businesses",
    publisher: "Zakład Ubezpieczeń Społecznych",
    url: "https://www.zus.pl/firmy/przedsiebiorco-przeczytaj-wazne/kalkulator-skladki-zdrowotnej",
    checkedOn: CHECKED,
  },
  twojEpit: { name: "Twój e-PIT: file your annual PIT online", publisher: "Ministry of Finance / KAS (podatki.gov.pl)", url: "https://podatki.gov.pl/twoj-e-pit-rozlicz-roczny-pit-online", checkedOn: CHECKED },
  pitBasics: { name: "PIT: basic information", publisher: "Ministry of Finance / KAS (podatki.gov.pl)", url: "https://podatki.gov.pl/podatki-osobiste/pit/informacje-podstawowe", checkedOn: CHECKED },
  eUrzad: { name: "e-Urząd Skarbowy (online tax office)", publisher: "Ministry of Finance / KAS (podatki.gov.pl)", url: "https://podatki.gov.pl/eurzad-skarbowy-zalatw-sprawy-podatkowe-online", checkedOn: CHECKED },
  bizStart: { name: "Starting a business: services for entrepreneurs", publisher: gov, url: "https://www.gov.pl/web/gov/uslugi-dla-przedsiebiorcy/#zakladanie-firmy", checkedOn: CHECKED },
  biznes: { name: "biznes.gov.pl: business portal", publisher: gov, url: "https://www.biznes.gov.pl", checkedOn: CHECKED },
} satisfies Record<string, GuideSource>;
