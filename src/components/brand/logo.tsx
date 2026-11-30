import Link from "next/link";
import { cn } from "@/lib/utils";

/** SettleMate mark: a roofline over a check — "home, sorted". */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="9" fill="var(--navy-800)" />
      <path d="M7.5 15.5 16 8.5l8.5 7" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m11.5 19.5 3.2 3.2 6-6.2" fill="none" stroke="var(--brand-green)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 rounded-md", className)} aria-label="SettleMate home">
      <LogoMark />
      <span className="text-lg font-bold tracking-tight text-navy-900">
        Settle<span className="text-brand-green">Mate</span>
      </span>
    </Link>
  );
}
