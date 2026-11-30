import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { getMessages } from "@/lib/i18n/server";
import { socialLinks } from "@/config/site";

export async function SiteFooter() {
  const { m } = await getMessages();
  const columns = [
    {
      title: m.footer.product,
      links: [
        { href: "/#services", label: m.footer.services },
        { href: "/#how-it-works", label: m.footer.howItWorks },
        { href: "/pricing", label: m.footer.pricing },
      ],
    },
    {
      title: m.footer.company,
      links: [
        { href: "/about", label: m.footer.about },
        { href: "/contact", label: m.footer.contact },
      ],
    },
    {
      title: m.footer.legal,
      links: [
        { href: "/privacy", label: m.footer.privacy },
        { href: "/terms", label: m.footer.terms },
        { href: "/disclaimer", label: m.footer.disclaimer },
      ],
    },
  ];

  return (
    <footer className="border-t border-border bg-navy-50">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{m.common.tagline}</p>
            {socialLinks.length > 0 && (
              <div className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-navy-900">{m.footer.follow}</p>
                <ul className="mt-3 flex gap-3">
                  {socialLinks.map((s) => (
                    <li key={s.href}>
                      <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-sm text-muted-foreground hover:text-navy-900">
                        {s.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <p className="text-xs font-semibold uppercase tracking-wider text-navy-900">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-muted-foreground hover:text-navy-900">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} SettleMate. {m.footer.rights}</p>
          <p>{m.footer.notAdvice}</p>
        </div>
      </div>
    </footer>
  );
}
