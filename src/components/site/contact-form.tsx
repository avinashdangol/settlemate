"use client";

import { useActionState } from "react";
import { submitContactAction, type ContactState } from "@/lib/contact/actions";
import { FormField } from "@/components/auth/form-field";
import { SubmitButton } from "@/components/auth/submit-button";
import { FormStatus, FieldError } from "@/components/ui/form-message";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";

const copy = {
  invalidEmail: "Enter a valid email address.",
  messageTooShort: "Please write at least 10 characters.",
  messageTooLong: "Please keep your message under 5,000 characters.",
  rateLimited: "You've sent several messages recently. Please try again later.",
  generic: "We couldn't send your message. Please try again.",
};

export function ContactForm() {
  const [state, action] = useActionState<ContactState, FormData>(submitContactAction, { status: "idle" });
  if (state.status === "success") {
    return <FormStatus kind="success" message="Thanks, your message has been sent. We'll reply by email." />;
  }
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} noValidate className="space-y-5" data-testid="contact-form">
      {state.status === "not_configured" && (
        <Alert variant="warning">
          <AlertDescription>The contact form isn&apos;t connected to the database yet, so messages can&apos;t be sent.</AlertDescription>
        </Alert>
      )}
      <FormStatus kind="error" message={state.error ? copy[state.error] : undefined} />
      <FormField name="name" label="Name (optional)" autoComplete="name" maxLength={120} defaultValue={state.values?.name} />
      <FormField
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={fe.email ? copy[fe.email as keyof typeof copy] : undefined}
      />
      <div>
        <Label htmlFor="field-category">Topic</Label>
        <select
          id="field-category"
          name="category"
          className="mt-2 h-11 w-full rounded-lg border border-input bg-background px-3 text-base md:text-sm"
          defaultValue="contact"
        >
          <option value="contact">General question</option>
          <option value="feedback_general">Feedback</option>
          <option value="content">Report incorrect information</option>
          <option value="bug">Report a bug</option>
        </select>
      </div>
      <div>
        <Label htmlFor="field-message">Message</Label>
        <Textarea
          id="field-message"
          name="message"
          rows={6}
          required
          maxLength={5000}
          className="mt-2"
          defaultValue={state.values?.message}
          aria-invalid={fe.message ? true : undefined}
          aria-describedby={fe.message ? "field-message-error" : undefined}
        />
        <FieldError id="field-message-error" message={fe.message ? copy[fe.message as keyof typeof copy] : undefined} />
      </div>
      <div aria-hidden className="hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">Please don&apos;t include passport numbers, PESEL or other ID numbers in your message.</p>
      <SubmitButton size="lg" pendingLabel="Sending…">Send message</SubmitButton>
    </form>
  );
}
