/**
 * Date helpers. SettleMate starts in Warsaw, so appointment times entered in a
 * <input type="datetime-local"> are read as Polish wall-clock time, whatever the
 * server's own time zone is. Date-only fields (YYYY-MM-DD) carry no time zone.
 */
export const APP_TIME_ZONE = "Europe/Warsaw";

/** Offset of `timeZone` from UTC at the given instant, in minutes (e.g. +60 for CET). */
function offsetMinutes(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - instant.getTime()) / 60000);
}

/** "2026-12-01T10:30" in Warsaw time → ISO instant. Returns null for invalid input. */
export function zonedLocalToIso(value: string, timeZone = APP_TIME_ZONE): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number) as [number, number, number, number, number, number];
  const naiveUtc = Date.UTC(y, mo - 1, d, h, mi);
  const check = new Date(naiveUtc);
  // Reject impossible values such as 2026-02-30 or 25:00 instead of rolling them over.
  if (Number.isNaN(naiveUtc) || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d || h > 23 || mi > 59) return null;
  // Two passes handle the hour around a DST change.
  let guess = naiveUtc - offsetMinutes(new Date(naiveUtc), timeZone) * 60000;
  guess = naiveUtc - offsetMinutes(new Date(guess), timeZone) * 60000;
  return new Date(guess).toISOString();
}

/** ISO instant → "YYYY-MM-DDTHH:mm" in Warsaw time, for datetime-local inputs. */
export function isoToZonedLocal(iso: string | null | undefined, timeZone = APP_TIME_ZONE): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const local = new Date(d.getTime() + offsetMinutes(d, timeZone) * 60000);
  return local.toISOString().slice(0, 16);
}

/** Today's date (YYYY-MM-DD) in Warsaw. */
export function todayInZone(timeZone = APP_TIME_ZONE, now = new Date()): string {
  return isoToZonedLocal(now.toISOString(), timeZone).slice(0, 10);
}

export function formatters(htmlLang: string) {
  return {
    /** For YYYY-MM-DD values: formatted in UTC so the calendar day never shifts. */
    date: new Intl.DateTimeFormat(htmlLang, { dateStyle: "medium", timeZone: "UTC" }),
    /** For instants (appointments, reminders): shown in Warsaw time. */
    dateTime: new Intl.DateTimeFormat(htmlLang, { dateStyle: "medium", timeStyle: "short", timeZone: APP_TIME_ZONE }),
    instantDate: new Intl.DateTimeFormat(htmlLang, { dateStyle: "medium", timeZone: APP_TIME_ZONE }),
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
