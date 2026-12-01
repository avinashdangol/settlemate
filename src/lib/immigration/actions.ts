"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeContext } from "./guard";
import { fail, ok, type FormState } from "@/lib/forms";
import { getMessages } from "@/lib/i18n/server";
import {
  caseEventSchema,
  caseSchema,
  checklistItemSchema,
  checklistSchema,
  fieldErrorsOf,
  formToObject,
  itemUpdateSchema,
  reminderSchema,
} from "@/lib/validation/immigration";
import { CHECKLIST_TEMPLATES, PLAN_TEMPLATE } from "@/config/immigration";
import type { TablesInsert } from "@/lib/supabase/database.types";

const uuid = z.uuid();
const TRACKER = "/immigration/tracker";

function revalidateImmigration(extra?: string) {
  revalidatePath(TRACKER, "layout");
  revalidatePath("/dashboard");
  revalidatePath("/reminders");
  revalidatePath("/my-plan");
  revalidatePath("/documents");
  if (extra) revalidatePath(extra);
}

function logError(scope: string, error: { code?: string; message?: string } | null) {
  if (error) console.error(`[immigration] ${scope} failed`, error.code ?? error.message);
}

// -----------------------------------------------------------------------------
// Cases
// -----------------------------------------------------------------------------

function caseRow(d: z.output<typeof caseSchema>) {
  return {
    title: d.title,
    application_type: d.applicationType,
    voivodeship: d.voivodeship,
    office_name: d.officeName,
    submitted_on: d.submittedOn,
    fingerprint_appointment_at: d.fingerprintAppointmentAt,
    current_stage: d.currentStage,
    case_reference: d.caseReference,
    notes: d.notes,
    next_follow_up_on: d.nextFollowUpOn,
  };
}

export async function createCaseAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = caseSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail("invalid", fieldErrorsOf(parsed.error), formToObject(formData));
  const { user, supabase, allowed } = await writeContext();
  if (!allowed) return fail("rateLimited");

  const { data, error } = await supabase
    .from("immigration_cases")
    .insert({ ...caseRow(parsed.data), user_id: user.id })
    .select("id")
    .single();
  if (error || !data) {
    logError("create case", error);
    return fail();
  }
  revalidateImmigration();
  redirect(`${TRACKER}/${data.id}`);
}

export async function updateCaseAction(caseId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  if (!uuid.safeParse(caseId).success) return fail("notFound");
  const parsed = caseSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail("invalid", fieldErrorsOf(parsed.error), formToObject(formData));
  const { supabase, allowed } = await writeContext();
  if (!allowed) return fail("rateLimited");

  const { data, error } = await supabase.from("immigration_cases").update(caseRow(parsed.data)).eq("id", caseId).select("id");
  if (error) {
    logError("update case", error);
    return fail();
  }
  if (!data?.length) return fail("notFound");
  revalidateImmigration(`${TRACKER}/${caseId}`);
  redirect(`${TRACKER}/${caseId}`);
}

/**
 * Record a stage update. Changing the stage fires the record_case_stage trigger,
 * which writes the history row; we then attach the user's note and date to it.
 * Without a stage change the update is stored as a note on the current stage.
 */
export async function addCaseEventAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = caseEventSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail("invalid", fieldErrorsOf(parsed.error), formToObject(formData));
  const { caseId, stage, note, occurredOn } = parsed.data;
  const { user, supabase, allowed } = await writeContext();
  if (!allowed) return fail("rateLimited");

  const { data: current } = await supabase.from("immigration_cases").select("current_stage").eq("id", caseId).maybeSingle();
  if (!current) return fail("notFound");

  if (current.current_stage !== stage) {
    const { error } = await supabase.from("immigration_cases").update({ current_stage: stage }).eq("id", caseId);
    if (error) {
      logError("change stage", error);
      return fail();
    }
    if (note || occurredOn) {
      const { data: latest } = await supabase
        .from("immigration_case_events")
        .select("id")
        .eq("case_id", caseId)
        .eq("stage", stage)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (latest) {
        const patch: { note?: string; occurred_on?: string } = {};
        if (note) patch.note = note;
        if (occurredOn) patch.occurred_on = occurredOn;
        const { error: noteError } = await supabase.from("immigration_case_events").update(patch).eq("id", latest.id);
        logError("attach note", noteError);
      }
    }
  } else {
    const row: TablesInsert<"immigration_case_events"> = { case_id: caseId, user_id: user.id, stage, note };
    if (occurredOn) row.occurred_on = occurredOn;
    const { error } = await supabase.from("immigration_case_events").insert(row);
    if (error) {
      logError("add note", error);
      return fail();
    }
  }
  revalidateImmigration(`${TRACKER}/${caseId}`);
  return ok();
}

export async function setCaseActiveAction(caseId: string, active: boolean): Promise<void> {
  if (!uuid.safeParse(caseId).success) return;
  const { supabase, allowed } = await writeContext();
  if (!allowed) return;
  const { error } = await supabase.from("immigration_cases").update({ is_active: active }).eq("id", caseId);
  logError("archive case", error);
  revalidateImmigration(`${TRACKER}/${caseId}`);
}

export async function deleteCaseAction(caseId: string): Promise<void> {
  if (!uuid.safeParse(caseId).success) return;
  const { supabase, allowed } = await writeContext();
  if (!allowed) return;
  const { error } = await supabase.from("immigration_cases").delete().eq("id", caseId);
  logError("delete case", error);
  revalidateImmigration();
  redirect(TRACKER);
}

// -----------------------------------------------------------------------------
// Checklists
// -----------------------------------------------------------------------------

export async function createChecklistAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = checklistSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail("invalid", fieldErrorsOf(parsed.error), formToObject(formData));
  const { title, template, caseId } = parsed.data;
  const { user, supabase, allowed } = await writeContext();
  if (!allowed) return fail("rateLimited");

  const { data: list, error } = await supabase
    .from("immigration_checklists")
    .insert({ user_id: user.id, title, case_id: caseId, kind: "immigration", template_key: template === "blank" ? null : template })
    .select("id")
    .single();
  if (error || !list) {
    logError("create checklist", error);
    return fail();
  }

  // Template items are stored in the user's current language. They are suggestions,
  // so is_legal_requirement stays false.
  const keys = CHECKLIST_TEMPLATES[template];
  if (keys.length) {
    const { m } = await getMessages();
    const labels = m.checklists.templates[template].items as Record<string, string>;
    const rows = keys.map((k, i) => ({
      checklist_id: list.id,
      user_id: user.id,
      title: labels[k] ?? k,
      is_required: false,
      is_legal_requirement: false,
      position: i,
    }));
    const { error: itemsError } = await supabase.from("checklist_items").insert(rows);
    logError("template items", itemsError);
  }
  revalidateImmigration();
  redirect(`${TRACKER}/checklists/${list.id}`);
}

export async function deleteChecklistAction(checklistId: string): Promise<void> {
  if (!uuid.safeParse(checklistId).success) return;
  const { supabase, allowed } = await writeContext();
  if (!allowed) return;
  const { data } = await supabase.from("immigration_checklists").select("case_id").eq("id", checklistId).maybeSingle();
  const { error } = await supabase.from("immigration_checklists").delete().eq("id", checklistId);
  logError("delete checklist", error);
  revalidateImmigration();
  redirect(data?.case_id ? `${TRACKER}/${data.case_id}` : TRACKER);
}

export async function addChecklistItemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = checklistItemSchema.safeParse(formToObject(formData, ["isRequired"]));
  if (!parsed.success) return fail("invalid", fieldErrorsOf(parsed.error), formToObject(formData));
  const { checklistId, title, description, category, isRequired } = parsed.data;
  const { user, supabase, allowed } = await writeContext();
  if (!allowed) return fail("rateLimited");

  const { count } = await supabase.from("checklist_items").select("id", { count: "exact", head: true }).eq("checklist_id", checklistId);
  if ((count ?? 0) >= 200) return fail("tooLong");
  const { error } = await supabase.from("checklist_items").insert({
    checklist_id: checklistId,
    user_id: user.id,
    title,
    description,
    category,
    is_required: isRequired,
    is_legal_requirement: false,
    position: count ?? 0,
  });
  if (error) {
    logError("add item", error);
    return fail(error.code === "42501" ? "notFound" : "generic");
  }
  revalidateImmigration(`${TRACKER}/checklists/${checklistId}`);
  return ok();
}

export async function toggleItemAction(itemId: string, done: boolean): Promise<void> {
  if (!uuid.safeParse(itemId).success) return;
  const { supabase, allowed } = await writeContext();
  if (!allowed) return;
  const { error } = await supabase
    .from("checklist_items")
    .update({ completed_at: done ? new Date().toISOString() : null })
    .eq("id", itemId);
  logError("toggle item", error);
  revalidateImmigration();
  revalidatePath(`${TRACKER}/checklists`, "layout");
}

export async function updateItemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = itemUpdateSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail("invalid", fieldErrorsOf(parsed.error), formToObject(formData));
  const { itemId, notes, documentId } = parsed.data;
  const { supabase, allowed } = await writeContext();
  if (!allowed) return fail("rateLimited");
  const { data, error } = await supabase
    .from("checklist_items")
    .update({ notes, document_id: documentId, is_uploaded: Boolean(documentId) })
    .eq("id", itemId)
    .select("checklist_id");
  if (error) {
    logError("update item", error);
    return fail();
  }
  if (!data?.length) return fail("notFound");
  revalidateImmigration();
  revalidatePath(`${TRACKER}/checklists`, "layout");
  return ok();
}

export async function deleteItemAction(itemId: string): Promise<void> {
  if (!uuid.safeParse(itemId).success) return;
  const { supabase, allowed } = await writeContext();
  if (!allowed) return;
  const { error } = await supabase.from("checklist_items").delete().eq("id", itemId);
  logError("delete item", error);
  revalidateImmigration();
  revalidatePath(`${TRACKER}/checklists`, "layout");
}

// -----------------------------------------------------------------------------
// Settlement plan (/my-plan): one settlement checklist per user.
// -----------------------------------------------------------------------------

export async function createPlanAction(): Promise<void> {
  const { user, supabase, allowed } = await writeContext();
  if (!allowed) return;
  const { data: existing } = await supabase
    .from("immigration_checklists")
    .select("id")
    .eq("user_id", user.id)
    .eq("kind", "settlement")
    .limit(1)
    .maybeSingle();
  if (!existing) {
    const { m } = await getMessages();
    const { data: plan, error } = await supabase
      .from("immigration_checklists")
      .insert({ user_id: user.id, kind: "settlement", title: m.myPlan.title, template_key: "settlement" })
      .select("id")
      .single();
    if (error || !plan) {
      // 23505: a plan was created in parallel (double click / second tab); that one is kept.
      if (error?.code !== "23505") logError("create plan", error);
      revalidateImmigration();
      return;
    }
    const labels = m.myPlan.items as Record<string, string>;
    let position = 0;
    const rows = PLAN_TEMPLATE.flatMap((group) =>
      group.items.map((k) => ({
        checklist_id: plan.id,
        user_id: user.id,
        title: labels[k] ?? k,
        category: group.category,
        is_legal_requirement: false,
        position: position++,
      })),
    );
    const { error: itemsError } = await supabase.from("checklist_items").insert(rows);
    logError("plan items", itemsError);
  }
  revalidateImmigration();
}

// -----------------------------------------------------------------------------
// Reminders (user-entered dates only; we never compute legal deadlines)
// -----------------------------------------------------------------------------

export async function createReminderAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = reminderSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail("invalid", fieldErrorsOf(parsed.error), formToObject(formData));
  const d = parsed.data;
  const { user, supabase, allowed } = await writeContext();
  if (!allowed) return fail("rateLimited");
  const { error } = await supabase.from("reminders").insert({
    user_id: user.id,
    type: d.type,
    title: d.title,
    notes: d.notes,
    due_at: d.dueAt,
    notify_days_before: d.notifyDaysBefore,
    case_id: d.caseId,
  });
  if (error) {
    logError("create reminder", error);
    return fail();
  }
  revalidateImmigration(d.caseId ? `${TRACKER}/${d.caseId}` : undefined);
  return ok();
}

export async function toggleReminderAction(reminderId: string, done: boolean): Promise<void> {
  if (!uuid.safeParse(reminderId).success) return;
  const { supabase, allowed } = await writeContext();
  if (!allowed) return;
  const { error } = await supabase
    .from("reminders")
    .update({ completed_at: done ? new Date().toISOString() : null })
    .eq("id", reminderId);
  logError("toggle reminder", error);
  revalidateImmigration();
}

export async function deleteReminderAction(reminderId: string): Promise<void> {
  if (!uuid.safeParse(reminderId).success) return;
  const { supabase, allowed } = await writeContext();
  if (!allowed) return;
  const { error } = await supabase.from("reminders").delete().eq("id", reminderId);
  logError("delete reminder", error);
  revalidateImmigration();
}
