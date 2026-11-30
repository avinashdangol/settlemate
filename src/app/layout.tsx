import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import { getMessages } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import { localeMeta } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/utils";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext", "cyrillic"], display: "swap" });
const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { m, locale } = await getMessages();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: m.meta.title, template: "%s · SettleMate" },
    description: m.meta.description,
    applicationName: "SettleMate",
    openGraph: {
      type: "website",
      siteName: "SettleMate",
      title: m.meta.title,
      description: m.meta.description,
      locale: localeMeta[locale].htmlLang,
      url: siteUrl("/"),
    },
    twitter: { card: "summary_large_image", title: m.meta.title, description: m.meta.description },
  };
}

export const viewport: Viewport = {
  themeColor: "#0f2a4f",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, m } = await getMessages();
  return (
    <html lang={localeMeta[locale].htmlLang} className={`${inter.variable} ${devanagari.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          {m.common.skipToContent}
        </a>
        <I18nProvider locale={locale} messages={m}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
