import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";

export const metadata: Metadata = { title: "Privacy Policy", description: "How SettleMate collects, uses and protects your personal data." };

export default function PrivacyPage() {
  return (
    <ContentPage title="Privacy Policy" updated="30 November 2026" draftNotice>
      <p>
        This policy explains what personal data SettleMate processes, why, and the rights you have under the EU General Data Protection Regulation (GDPR).
      </p>
      <h2>Data we collect</h2>
      <ul>
        <li><strong>Account data:</strong> your email address, name and password (stored as a secure hash by our authentication provider).</li>
        <li><strong>Profile data you choose to give us:</strong> preferred language, city, nationality, current situation, immigration status category and the topics you need help with. These fields are optional where possible.</li>
        <li><strong>Information you enter:</strong> immigration case details, checklists, reminders and notes.</li>
        <li><strong>Documents you upload:</strong> stored in private storage that only your account can access.</li>
        <li><strong>AI assistant conversations:</strong> the questions you ask and the answers you receive.</li>
        <li><strong>Technical data:</strong> basic logs needed to run and secure the service (for example IP address for rate limiting).</li>
      </ul>
      <p>
        We do not ask for passport numbers, PESEL numbers or similar identifiers in forms. Please avoid entering them in free-text notes or AI questions.
      </p>
      <h2>Why we use it</h2>
      <ul>
        <li>To provide the service you signed up for (contract).</li>
        <li>To keep the service secure and prevent abuse (legitimate interest).</li>
        <li>To process documents with AI, only when you have given explicit consent, which you can withdraw at any time (consent).</li>
      </ul>
      <h2>AI processing</h2>
      <p>
        Your assistant questions are sent to our AI provider to generate answers. Uploaded documents are never sent to an AI model unless you explicitly
        enable that in your settings.
      </p>
      <h2>Where your data is stored</h2>
      <p>
        Data is stored with our infrastructure providers (database, authentication and file storage) in the European Union where available. Access is
        restricted so that each user can only access their own records.
      </p>
      <h2>Your rights</h2>
      <ul>
        <li>Access and export your data from your account settings.</li>
        <li>Correct your profile information at any time.</li>
        <li>Delete your account and associated data.</li>
        <li>Withdraw consent for AI document processing.</li>
        <li>Lodge a complaint with the Polish supervisory authority (Prezes Urzędu Ochrony Danych Osobowych, UODO).</li>
      </ul>
      <h2>Retention</h2>
      <p>
        We keep your data while your account is active. When you delete your account, your personal data and documents are deleted, except where we are
        legally required to keep limited records.
      </p>
      <h2>Contact</h2>
      <p>
        For privacy questions, use the <a href="/contact">contact form</a>.
      </p>
    </ContentPage>
  );
}
