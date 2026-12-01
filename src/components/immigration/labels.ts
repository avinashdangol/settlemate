import type { Messages } from "@/lib/i18n/messages";
import type { ApplicationType, CaseStage } from "@/config/immigration";

/** A case's display name: the user's own title, else its application type. */
export function caseLabel(m: Messages, c: { title: string | null; application_type: string }) {
  return c.title || m.caseFields.applicationType[c.application_type as ApplicationType] || c.application_type;
}

export function stageLabel(m: Messages, stage: string) {
  return m.caseFields.stage[stage as CaseStage] ?? stage;
}

/** Badge colour for a stage: green when done, amber when the user must act. */
export function stageVariant(stage: string): "success" | "warning" | "default" {
  if (stage === "completed" || stage === "decision_issued" || stage === "card_collection") return "success";
  if (stage === "additional_documents_requested" || stage === "appeal_in_progress") return "warning";
  return "default";
}
