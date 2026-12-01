"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Large, tappable radio / checkbox option used in onboarding and profile forms. */
export function ChoiceCard({
  type,
  name,
  value,
  label,
  checked,
  onChange,
  lang,
}: {
  type: "radio" | "checkbox";
  name: string;
  value: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  lang?: string;
}) {
  return (
    <label
      lang={lang}
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-xl border bg-white px-4 py-3.5 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
        checked ? "border-navy-700 bg-navy-50 text-navy-900" : "border-border text-navy-900 hover:border-navy-100 hover:bg-secondary",
      )}
    >
      <input
        type={type}
        name={name}
        value={value}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <span
        aria-hidden
        className={cn(
          "grid size-5 shrink-0 place-items-center border",
          type === "radio" ? "rounded-full" : "rounded-md",
          checked ? "border-navy-800 bg-navy-800 text-white" : "border-input bg-white",
        )}
      >
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className="flex-1">{label}</span>
    </label>
  );
}
