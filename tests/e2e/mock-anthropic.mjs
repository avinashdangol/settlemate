/**
 * A tiny stand-in for the Anthropic Messages API, used only by the e2e tests
 * (start the app with ANTHROPIC_BASE_URL=http://localhost:4010 and any
 * ANTHROPIC_API_KEY). It checks the request shape the assistant must send and
 * streams a fixed answer as server-sent events. It is never used in production.
 *
 *   node tests/e2e/mock-anthropic.mjs [port]
 */
import http from "node:http";

const port = Number(process.argv[2] ?? process.env.MOCK_ANTHROPIC_PORT ?? 4010);

function answerFor(question, turns) {
  if (/refuse-me/.test(question)) return null;
  const follow = turns > 1 ? " (follow-up: I can see our earlier messages)" : "";
  return [
    `### Registering your address${follow}`,
    "",
    "Non-EU citizens must register within **4 days** of moving in [[guide:register-your-address]].",
    "",
    "- Bring your passport and rental agreement",
    "- Ask the landlord to sign the form [[guide:not-a-real-guide]]",
    "",
    "Official page: https://gov.pl/web/gov/zamelduj-sie-na-pobyt-staly-dla-cudzoziemcow and a made-up one: https://example.com/fake-office.",
  ].join("\n");
}

const sse = (res, event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify({ type: event, ...data })}\n\n`);

http
  .createServer((req, res) => {
    if (req.method !== "POST" || !req.url?.startsWith("/v1/messages")) {
      res.writeHead(404).end();
      return;
    }
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      const body = JSON.parse(raw);
      const problems = [];
      if (!String(req.headers["anthropic-beta"] ?? "").includes("server-side-fallback-2026-07-01")) problems.push("missing fallback beta header");
      if (body.fallbacks !== "default") problems.push("fallbacks must be 'default'");
      if (!body.stream) problems.push("must stream");
      if (body.thinking?.type === "disabled" || body.thinking?.budget_tokens) problems.push("thinking must be adaptive");
      if (!Array.isArray(body.system) || !body.system[0]?.cache_control) problems.push("stable system block must be cached");
      if (!String(body.system?.[0]?.text ?? "").includes('<guide slug="register-your-address"')) problems.push("guide library missing");
      if (body.messages?.[0]?.role !== "user") problems.push("first message must be from the user");
      if (problems.length) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: problems.join("; ") } }));
        return;
      }

      const last = body.messages.at(-1);
      const question = typeof last.content === "string" ? last.content : "";
      const turns = body.messages.filter((m) => m.role === "user").length;
      const text = answerFor(question, turns);
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
      const message = { id: "msg_mock", type: "message", role: "assistant", model: body.model, content: [], stop_reason: null, usage: { input_tokens: 1200, output_tokens: 0 } };
      sse(res, "message_start", { message });
      if (text === null) {
        sse(res, "message_delta", { delta: { stop_reason: "refusal", stop_sequence: null }, usage: { output_tokens: 0 } });
        sse(res, "message_stop", {});
        res.end();
        return;
      }
      sse(res, "content_block_start", { index: 0, content_block: { type: "text", text: "" } });
      const chunks = text.match(/[\s\S]{1,24}/g) ?? [];
      let i = 0;
      const tick = setInterval(() => {
        if (i < chunks.length) {
          sse(res, "content_block_delta", { index: 0, delta: { type: "text_delta", text: chunks[i++] } });
          return;
        }
        clearInterval(tick);
        sse(res, "content_block_stop", { index: 0 });
        sse(res, "message_delta", { delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 180 } });
        sse(res, "message_stop", {});
        res.end();
      }, 15);
    });
  })
  .listen(port, () => console.log(`mock anthropic on :${port}`));
