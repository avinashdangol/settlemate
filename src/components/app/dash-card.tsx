import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { isReady } from "@/config/app-nav";
import { cn } from "@/lib/utils";

export function DashCard({
  title,
  icon,
  children,
  featured,
  testId,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  featured?: boolean;
  testId?: string;
}) {
  return (
    <section data-testid={testId} className="flex flex-col rounded-2xl border border-border bg-white p-6 shadow-soft">
      <div className="mb-4 flex items-center gap-3">
        <span className={cn("grid size-10 place-items-center rounded-xl", featured ? "bg-primary text-primary-foreground" : "bg-navy-100 text-navy-800")}>{icon}</span>
        <h2 className="text-base font-semibold">{title}</h2>
      </div>
      <div className="flex flex-1 flex-col">{children}</div>
    </section>
  );
}

/** Card call-to-action. Renders a real link only when the target page exists. */
export function CardLink({ href, label, fallback }: { href: string; label: string; fallback: string }) {
  if (!isReady(href)) {
    return <p className="mt-auto pt-5 text-xs text-muted-foreground">{fallback}</p>;
  }
  return (
    <Link href={href} className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-navy-700 hover:underline">
      {label} <ArrowRight className="size-4" />
    </Link>
  );
}

export function ProgressBar({ value, className, label }: { value: number; className?: string; label: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label} className={cn("h-2 w-full overflow-hidden rounded-full bg-navy-100", className)}>
      <div className="h-full rounded-full bg-brand-green transition-all" style={{ width: `${v}%` }} />
    </div>
  );
}
