import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";

// Private area: never indexed.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1 bg-navy-50">
        {children}
      </main>
    </>
  );
}
