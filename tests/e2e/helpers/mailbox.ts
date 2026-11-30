/**
 * Reads emails captured by Mailpit (the local Supabase email catcher).
 * Only used when MAILPIT_URL is set (local stack / CI), never against production.
 */
const MAILPIT = process.env.MAILPIT_URL;

export const mailboxAvailable = Boolean(MAILPIT);

export async function latestLinkFor(email: string, { subject, timeoutMs = 15_000 }: { subject?: RegExp; timeoutMs?: number } = {}): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const data = (await res.json()) as { messages: { ID: string; Subject: string }[] };
    const msg = data.messages.find((m) => !subject || subject.test(m.Subject));
    if (msg) {
      const full = (await (await fetch(`${MAILPIT}/api/v1/message/${msg.ID}`)).json()) as { HTML: string; Text: string };
      const body = full.HTML || full.Text;
      const match = body.match(/href="([^"]*\/auth\/v1\/verify[^"]*)"/) ?? body.match(/(https?:\/\/\S*\/auth\/v1\/verify\S*)/);
      if (match) return match[1]!.replace(/&amp;/g, "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No email for ${email}`);
}
