"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/client";

function Submit({ children, ...props }: ButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} aria-busy={pending} {...props}>
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}

/**
 * A destructive action that asks for confirmation inline (no browser dialog).
 * `action` is a bound Server Action.
 */
export function ConfirmAction({
  action,
  label,
  confirmText,
  confirmLabel,
  testId,
  size = "sm",
  variant = "outline",
  icon,
}: {
  action: () => Promise<void>;
  label: string;
  confirmText: string;
  confirmLabel?: string;
  testId?: string;
  size?: ButtonProps["size"];
  variant?: ButtonProps["variant"];
  icon?: React.ReactNode;
}) {
  const { m } = useI18n();
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button type="button" size={size} variant={variant} onClick={() => setAsking(true)} data-testid={testId} aria-label={icon ? label : undefined}>
        {icon}
        {icon ? <span className="sr-only sm:not-sr-only">{label}</span> : label}
      </Button>
    );
  }
  return (
    <form action={action} className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-2" role="alertdialog" aria-label={confirmText}>
      <p className="text-sm text-destructive">{confirmText}</p>
      <Submit size="sm" variant="destructive" data-testid={testId ? `${testId}-confirm` : undefined}>
        {confirmLabel ?? label}
      </Submit>
      <Button type="button" size="sm" variant="ghost" onClick={() => setAsking(false)}>
        {m.common.cancel}
      </Button>
    </form>
  );
}

/** A single-button form for a bound Server Action, with a pending state. */
export function ActionButton({ action, children, ...props }: ButtonProps & { action: () => Promise<void> }) {
  return (
    <form action={action} className="contents">
      <Submit {...props}>{children}</Submit>
    </form>
  );
}
