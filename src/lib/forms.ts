/** Result shape returned by every form Server Action, consumed with useActionState. */
export type FormState = {
  status: "idle" | "success" | "error";
  /** Key into m.formErrors (or a module's own errors), never a raw database message. */
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Changes on every successful submit so client forms can reset themselves. */
  nonce?: number;
  /**
   * The submitted text values, echoed back on error. React resets uncontrolled
   * forms after an action, so forms use these as defaults to keep the user's input.
   */
  values?: Record<string, unknown>;
};

export const idle: FormState = { status: "idle" };
export const ok = (): FormState => ({ status: "success", nonce: Date.now() });
export const fail = (error = "generic", fieldErrors?: Record<string, string>, values?: Record<string, unknown>): FormState => ({
  status: "error",
  error,
  fieldErrors,
  values,
});

/** Merge echoed values over initial values (strings only) for a form's defaults. */
export function withEchoedValues<T extends Record<string, string>>(initial: T, state: FormState): T {
  if (state.status !== "error" || !state.values) return initial;
  const out = { ...initial };
  for (const k of Object.keys(initial) as (keyof T)[]) {
    const v = state.values[k as string];
    if (typeof v === "string") out[k] = v as T[keyof T];
  }
  return out;
}
