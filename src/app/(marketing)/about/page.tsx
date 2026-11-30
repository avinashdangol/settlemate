import Link from "next/link";
import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description: "Why we're building SettleMate: clear, trustworthy guidance for foreigners building a life in Poland.",
};

export default function AboutPage() {
  return (
    <ContentPage
      title="About SettleMate"
      intro="SettleMate helps foreigners in Poland understand and manage everyday administration: residence permits, work, housing, healthcare and more, in a language they understand."
    >
      <h2>Why we exist</h2>
      <p>
        Moving to Poland means dealing with residence permits, PESEL, ZUS, NFZ, rental agreements and banking, often in a language you&apos;re still learning.
        Reliable information exists, but it is spread across many official websites and is not always easy to follow.
      </p>
      <p>
        SettleMate brings that information together, explains it in plain language, and gives you simple tools to keep track of your own progress.
      </p>
      <h2>What we believe</h2>
      <ul>
        <li>Information should be grounded in official sources, with links and a clear &quot;last reviewed&quot; date.</li>
        <li>General information is not legal advice. We say so clearly, and recommend professionals for complex cases.</li>
        <li>Your personal data and documents belong to you. We collect only what&apos;s useful and never share documents with AI without your consent.</li>
        <li>Everyone deserves guidance in their own language.</li>
      </ul>
      <h2>Where we are</h2>
      <p>We&apos;re starting in Warsaw and expanding across Poland. SettleMate is in early access and we&apos;re improving it with feedback from people who use it.</p>
      <div className="flex flex-wrap gap-3 pt-4">
        <Button asChild>
          <Link href="/register" className="!text-primary-foreground !no-underline">Create a free account</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/contact" className="!no-underline">Contact us</Link>
        </Button>
      </div>
    </ContentPage>
  );
}
