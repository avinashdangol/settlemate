"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormStatus } from "@/components/ui/form-message";
import { useI18n } from "@/lib/i18n/client";
import { format, locales, localeMeta, type Locale } from "@/lib/i18n/config";
import { setLocaleAction } from "@/lib/i18n/actions";
import { completeOnboardingAction, type ActionState } from "@/lib/account/actions";
import { ARRIVAL_STATUSES, HELP_AREAS, IMMIGRATION_STATUSES, SITUATIONS } from "@/config/options";
import { SubmitButton } from "@/components/auth/submit-button";
import { cn } from "@/lib/utils";
import { ChoiceCard } from "./choice";

export type OnboardingInitial = {
  city: string;
  nationality: string;
  currentSituation: string;
  arrivalStatus: string;
  immigrationStatus: string;
  helpAreas: string[];
};

const TOTAL = 5;

export function OnboardingForm({ initial }: { initial: OnboardingInitial }) {
  const { m, locale } = useI18n();
  const router = useRouter();
  const o = m.onboarding;
  const [step, setStep] = useState(1);
  const [values, setValues] = useState(initial);
  const [lang, setLang] = useState<Locale>(locale);
  const [langPending, startLang] = useTransition();
  const [state, action] = useActionState<ActionState, FormData>(completeOnboardingAction, { status: "idle" });

  const set = <K extends keyof OnboardingInitial>(k: K, v: OnboardingInitial[K]) => setValues((s) => ({ ...s, [k]: v }));

  function chooseLanguage(l: Locale) {
    setLang(l);
    startLang(async () => {
      await setLocaleAction(l);
      router.refresh();
    });
  }

  const titles = [o.language.title, o.location.title, o.situation.title, o.status.title, o.help.title];
  const descriptions = [o.language.description, o.location.description, o.situation.description, undefined, o.help.description];

  return (
    <form action={action} className="rounded-2xl border border-border bg-white p-6 shadow-soft sm:p-8" data-testid="onboarding-form">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-muted-foreground" aria-live="polite">
          {format(o.stepOf, { current: step, total: TOTAL })}
        </p>
        <SubmitButton variant="link" size="sm" className="text-muted-foreground" formNoValidate>
          {o.skip}
        </SubmitButton>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden>
        {Array.from({ length: TOTAL }, (_, i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < step ? "bg-brand-green" : "bg-navy-100")} />
        ))}
      </div>

      <h2 className="mt-8 text-xl font-semibold sm:text-2xl">{titles[step - 1]}</h2>
      {descriptions[step - 1] && <p className="mt-2 text-sm text-muted-foreground">{descriptions[step - 1]}</p>}

      <FormStatus kind="error" className="mt-4" message={state.status === "error" ? o.errors.generic : undefined} />

      {/* All steps stay mounted so every answer is submitted together. */}
      <fieldset className={cn("mt-6 grid gap-2.5 sm:grid-cols-2", step !== 1 && "hidden")}>
        <legend className="sr-only">{o.language.title}</legend>
        {locales.map((l) => (
          <ChoiceCard
            key={l}
            type="radio"
            name="language"
            value={l}
            lang={localeMeta[l].htmlLang}
            label={localeMeta[l].nativeName}
            checked={lang === l}
            onChange={() => chooseLanguage(l)}
          />
        ))}
      </fieldset>

      <div className={cn("mt-6 space-y-5", step !== 2 && "hidden")}>
        <div>
          <Label htmlFor="city">
            {o.location.city} <span className="font-normal text-muted-foreground">({m.common.optional})</span>
          </Label>
          <Input
            id="city"
            name="city"
            className="mt-2"
            maxLength={80}
            autoComplete="address-level2"
            placeholder={o.location.cityPlaceholder}
            value={values.city}
            onChange={(e) => set("city", e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="nationality">
            {o.location.nationality} <span className="font-normal text-muted-foreground">({m.common.optional})</span>
          </Label>
          <Input
            id="nationality"
            name="nationality"
            className="mt-2"
            maxLength={80}
            placeholder={o.location.nationalityPlaceholder}
            aria-describedby="nationality-hint"
            value={values.nationality}
            onChange={(e) => set("nationality", e.target.value)}
          />
          <p id="nationality-hint" className="mt-1.5 text-xs text-muted-foreground">
            {o.location.nationalityHint}
          </p>
        </div>
      </div>

      <fieldset className={cn("mt-6 grid gap-2.5 sm:grid-cols-2", step !== 3 && "hidden")}>
        <legend className="sr-only">{o.situation.title}</legend>
        {SITUATIONS.map((s) => (
          <ChoiceCard
            key={s}
            type="radio"
            name="currentSituation"
            value={s}
            label={m.fields.situation[s]}
            checked={values.currentSituation === s}
            onChange={() => set("currentSituation", s)}
          />
        ))}
      </fieldset>

      <div className={cn("mt-6 space-y-6", step !== 4 && "hidden")}>
        <fieldset>
          <legend className="text-sm font-medium text-navy-900">{o.status.arrivalLabel}</legend>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            {ARRIVAL_STATUSES.map((s) => (
              <ChoiceCard
                key={s}
                type="radio"
                name="arrivalStatus"
                value={s}
                label={m.fields.arrival[s]}
                checked={values.arrivalStatus === s}
                onChange={() => set("arrivalStatus", s)}
              />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium text-navy-900">{o.status.statusLabel}</legend>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            {IMMIGRATION_STATUSES.map((s) => (
              <ChoiceCard
                key={s}
                type="radio"
                name="immigrationStatus"
                value={s}
                label={m.fields.immigrationStatus[s]}
                checked={values.immigrationStatus === s}
                onChange={() => set("immigrationStatus", s)}
              />
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{o.status.privacy}</p>
        </fieldset>
      </div>

      <fieldset className={cn("mt-6 grid gap-2.5 sm:grid-cols-2", step !== 5 && "hidden")}>
        <legend className="sr-only">{o.help.title}</legend>
        {HELP_AREAS.map((a) => (
          <ChoiceCard
            key={a}
            type="checkbox"
            name="helpAreas"
            value={a}
            label={m.fields.helpAreas[a]}
            checked={values.helpAreas.includes(a)}
            onChange={(on) => set("helpAreas", on ? [...values.helpAreas, a] : values.helpAreas.filter((x) => x !== a))}
          />
        ))}
      </fieldset>

      <div className="mt-8 flex items-center justify-between gap-3 border-t border-border pt-6">
        <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1}>
          <ArrowLeft /> {m.common.back}
        </Button>
        {step < TOTAL ? (
          <Button type="button" onClick={() => setStep((s) => Math.min(TOTAL, s + 1))} disabled={langPending} data-testid="onboarding-next">
            {langPending && <Loader2 className="animate-spin" />}
            {m.common.continue} <ArrowRight />
          </Button>
        ) : (
          <SubmitButton pendingLabel={m.common.loading} data-testid="onboarding-finish">
            {o.finish}
          </SubmitButton>
        )}
      </div>
    </form>
  );
}
