import { describe, expect, it } from "vitest";
import { isoToZonedLocal, todayInZone, zonedLocalToIso } from "@/lib/dates";
import { checkUpload, isOwnUploadPath, sniffMime } from "@/lib/documents/file-check";
import { caseSchema, checklistSchema, documentMetaSchema, reminderSchema } from "@/lib/validation/immigration";
import { CHECKLIST_TEMPLATES, PLAN_TEMPLATE } from "@/config/immigration";
import { messages } from "@/lib/i18n/messages";
import { locales } from "@/lib/i18n/config";

const bytes = (...xs: (number | string)[]) =>
  new Uint8Array(xs.flatMap((x) => (typeof x === "string" ? [...x].map((c) => c.charCodeAt(0)) : [x])));

describe("Warsaw time handling", () => {
  it("reads datetime-local input as Warsaw wall-clock time (winter, CET)", () => {
    expect(zonedLocalToIso("2026-12-01T10:30")).toBe("2026-12-01T09:30:00.000Z");
  });
  it("handles summer time (CEST)", () => {
    expect(zonedLocalToIso("2026-07-01T10:30")).toBe("2026-07-01T08:30:00.000Z");
  });
  it("round-trips for edit forms", () => {
    expect(isoToZonedLocal("2026-07-01T08:30:00.000Z")).toBe("2026-07-01T10:30");
    expect(isoToZonedLocal(null)).toBe("");
  });
  it("rejects impossible dates instead of rolling over", () => {
    expect(zonedLocalToIso("2026-02-30T10:00")).toBeNull();
    expect(zonedLocalToIso("2026-01-01T25:00")).toBeNull();
    expect(zonedLocalToIso("not a date")).toBeNull();
  });
  it("computes today's date in Warsaw", () => {
    expect(todayInZone(undefined, new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });
});

describe("document file checks", () => {
  it("detects real file types from their bytes", () => {
    expect(sniffMime(bytes("%PDF-1.7"))).toBe("application/pdf");
    expect(sniffMime(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffMime(bytes(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(sniffMime(bytes("RIFF", 0, 0, 0, 0, "WEBP"))).toBe("image/webp");
    expect(sniffMime(bytes(0, 0, 0, 0x18, "ftypheic"))).toBe("image/heic");
  });
  it("rejects files whose bytes don't match an allowed type", () => {
    expect(sniffMime(bytes("MZ", 0x90, 0))).toBeNull(); // Windows executable
    expect(sniffMime(bytes("<html>"))).toBeNull();
  });
  it("rejects a renamed executable, empty and oversized files", async () => {
    const exe = new File([bytes("MZ", 0x90, 0, 3, 0)], "passport.pdf", { type: "application/pdf" });
    expect(await checkUpload(exe)).toEqual({ ok: false, error: "type" });
    expect(await checkUpload(new File([], "empty.pdf"))).toEqual({ ok: false, error: "empty" });
    const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "big.pdf");
    expect(await checkUpload(big)).toEqual({ ok: false, error: "tooLarge" });
    expect(await checkUpload(null)).toEqual({ ok: false, error: "missing" });
  });
  it("accepts a valid PDF and derives the extension from the content", async () => {
    const pdf = new File([bytes("%PDF-1.4\n%")], "contract.exe", { type: "application/octet-stream" });
    const r = await checkUpload(pdf);
    expect(r.ok && r.mime).toBe("application/pdf");
    expect(r.ok && r.ext).toBe("pdf");
  });
  it("checks a stored Blob read back from storage, not only form Files", async () => {
    const r = await checkUpload(new Blob([bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0)]));
    expect(r.ok && r.mime).toBe("image/jpeg");
  });
  it("only accepts object keys the server hands out for this user", () => {
    const me = "11111111-1111-4111-8111-111111111111";
    const other = "22222222-2222-4222-8222-222222222222";
    const key = "0f8fad5b-d9cb-469f-a165-70867728950e";
    expect(isOwnUploadPath(`${me}/${key}.pdf`, me)).toBe(true);
    expect(isOwnUploadPath(`${other}/${key}.pdf`, me)).toBe(false);
    expect(isOwnUploadPath(`${me}/../${other}/${key}.pdf`, me)).toBe(false);
    expect(isOwnUploadPath(`${me}/${key}.exe`, me)).toBe(false);
    expect(isOwnUploadPath(`${me}/${key}.pdf/extra`, me)).toBe(false);
    expect(isOwnUploadPath(`${me}/passport.pdf`, me)).toBe(false);
    expect(isOwnUploadPath(undefined, me)).toBe(false);
  });
});

describe("immigration validation", () => {
  it("accepts a minimal case and normalises empty fields to null", () => {
    const r = caseSchema.parse({ applicationType: "work_permit", currentStage: "preparing_documents", voivodeship: "", title: "" });
    expect(r.voivodeship).toBeNull();
    expect(r.title).toBeNull();
  });
  it("requires an application type and rejects unknown voivodeships", () => {
    const r = caseSchema.safeParse({ currentStage: "under_review", voivodeship: "atlantis" });
    expect(r.success).toBe(false);
    const fields = r.success ? [] : r.error.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["applicationType", "voivodeship"]));
  });
  it("has no passport or PESEL fields", () => {
    const keys = Object.keys(caseSchema.shape);
    expect(keys.some((k) => /passport|pesel/i.test(k))).toBe(false);
  });
  it("stores a date-only reminder at 09:00 Warsaw time", () => {
    const r = reminderSchema.parse({ type: "appointment", title: "Fingerprints", dueAt: "2026-12-10" });
    expect(r.dueAt).toBe("2026-12-10T08:00:00.000Z");
    expect(r.notifyDaysBefore).toBe(3);
  });
  it("rejects reminders without a valid date", () => {
    expect(reminderSchema.safeParse({ type: "appointment", title: "x", dueAt: "2026-02-31" }).success).toBe(false);
    expect(reminderSchema.safeParse({ type: "appointment", title: "x", dueAt: "" }).success).toBe(false);
  });
  it("validates checklist templates and document metadata", () => {
    expect(checklistSchema.safeParse({ title: "Docs", template: "made_up" }).success).toBe(false);
    expect(documentMetaSchema.safeParse({ title: "Contract", category: "employment_contract", caseId: "not-a-uuid" }).success).toBe(false);
  });
});

describe("templates are translated in every language", () => {
  for (const locale of locales) {
    it(`${locale}: every template and plan item has text`, () => {
      const m = messages[locale];
      for (const [key, items] of Object.entries(CHECKLIST_TEMPLATES)) {
        const labels = m.checklists.templates[key as keyof typeof CHECKLIST_TEMPLATES].items as Record<string, string>;
        for (const item of items) expect(labels[item], `${locale} ${key}.${item}`).toBeTruthy();
      }
      for (const group of PLAN_TEMPLATE) {
        for (const item of group.items) expect((m.myPlan.items as Record<string, string>)[item], `${locale} plan.${item}`).toBeTruthy();
      }
    });
  }
});
