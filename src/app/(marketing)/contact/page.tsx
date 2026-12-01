import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";
import { ContactForm } from "@/components/site/contact-form";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with the SettleMate team." };

export default function ContactPage() {
  return (
    <ContentPage
      title="Contact us"
      intro="Questions, feedback, or spotted something that looks wrong? Send us a message. We can't give legal advice about individual cases, but we read everything."
    >
      <div className="rounded-2xl border border-border bg-white p-6 shadow-soft sm:p-8">
        <ContactForm />
      </div>
    </ContentPage>
  );
}
