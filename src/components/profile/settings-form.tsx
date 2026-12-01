"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Download } from "lucide-react";
import { FormStatus } from "@/components/ui/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/auth/submit-button";
import { useI18n } from "@/lib/i18n/client";
import { locales, localeMeta } from "@/lib/i18n/config";
import { deleteAccountAction, updateSettingsAction, type ActionState } from "@/lib/account/actions";
import { ChoiceCard } from "./choice";

export type SettingsValues = { language: string; emailReminders: boolean; productUpdates: boolean; aiDocumentConsent: boolean };

function Toggle({ name, label, hint, checked, onChange }: { name: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = `toggle-${name}`;
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-medium text-navy-900">{label}</span>
        {hint && <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{hint}</span>}
      </span>
      <input id={id} type="checkbox" role="switch" name={name} checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring ${checked ? "bg-brand-green" : "bg-navy-100"}`}
      >
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5.5" : "translate-x-0.5"}`} />
      </span>
    </label>
  );
}

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const { m } = useI18n();
  const s = m.settings;
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [state, action] = useActionState<ActionState, FormData>(updateSettingsAction, { status: "idle" });

  useEffect(() => {
    if (state.status === "success") router.refresh();
  }, [state, router]);

  return (
    <form action={action} className="space-y-6" data-testid="settings-form">
      <FormStatus kind="success" message={state.status === "success" ? s.saved : undefined} />
      <FormStatus kind="error" message={state.status === "error" ? s.error : undefined} />

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-semibold">{s.language.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{s.language.description}</p>
        <fieldset className="mt-4 grid gap-2.5 sm:grid-cols-3">
          <legend className="sr-only">{s.language.title}</legend>
          {locales.map((l) => (
            <ChoiceCard key={l} type="radio" name="language" value={l} lang={localeMeta[l].htmlLang} label={localeMeta[l].nativeName} checked={v.language === l} onChange={() => setV({ ...v, language: l })} />
          ))}
        </fieldset>
      </section>

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-semibold">{s.notifications.title}</h2>
        <div className="mt-2 divide-y divide-border">
          <Toggle name="emailReminders" label={s.notifications.emailReminders} checked={v.emailReminders} onChange={(c) => setV({ ...v, emailReminders: c })} />
          <Toggle name="productUpdates" label={s.notifications.productUpdates} checked={v.productUpdates} onChange={(c) => setV({ ...v, productUpdates: c })} />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-semibold">{s.privacy.title}</h2>
        <Toggle name="aiDocumentConsent" label={s.privacy.aiConsent} hint={s.privacy.aiConsentHint} checked={v.aiDocumentConsent} onChange={(c) => setV({ ...v, aiDocumentConsent: c })} />
      </section>

      <SubmitButton size="lg" pendingLabel={m.common.loading}>{m.common.save}</SubmitButton>
    </form>
  );
}

export function DataSection() {
  const { m } = useI18n();
  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold">{m.settings.data.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{m.settings.data.description}</p>
      <Button asChild variant="outline" className="mt-4">
        <a href="/api/account/export" download>
          <Download /> {m.settings.data.export}
        </a>
      </Button>
    </section>
  );
}

export function DeleteAccountSection() {
  const { m } = useI18n();
  const d = m.settings.danger;
  const [state, action] = useActionState<ActionState, FormData>(deleteAccountAction, { status: "idle" });
  const [confirm, setConfirm] = useState("");
  const error = state.error === "mismatch" ? d.mismatch : state.error === "unavailable" ? d.unavailable : state.error === "failed" ? d.failed : undefined;
  return (
    <section className="rounded-2xl border border-destructive/30 bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-destructive">{d.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{d.description}</p>
      <form action={action} className="mt-4 space-y-3">
        <FormStatus kind="error" message={error} />
        <div className="max-w-xs">
          <Label htmlFor="confirm-delete">{d.confirmLabel}</Label>
          <Input id="confirm-delete" name="confirm" className="mt-2" autoComplete="off" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <SubmitButton variant="destructive" disabled={confirm !== "DELETE"} pendingLabel={m.common.loading}>
          {d.button}
        </SubmitButton>
      </form>
    </section>
  );
}
