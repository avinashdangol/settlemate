import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";

export const metadata: Metadata = { title: "Terms of Service", description: "The terms for using SettleMate." };

export default function TermsPage() {
  return (
    <ContentPage title="Terms of Service" updated="30 November 2026" draftNotice>
      <h2>1. The service</h2>
      <p>
        SettleMate is an information and organisation platform for foreigners living in Poland. It includes guides, checklists, a case tracker, document
        storage and an AI assistant. See the <a href="/disclaimer">Disclaimer</a>: SettleMate does not provide legal advice.
      </p>
      <h2>2. Your account</h2>
      <ul>
        <li>You must provide a valid email address and keep your password secure.</li>
        <li>You are responsible for the information and documents you add.</li>
        <li>One person per account. You must be at least 16 years old to create an account.</li>
      </ul>
      <h2>3. Acceptable use</h2>
      <ul>
        <li>Don&apos;t upload content you don&apos;t have the right to store, or anything unlawful.</li>
        <li>Don&apos;t attempt to access other users&apos; data, overload the service, or bypass usage limits.</li>
        <li>Don&apos;t use the AI assistant to produce fraudulent documents or mislead authorities.</li>
      </ul>
      <h2>4. Plans and pricing</h2>
      <p>The core service is currently free. Paid plans are not yet available. We will publish prices and terms before any paid plan launches.</p>
      <h2>5. Availability</h2>
      <p>We work to keep SettleMate available and accurate but provide it &quot;as is&quot; during early access, without guarantees of uninterrupted availability.</p>
      <h2>6. Ending your account</h2>
      <p>You can delete your account at any time from your settings. We may suspend accounts that break these terms.</p>
      <h2>7. Changes</h2>
      <p>We may update these terms. We&apos;ll tell you about significant changes before they take effect.</p>
    </ContentPage>
  );
}
