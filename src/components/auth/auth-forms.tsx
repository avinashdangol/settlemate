"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormStatus } from "@/components/ui/form-message";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useI18n } from "@/lib/i18n/client";
import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  resendVerificationAction,
  resetPasswordAction,
  type AuthFormState,
} from "@/lib/auth/actions";
import type { AuthErrorKey } from "@/lib/validation/auth";
import { FormField } from "./form-field";
import { SubmitButton } from "./submit-button";

const initial: AuthFormState = { status: "idle" };

function useErr() {
  const { m } = useI18n();
  return (key?: AuthErrorKey) => (key ? m.auth.errors[key] : undefined);
}

function NotConfigured({ show }: { show: boolean }) {
  const { m } = useI18n();
  if (!show) return null;
  return (
    <Alert variant="warning" data-testid="auth-not-configured">
      <AlertDescription>{m.auth.notConfigured}</AlertDescription>
    </Alert>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const { m } = useI18n();
  const err = useErr();
  const [state, action] = useActionState(loginAction, initial);
  return (
    <form action={action} noValidate className="space-y-5" data-testid="login-form">
      <NotConfigured show={state.status === "not_configured"} />
      <FormStatus kind="error" message={err(state.error)} />
      {next && <input type="hidden" name="next" value={next} />}
      <FormField
        name="email"
        type="email"
        label={m.auth.email}
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={err(state.fieldErrors?.email)}
      />
      <div>
        <FormField
          name="password"
          type="password"
          label={m.auth.password}
          autoComplete="current-password"
          required
          error={err(state.fieldErrors?.password)}
        />
        <div className="mt-2 text-right">
          <Link href="/forgot-password" className="text-sm font-medium text-navy-700 hover:underline">
            {m.auth.login.forgot}
          </Link>
        </div>
      </div>
      <SubmitButton className="w-full" size="lg" pendingLabel={m.common.loading}>
        {m.auth.login.submit}
      </SubmitButton>
    </form>
  );
}

export function RegisterForm() {
  const { m } = useI18n();
  const err = useErr();
  const [state, action] = useActionState(registerAction, initial);
  const [before, afterTerms] = m.auth.register.consent.split("{terms}");
  const [between, after] = (afterTerms ?? "").split("{privacy}");
  return (
    <form action={action} noValidate className="space-y-5" data-testid="register-form">
      <NotConfigured show={state.status === "not_configured"} />
      <FormStatus kind="error" message={err(state.error)} />
      <FormField
        name="fullName"
        label={m.auth.fullName}
        hint={m.auth.fullNameHint}
        autoComplete="name"
        required
        maxLength={120}
        defaultValue={state.values?.fullName}
        error={err(state.fieldErrors?.fullName)}
      />
      <FormField
        name="email"
        type="email"
        label={m.auth.email}
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={err(state.fieldErrors?.email)}
      />
      <FormField
        name="password"
        type="password"
        label={m.auth.password}
        hint={m.auth.passwordHint}
        autoComplete="new-password"
        required
        minLength={8}
        error={err(state.fieldErrors?.password)}
      />
      <div>
        <label className="flex items-start gap-3 text-sm text-navy-900">
          <input
            type="checkbox"
            name="consent"
            className="mt-0.5 size-4 shrink-0 rounded border-input accent-[var(--navy-800)]"
            aria-invalid={state.fieldErrors?.consent ? true : undefined}
            aria-describedby={state.fieldErrors?.consent ? "consent-error" : undefined}
          />
          <span>
            {before}
            <Link href="/terms" target="_blank" className="font-medium text-navy-700 underline">
              {m.footer.terms}
            </Link>
            {between}
            <Link href="/privacy" target="_blank" className="font-medium text-navy-700 underline">
              {m.footer.privacy}
            </Link>
            {after}
          </span>
        </label>
        {state.fieldErrors?.consent && (
          <p id="consent-error" className="mt-1.5 text-sm text-destructive">
            {err(state.fieldErrors.consent)}
          </p>
        )}
      </div>
      <SubmitButton className="w-full" size="lg" pendingLabel={m.common.loading}>
        {m.auth.register.submit}
      </SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const { m } = useI18n();
  const err = useErr();
  const [state, action] = useActionState(forgotPasswordAction, initial);
  if (state.status === "success") {
    return <FormStatus kind="success" message={m.auth.forgot.sent} />;
  }
  return (
    <form action={action} noValidate className="space-y-5" data-testid="forgot-form">
      <NotConfigured show={state.status === "not_configured"} />
      <FormStatus kind="error" message={err(state.error)} />
      <FormField
        name="email"
        type="email"
        label={m.auth.email}
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={err(state.fieldErrors?.email)}
      />
      <SubmitButton className="w-full" size="lg" pendingLabel={m.common.loading}>
        {m.auth.forgot.submit}
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const { m } = useI18n();
  const err = useErr();
  const [state, action] = useActionState(resetPasswordAction, initial);
  if (state.status === "success") {
    return (
      <div className="space-y-5">
        <FormStatus kind="success" message={m.auth.reset.success} />
        <Link href="/dashboard" className="block text-center text-sm font-medium text-navy-700 hover:underline">
          {m.auth.verify.goToDashboard}
        </Link>
      </div>
    );
  }
  return (
    <form action={action} noValidate className="space-y-5" data-testid="reset-form">
      <NotConfigured show={state.status === "not_configured"} />
      <FormStatus kind="error" message={err(state.error)} />
      <FormField
        name="password"
        type="password"
        label={m.auth.password}
        hint={m.auth.passwordHint}
        autoComplete="new-password"
        required
        error={err(state.fieldErrors?.password)}
      />
      <FormField
        name="confirmPassword"
        type="password"
        label={m.auth.confirmPassword}
        autoComplete="new-password"
        required
        error={err(state.fieldErrors?.confirmPassword)}
      />
      <SubmitButton className="w-full" size="lg" pendingLabel={m.common.loading}>
        {m.auth.reset.submit}
      </SubmitButton>
    </form>
  );
}

export function ResendVerificationForm({ email }: { email?: string }) {
  const { m } = useI18n();
  const err = useErr();
  const [state, action] = useActionState(resendVerificationAction, initial);
  return (
    <form action={action} noValidate className="space-y-4" data-testid="resend-form">
      <NotConfigured show={state.status === "not_configured"} />
      {state.status === "success" && <FormStatus kind="success" message={m.auth.verify.resent} />}
      <FormStatus kind="error" message={err(state.error)} />
      <FormField
        name="email"
        type="email"
        label={m.auth.email}
        autoComplete="email"
        required
        defaultValue={state.values?.email ?? email}
        error={err(state.fieldErrors?.email)}
      />
      <SubmitButton variant="outline" className="w-full" pendingLabel={m.common.loading}>
        {m.auth.verify.resend}
      </SubmitButton>
    </form>
  );
}

