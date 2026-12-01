"use client";

import { useActionState, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormStatus } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/auth/submit-button";
import { useI18n } from "@/lib/i18n/client";
import { updateProfileAction, type ActionState } from "@/lib/account/actions";
import { ARRIVAL_STATUSES, HELP_AREAS, IMMIGRATION_STATUSES, SITUATIONS } from "@/config/options";
import { ChoiceCard } from "./choice";

export type ProfileValues = {
  fullName: string;
  email: string;
  city: string;
  nationality: string;
  currentSituation: string;
  arrivalStatus: string;
  immigrationStatus: string;
  helpAreas: string[];
};

export function ProfileForm({ initial }: { initial: ProfileValues }) {
  const { m } = useI18n();
  const o = m.onboarding;
  const [v, setV] = useState(initial);
  const [state, action] = useActionState<ActionState, FormData>(updateProfileAction, { status: "idle" });
  const set = <K extends keyof ProfileValues>(k: K, val: ProfileValues[K]) => setV((s) => ({ ...s, [k]: val }));
  const opt = <span className="font-normal text-muted-foreground">({m.common.optional})</span>;

  return (
    <form action={action} className="space-y-8" data-testid="profile-form">
      <FormStatus kind="success" message={state.status === "success" ? m.profilePage.saved : undefined} />
      <FormStatus kind="error" message={state.status === "error" ? o.errors.generic : undefined} />

      <section className="grid gap-5 rounded-2xl border border-border bg-white p-6 shadow-soft sm:grid-cols-2">
        <div>
          <Label htmlFor="fullName">{m.profilePage.fullName}</Label>
          <Input id="fullName" name="fullName" className="mt-2" maxLength={120} autoComplete="name" value={v.fullName} onChange={(e) => set("fullName", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="email">{m.profilePage.email}</Label>
          <Input id="email" value={v.email} className="mt-2" disabled readOnly />
        </div>
        <div>
          <Label htmlFor="city">{o.location.city} {opt}</Label>
          <Input id="city" name="city" className="mt-2" maxLength={80} placeholder={o.location.cityPlaceholder} value={v.city} onChange={(e) => set("city", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="nationality">{o.location.nationality} {opt}</Label>
          <Input id="nationality" name="nationality" className="mt-2" maxLength={80} placeholder={o.location.nationalityPlaceholder} value={v.nationality} onChange={(e) => set("nationality", e.target.value)} />
        </div>
      </section>

      <section className="space-y-6 rounded-2xl border border-border bg-white p-6 shadow-soft">
        <fieldset>
          <legend className="text-sm font-semibold text-navy-900">{o.situation.title} {opt}</legend>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {SITUATIONS.map((s) => (
              <ChoiceCard key={s} type="radio" name="currentSituation" value={s} label={m.fields.situation[s]} checked={v.currentSituation === s} onChange={() => set("currentSituation", s)} />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-semibold text-navy-900">{o.status.arrivalLabel} {opt}</legend>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {ARRIVAL_STATUSES.map((s) => (
              <ChoiceCard key={s} type="radio" name="arrivalStatus" value={s} label={m.fields.arrival[s]} checked={v.arrivalStatus === s} onChange={() => set("arrivalStatus", s)} />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-semibold text-navy-900">{o.status.statusLabel} {opt}</legend>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {IMMIGRATION_STATUSES.map((s) => (
              <ChoiceCard key={s} type="radio" name="immigrationStatus" value={s} label={m.fields.immigrationStatus[s]} checked={v.immigrationStatus === s} onChange={() => set("immigrationStatus", s)} />
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{o.status.privacy}</p>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-semibold text-navy-900">{o.help.title}</legend>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {HELP_AREAS.map((a) => (
              <ChoiceCard
                key={a}
                type="checkbox"
                name="helpAreas"
                value={a}
                label={m.fields.helpAreas[a]}
                checked={v.helpAreas.includes(a)}
                onChange={(on) => set("helpAreas", on ? [...v.helpAreas, a] : v.helpAreas.filter((x) => x !== a))}
              />
            ))}
          </div>
        </fieldset>
      </section>

      <SubmitButton size="lg" pendingLabel={m.common.loading}>{m.common.save}</SubmitButton>
    </form>
  );
}
