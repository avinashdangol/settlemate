"use client";

import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/ui/form-message";
import { useI18n } from "@/lib/i18n/client";

/**
 * Label + control + hint + translated error. The control is passed as a render
 * function so it receives the ids it must use for accessibility.
 */
export function Field({
  name,
  label,
  hint,
  errorKey,
  children,
  className,
}: {
  name: string;
  label: string;
  hint?: string;
  errorKey?: string;
  className?: string;
  children: (a: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const { m } = useI18n();
  const id = `field-${name}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = `${id}-error`;
  const message = errorKey ? ((m.formErrors as Record<string, string>)[errorKey] ?? m.formErrors.generic) : undefined;
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-2">
        {children({
          id,
          "aria-invalid": message ? true : undefined,
          "aria-describedby": [hintId, message ? errorId : undefined].filter(Boolean).join(" ") || undefined,
        })}
      </div>
      {hint && !message && (
        <p id={hintId} className="mt-1.5 text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      <FieldError id={errorId} message={message} />
    </div>
  );
}
