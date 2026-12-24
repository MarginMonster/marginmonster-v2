// Direct Anthropic Messages API client via fetch — no SDK.
// The @anthropic-ai/sdk package doesn't bundle reliably in the Vite/Remix
// SSR build (its internal fetch shim throws a generic "Connection error"),
// so we call the HTTP API directly. This also surfaces real status codes.

import { fetchRetry } from "./http-retry.server";
import { withThreadCap } from "./ffmpeg-threads.ts";

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";

export interface AnthropicOptions {
  model?: string;
  maxTokens?: number;
  /** Force a structured-JSON answer via one forced tool call. The Claude-5
   *  family REJECTS assistant-message prefill (the old "{" trick → 400), and
   *  left to free text sonnet-5 often answers in prose; a forced tool_choice is
   *  the supported way to guarantee a JSON object. Pass the field schema; the
   *  model is compelled to call the tool, and anthropicText returns
   *  JSON.stringify(tool input) so callers parse the string exactly as before. */
  jsonSchema?: {
    name?: string;
    schema: Record<string, unknown>;
    /** what the tool is for, in the model's words (default: a structured answer, filled in for real) */
    description?: string;
    /** STRICT TOOL USE (2026-12-13): the answer is held to the schema exactly — a list where a list is asked for, never a
     *  string holding a placeholder (the live house direction came back {"moments": "{\"value\": \"placeholder\"}"}). A
     *  request the API refuses for its schema (400) is sent once more without it, so strict can never cost an answer. */
    strict?: boolean;
  };
  /** THE THINKING WRITER (the owner, 2026-12-18: "Do the writer upgrade, thinking, make sure it knows the deal"). Set, the
   *  call runs on Claude Opus 5.5 with ADAPTIVE THINKING at this effort: it plans and checks before it answers. Opus 5.5
   *  refuses a forced tool call, so the JSON comes back through output_config.format (structured outputs) instead — the
   *  caller still gets a JSON string. Refused by the API for its schema, the same ask goes once more as plain JSON text.
   *  Any failure: the call runs exactly as before. Off: env THINKING_WRITER=off. */
  think?: "low" | "medium" | "high" | "xhigh" | "max";
  /** (with `think`) the model that thinks; none: the thinking writer's own. An acted film's writer has the strongest there is (the owner, 12-23: "Regardless of cost") */
  thinkModel?: string;
}

/** claude-sonnet-5 runs ADAPTIVE THINKING by default when the request has no
 *  `thinking` field, and max_tokens caps thinking + visible text TOGETHER. At
 *  our small budgets the model was spending most of the budget thinking and
 *  the visible answer came out empty (looked like a refusal) or truncated
 *  mid-sentence — the "Every t." two-word ad script, the water-bottle scripts
 *  that "refused" four times, and the original truncated-JSON gate verdicts
 *  were all this one default. Our calls are short structured outputs (30-word
 *  scripts, JSON verdicts); they don't need thinking, they need the budget.
 *  Sonnet 5 accepts an explicit disabled; other models we use keep their
 *  default behaviour, so only sonnet-5 gets the field.
 *
 *  EXCEPTION: pass an `effort` ("low"/"medium"/"high") to ENABLE thinking for a
 *  call that genuinely benefits (the Helpurr chat, which has a big max_tokens).
 *  sonnet-5 uses ADAPTIVE thinking (thinking.type.adaptive + output_config.effort),
 *  NOT the classic enabled+budget_tokens. The structured/vision/extraction calls
 *  pass no effort and stay disabled, so the empty-answer regression above never
 *  recurs — it was only ever those. */
function thinkingFieldFor(model: string, effort?: string): Record<string, unknown> {
  // (Claude Opus 5 runs adaptive thinking unless told otherwise, and a forced tool call — how this helper gets JSON back —
  //  needs thinking off: the same as Sonnet 5. Opus 5.5 is NOT this: it refuses forced tool calls outright.)
  if (!model.startsWith("claude-sonnet-5") && model !== "claude-opus-5") return {};
  if (effort) return { thinking: { type: "adaptive" }, output_config: { effort } };
  return { thinking: { type: "disabled" } };
}

export async function anthropicText(
  prompt: string,
  opts: AnthropicOptions = {}
): Promise<string> {
  if (opts.think && (process.env.THINKING_WRITER || "").trim().toLowerCase() !== "off") {
    try { return await anthropicThinking(prompt, opts); }
    catch (e) { console.error(`[anthropic] thinking writer failed (${e instanceof Error ? e.message.slice(0, 200) : e}) — the call runs as before`); }
  }
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "Server is missing ANTHROPIC_API_KEY. Add it in Render → Environment, then redeploy."
    );
  }
  // Guard against a masked/hidden value being pasted (bullets, smart quotes,
  // etc.) — API keys are plain ASCII. This produces a clear message instead of
  // a cryptic ByteString error.
  if (!/^[\x20-\x7E]+$/.test(key)) {
    throw new Error(
      "ANTHROPIC_API_KEY contains non-standard characters (it looks like the masked •••• value was copied). " +
        "Go to console.anthropic.com/settings/keys, copy the REAL key, and paste it into Render → Environment."
    );
  }

  const model = opts.model || "claude-haiku-4-5-20251001";
  const maxTokens = opts.maxTokens || 1024;

  // Retried: this is the FIRST step of every paid pipeline (the script), and a
  // single 429/529/5xx here terminal-failed a pre-paid job before a cent of
  // provider spend had bought anything. fetchRetry honours retry-after and
  // returns the final response, so the error formatting below is unchanged.
  let res: Response;
  try {
    res = await fetchRetry(
      ANTHROPIC_URL,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          ...thinkingFieldFor(model),
          ...(opts.jsonSchema
            ? {
                tools: [
                  {
                    name: opts.jsonSchema.name || "emit",
                    description: opts.jsonSchema.description || "Return the requested ad-copy fields as structured JSON.",
                    input_schema: opts.jsonSchema.schema,
                    ...(opts.jsonSchema.strict ? { strict: true } : {}),
                  },
                ],
                tool_choice: { type: "tool", name: opts.jsonSchema.name || "emit" },
              }
            : {}),
          messages: [{ role: "user", content: prompt }],
        }),
      },
      { label: "anthropic", attempts: 5, totalCapMs: 90_000 }
    );
  } catch (e) {
    throw new Error(
      `Network error reaching Anthropic: ${e instanceof Error ? e.message : String(e)}`
    );
  }

  const bodyText = await res.text();
  // (a strict schema the API will not take: the same request once more, as it always was)
  if (!res.ok && res.status === 400 && opts.jsonSchema?.strict) {
    console.error(`[anthropic] strict tool use refused (${bodyText.slice(0, 160)}) — asked again without it`);
    return anthropicText(prompt, { ...opts, jsonSchema: { ...opts.jsonSchema, strict: false } });
  }
  if (!res.ok) {
    throw new Error(`Anthropic API ${res.status}: ${bodyText.slice(0, 400)}`);
  }

  let json: { content?: Array<{ type: string; text?: string; input?: unknown }> };
  try {
    json = JSON.parse(bodyText);
  } catch {
    throw new Error("Anthropic returned invalid JSON");
  }

  // Forced tool call: the structured object is the tool_use block's `input`.
  // Hand it back as a JSON string so callers' existing parse path is unchanged.
  if (opts.jsonSchema) {
    const tu = json.content?.find((c) => c.type === "tool_use");
    const outText = tu && tu.input !== undefined ? JSON.stringify(tu.input) : "";
    if (prompt.length > 1500) recordWriterCall({ name: opts.jsonSchema.name || "emit", model, effort: "no thinking", way: "forced tool call", seconds: 0, tokensOut: 0, prompt, schema: JSON.stringify(opts.jsonSchema.schema), answer: outText });
    return outText;
  }

  const block = json.content?.find((c) => c.type === "text");
  return block?.text || "";
}

export interface ToolDef {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}
export type ChatMsg = { role: "user" | "assistant"; content: unknown };
/** A system prompt is either a plain string or an array of text blocks — the
 *  latter lets a caller mark a stable prefix with cache_control for prompt
 *  caching (the volatile tail goes in a later, uncached block). */
export type SystemBlock = { type: "text"; text: string; cache_control?: { type: "ephemeral" } };
export type SystemParam = string | SystemBlock[];

/** Approximate location handed to the hosted web_search tool so LOCAL queries
 *  (weather, "near me") resolve instead of failing for lack of a place. All
 *  fields optional; this is Anthropic's user_location shape. */
export interface WebSearchUserLocation { type: "approximate"; city?: string; region?: string; country?: string; timezone?: string }
/** Build the hosted web_search tool entry (empty when disabled). */
function webSearchTool(maxUses?: number, loc?: WebSearchUserLocation): Record<string, unknown>[] {
  if (!maxUses || maxUses <= 0) return [];
  const t: Record<string, unknown> = { type: "web_search_20250305", name: "web_search", max_uses: maxUses };
  if (loc) t.user_location = loc;
  return [t];
}

/** Multi-turn TOOL-USE loop. Sends the conversation with the given tools; when
 *  the model calls a tool, runs it via `runTool`, feeds the result back, and
 *  repeats up to `maxRounds` until the model returns a final text answer. Same
 *  raw-fetch client + retry as anthropicText. The caller decides what the tools
 *  do — keep them READ-ONLY and this loop is safe. Returns the final text (or
 *  the best text seen if it runs out of rounds). */
export async function anthropicToolLoop(opts: {
  system: SystemParam;
  messages: ChatMsg[];
  tools: ToolDef[];
  runTool: (name: string, input: Record<string, unknown>) => Promise<string>;
  model?: string;
  maxTokens?: number;
  maxRounds?: number;
  /** Enable adaptive thinking at this effort (sonnet-5 only; needs maxTokens
   *  comfortably high). The loop already pushes the full content back, so
   *  thinking blocks are preserved across tool rounds automatically. */
  thinkingEffort?: string;
  /** Give the model Anthropic's hosted web-search tool, capped at this many
   *  searches per turn (0/undefined = off). The search runs SERVER-SIDE inside
   *  the same request — no client runTool — so results and citations come back
   *  in the same response; stop_reason "pause_turn" is handled below. */
  webSearchMaxUses?: number;
  /** Approximate location for the web_search tool so weather/"near me" resolve. */
  webSearchUserLocation?: WebSearchUserLocation;
}): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new Error("ANTHROPIC_API_KEY not set");
  const model = opts.model || "claude-haiku-4-5-20251001";
  const maxTokens = opts.maxTokens || 700;
  const maxRounds = Math.max(1, opts.maxRounds ?? 5);
  const messages: ChatMsg[] = [...opts.messages];
  const reqTools: unknown[] = [...opts.tools, ...webSearchTool(opts.webSearchMaxUses, opts.webSearchUserLocation)];

  let lastText = "";
  for (let round = 0; round < maxRounds; round++) {
    let res: Response;
    try {
      res = await fetchRetry(
        ANTHROPIC_URL,
        {
          method: "POST",
          headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
          body: JSON.stringify({
            model,
            max_tokens: maxTokens,
            ...thinkingFieldFor(model, opts.thinkingEffort),
            system: opts.system,
            ...(reqTools.length ? { tools: reqTools } : {}),
            messages,
          }),
        },
        { label: "anthropic-tools", attempts: 5, totalCapMs: 90_000 }
      );
    } catch (e) {
      throw new Error(`Network error reaching Anthropic: ${e instanceof Error ? e.message : String(e)}`);
    }
    const bodyText = await res.text();
    if (!res.ok) throw new Error(`Anthropic API ${res.status}: ${bodyText.slice(0, 400)}`);
    let json: { stop_reason?: string; content?: Array<{ type: string; text?: string; id?: string; name?: string; input?: unknown }> };
    try { json = JSON.parse(bodyText); } catch { throw new Error("Anthropic returned invalid JSON"); }
    const content = json.content || [];
    const text = content.filter((c) => c.type === "text").map((c) => c.text || "").join("").trim();
    if (text) lastText = text;

    // Server tool (web search) can pause a long turn; resend the content to
    // resume. The full content already carries the server_tool_use +
    // web_search_tool_result blocks, so just push it back and continue.
    if (json.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content });
      continue;
    }

    if (json.stop_reason === "tool_use") {
      messages.push({ role: "assistant", content });
      const results: Array<{ type: string; tool_use_id: string; content: string }> = [];
      for (const block of content) {
        if (block.type === "tool_use" && block.id && block.name) {
          let out = "";
          try { out = await opts.runTool(block.name, (block.input as Record<string, unknown>) || {}); }
          catch (e) { out = `Error running ${block.name}: ${e instanceof Error ? e.message.slice(0, 200) : "failed"}`; }
          results.push({ type: "tool_result", tool_use_id: block.id, content: (out || "(no data)").slice(0, 6000) });
        }
      }
      if (!results.length) break;
      messages.push({ role: "user", content: results });
      continue;
    }
    return lastText;
  }
  return lastText;
}

/** STREAMING variant of anthropicToolLoop. Same multi-round tool loop, but asks
 *  the API to stream and forwards each visible text delta to onText as it lands;
 *  onStatus fires with a tool name when a round decides to call one (so the UI
 *  can show "Pulling your numbers…" instead of a dead spinner). Runs each tool
 *  on content_block_stop, then continues — the next round streams its text too.
 *  Returns the full accumulated visible text. Uses a plain fetch (no retry); the
 *  caller falls back to the retried non-streaming loop on any throw. */
export async function anthropicToolLoopStream(opts: {
  system: SystemParam;
  messages: ChatMsg[];
  tools: ToolDef[];
  runTool: (name: string, input: Record<string, unknown>) => Promise<string>;
  model?: string;
  maxTokens?: number;
  maxRounds?: number;
  onText: (delta: string) => void;
  onStatus?: (toolName: string) => void;
  /** Enable adaptive thinking at this effort (sonnet-5 only; maxTokens kept high).
   *  Thinking deltas are NOT forwarded as visible text; thinking blocks are
   *  accumulated with their signature and preserved in the assistant turn across
   *  tool rounds (the API requires this). */
  thinkingEffort?: string;
  /** Give the model Anthropic's hosted web-search tool, capped at this many
   *  searches per turn (0/undefined = off). Runs SERVER-SIDE inside the request —
   *  no client runTool — so onStatus fires "web_search", results+citations arrive
   *  in the same stream, and the server_tool_use / web_search_tool_result blocks
   *  are preserved so a mixed tool turn or a pause_turn resumes cleanly. */
  webSearchMaxUses?: number;
  /** Approximate location for the web_search tool so weather/"near me" resolve. */
  webSearchUserLocation?: WebSearchUserLocation;
}): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new Error("ANTHROPIC_API_KEY not set");
  const model = opts.model || "claude-haiku-4-5-20251001";
  const maxTokens = opts.maxTokens || 700;
  const maxRounds = Math.max(1, opts.maxRounds ?? 5);
  const messages: ChatMsg[] = [...opts.messages];
  const reqTools: unknown[] = [...opts.tools, ...webSearchTool(opts.webSearchMaxUses, opts.webSearchUserLocation)];
  let full = "";

  for (let round = 0; round < maxRounds; round++) {
    const res = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        ...thinkingFieldFor(model, opts.thinkingEffort),
        system: opts.system,
        ...(reqTools.length ? { tools: reqTools } : {}),
        messages,
        stream: true,
      }),
    });
    if (!res.ok || !res.body) {
      const t = await res.text().catch(() => "");
      throw new Error(`Anthropic stream ${res.status}: ${t.slice(0, 200)}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    let stopReason = "";
    // content blocks accumulated by index (text / tool_use / thinking /
    // redacted_thinking / server_tool_use / web_search_tool_result)
    const blocks: Record<number, { type: string; text?: string; id?: string; name?: string; jsonBuf?: string; thinkingText?: string; signature?: string; data?: string; toolUseId?: string; resultContent?: unknown }> = {};
    let finished = false;

    while (!finished) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let sep: number;
      while ((sep = buf.indexOf("\n\n")) !== -1) {
        const frame = buf.slice(0, sep);
        buf = buf.slice(sep + 2);
        const dataLine = frame.split("\n").find((l) => l.startsWith("data:"));
        if (!dataLine) continue;
        const dataStr = dataLine.slice(5).trim();
        if (!dataStr) continue;
        let ev: { type?: string; index?: number; delta?: { type?: string; text?: string; partial_json?: string; stop_reason?: string; thinking?: string; signature?: string }; content_block?: { type?: string; id?: string; name?: string; data?: string; tool_use_id?: string; content?: unknown }; error?: unknown };
        try { ev = JSON.parse(dataStr); } catch { continue; }
        switch (ev.type) {
          case "content_block_start": {
            const b = ev.content_block || {};
            blocks[ev.index ?? 0] = {
              type: b.type || "",
              text: b.type === "text" ? "" : undefined,
              id: b.id, name: b.name,
              // server_tool_use streams its query as input_json just like tool_use
              jsonBuf: (b.type === "tool_use" || b.type === "server_tool_use") ? "" : undefined,
              thinkingText: b.type === "thinking" ? "" : undefined,
              signature: b.type === "thinking" ? "" : undefined,
              data: b.type === "redacted_thinking" ? (b.data || "") : undefined,
              // web_search_tool_result arrives whole (server-produced); keep it so
              // the assistant turn can be replayed on pause_turn / a mixed tool turn
              toolUseId: b.type === "web_search_tool_result" ? b.tool_use_id : undefined,
              resultContent: b.type === "web_search_tool_result" ? b.content : undefined,
            };
            if ((b.type === "tool_use" || b.type === "server_tool_use") && b.name && opts.onStatus) opts.onStatus(b.name);
            break;
          }
          case "content_block_delta": {
            const blk = blocks[ev.index ?? 0];
            if (!blk || !ev.delta) break;
            if (ev.delta.type === "text_delta" && typeof ev.delta.text === "string") {
              blk.text = (blk.text || "") + ev.delta.text;
              full += ev.delta.text;
              try { opts.onText(ev.delta.text); } catch { /* consumer closed */ }
            } else if (ev.delta.type === "input_json_delta" && typeof ev.delta.partial_json === "string") {
              blk.jsonBuf = (blk.jsonBuf || "") + ev.delta.partial_json;
            } else if (ev.delta.type === "thinking_delta" && typeof ev.delta.thinking === "string") {
              // Internal reasoning — accumulate (to preserve across tool rounds),
              // but do NOT forward to onText; it never shows in the bubble.
              blk.thinkingText = (blk.thinkingText || "") + ev.delta.thinking;
            } else if (ev.delta.type === "signature_delta" && typeof ev.delta.signature === "string") {
              blk.signature = (blk.signature || "") + ev.delta.signature;
            }
            break;
          }
          case "message_delta":
            if (ev.delta && ev.delta.stop_reason) stopReason = ev.delta.stop_reason;
            break;
          case "message_stop":
            finished = true;
            break;
          case "error":
            throw new Error(`Anthropic stream error: ${JSON.stringify(ev.error || ev).slice(0, 200)}`);
          default:
            break;
        }
      }
    }

    // Rebuild the assistant message content in block order. Thinking blocks come
    // FIRST (as the API emits them) and MUST be preserved with their signature
    // when continuing after a tool, or the next request is rejected.
    const content: Array<Record<string, unknown>> = [];
    for (const i of Object.keys(blocks).map(Number).sort((a, b) => a - b)) {
      const b = blocks[i];
      if (b.type === "thinking" && b.thinkingText) content.push({ type: "thinking", thinking: b.thinkingText, signature: b.signature || "" });
      else if (b.type === "redacted_thinking" && b.data) content.push({ type: "redacted_thinking", data: b.data });
      else if (b.type === "text" && b.text) content.push({ type: "text", text: b.text });
      else if (b.type === "tool_use" && b.id && b.name) {
        let input: Record<string, unknown> = {};
        try { input = b.jsonBuf ? JSON.parse(b.jsonBuf) : {}; } catch { input = {}; }
        content.push({ type: "tool_use", id: b.id, name: b.name, input });
      }
      // Hosted server tools (web search) — Anthropic runs them; we just replay the
      // blocks verbatim so a mixed tool turn / pause_turn keeps a valid history.
      else if (b.type === "server_tool_use" && b.id && b.name) {
        let input: Record<string, unknown> = {};
        try { input = b.jsonBuf ? JSON.parse(b.jsonBuf) : {}; } catch { input = {}; }
        content.push({ type: "server_tool_use", id: b.id, name: b.name, input });
      }
      else if (b.type === "web_search_tool_result" && b.toolUseId && b.resultContent !== undefined) {
        content.push({ type: "web_search_tool_result", tool_use_id: b.toolUseId, content: b.resultContent });
      }
    }

    // A server tool can pause a long turn; resend the accumulated content (which
    // carries the server_tool_use + result blocks) to resume — no user message.
    if (stopReason === "pause_turn" && content.length) {
      messages.push({ role: "assistant", content });
      continue;
    }

    if (stopReason === "tool_use") {
      messages.push({ role: "assistant", content });
      const results: Array<{ type: string; tool_use_id: string; content: string }> = [];
      for (const b of content) {
        if (b.type === "tool_use" && b.id && b.name) {
          let out = "";
          try { out = await opts.runTool(b.name as string, (b.input as Record<string, unknown>) || {}); }
          catch (e) { out = `Error running ${String(b.name)}: ${e instanceof Error ? e.message.slice(0, 200) : "failed"}`; }
          results.push({ type: "tool_result", tool_use_id: b.id as string, content: (out || "(no data)").slice(0, 6000) });
        }
      }
      if (!results.length) break;
      messages.push({ role: "user", content: results });
      continue;
    }
    return full;
  }
  return full;
}

/** Shopify CDN serves ORIGINALS — routinely past the API's 8000px image
 *  limit — and a ten-product sweep lost three products to 400s because of it.
 *  Worse, the production gate swallows that 400 as a QA outage and passes the
 *  frame, so any merchant with big product photos was silently ungated. The
 *  CDN resizes on request; ask it for a vision-sized rendition. */
export function visionSafeUrl(url: string): string {
  try {
    const u = new URL(url);
    if (/(^|\.)cdn\.shopify\.com$/i.test(u.hostname) && !u.searchParams.has("width")) {
      u.searchParams.set("width", "1568");
      return u.toString();
    }
  } catch { /* not a URL we can improve */ }
  return url;
}

/** What image format are these bytes ACTUALLY in? Magic numbers only —
 *  extensions and content-type headers both lie (see anthropicVision). */
function sniffImageType(b64: string): string | null {
  try {
    const head = Buffer.from(b64.slice(0, 24), "base64");
    if (head[0] === 0xff && head[1] === 0xd8) return "image/jpeg";
    if (head[0] === 0x89 && head[1] === 0x50) return "image/png";
    if (head[0] === 0x47 && head[1] === 0x49) return "image/gif";
    if (head.subarray(0, 4).toString("latin1") === "RIFF" && head.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  } catch { /* unreadable → keep the caller's label */ }
  return null;
}

/** The API accepts only JPEG/PNG/GIF/WebP. Anything else — Shopify's CDN
 *  has started serving AVIF from .jpg URLs — gets re-encoded to JPEG via
 *  ffmpeg, which every deployment of this app already carries (full build in
 *  the prod image, system binary in CI, ffmpeg-static as fallback). Five of
 *  six judge verdicts died on AVIF in one sweep; correct labelling can't fix
 *  bytes the API won't take. On any conversion failure the original bytes go
 *  through unchanged — no worse than before. */
async function toSupportedImage(b64: string, claimed: string): Promise<{ media: string; data: string }> {
  const sniffed = sniffImageType(b64);
  if (sniffed) return { media: sniffed, data: b64 };
  try {
    const fs = await import("node:fs");
    const os = await import("node:os");
    const path = await import("node:path");
    const { spawnSync } = await import("node:child_process");
    let bin = ["/usr/bin/ffmpeg", "/usr/local/bin/ffmpeg"].find((p) => fs.existsSync(p)) || "";
    if (!bin) bin = ((await import("ffmpeg-static")) as unknown as { default?: string }).default || "";
    if (!bin) return { media: claimed, data: b64 };
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vimg-"));
    try {
      const src = path.join(dir, "in.bin");
      const dst = path.join(dir, "out.jpg");
      fs.writeFileSync(src, Buffer.from(b64, "base64"));
      // capped like every ffmpeg run (ffmpeg-threads.ts: one decoding thread an input, two for the encoder; ffprobe untouched)
      const r = spawnSync(bin, withThreadCap(["-y", "-i", src, "-frames:v", "1", "-q:v", "3", dst]), { timeout: 30_000 });
      if (r.status === 0 && fs.existsSync(dst)) {
        const out = fs.readFileSync(dst);
        if (out.length > 1_000) return { media: "image/jpeg", data: out.toString("base64") };
      }
      console.error("[anthropic:vision] unsupported image could not be re-encoded — sending as-is");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  } catch (e) {
    console.error("[anthropic:vision] image re-encode failed:", e instanceof Error ? e.message : e);
  }
  return { media: claimed, data: b64 };
}

/** Vision call — same raw-fetch client, with image URLs attached. Used by the
 *  image-ad QA gate to score product fidelity before a still ships.
 *
 *  Accepts `data:image/...;base64,...` alongside http(s) URLs. Frames we build
 *  ourselves — an ffmpeg composite, say — live on the render disk before they
 *  have a public address, and outside production there may be no public
 *  address at all. Those still have to be gradeable, so they go up inline. */
export async function anthropicVision(
  prompt: string,
  imageUrls: string[],
  opts: AnthropicOptions = {}
): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new Error("ANTHROPIC_API_KEY not set");
  const model = opts.model || "claude-haiku-4-5-20251001";
  const content: unknown[] = await Promise.all(imageUrls.map(async (url) => {
    const inline = /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(url);
    if (inline) {
      // Trust the BYTES over the caller's label: Shopify's CDN serves WebP —
      // and now AVIF — from .jpg URLs, callers hardcode "data:image/jpeg",
      // and the API rejects a mislabelled or unsupported body outright. Sniff
      // the real format; anything the API can't take (AVIF) gets re-encoded.
      const img = await toSupportedImage(inline[2], inline[1].toLowerCase());
      return { type: "image", source: { type: "base64", media_type: img.media, data: img.data } };
    }
    return { type: "image", source: { type: "url", url: visionSafeUrl(url) } };
  }));
  content.push({ type: "text", text: prompt });
  // Retried, like anthropicText beside it. This was a bare fetch: no retry, no
  // 429 handling, no per-attempt timeout. Every vision call in the product is a
  // QUALITY GATE, and the gates now fail CLOSED — so a single transient 429 no
  // longer just cost a check, it marked a good ad `degraded` and skipped its
  // remediation. The judge deserves the same five attempts the writer gets.
  let res: Response;
  try {
    res = await fetchRetry(
      ANTHROPIC_URL,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: opts.maxTokens || 500,
          ...thinkingFieldFor(model),
          messages: [{ role: "user", content }],
        }),
      },
      { label: "anthropic-vision", attempts: 5, totalCapMs: 90_000 }
    );
  } catch (e) {
    throw new Error(`Network error reaching Anthropic: ${e instanceof Error ? e.message : String(e)}`);
  }
  const bodyText = await res.text();
  if (!res.ok) throw new Error(`Anthropic API ${res.status}: ${bodyText.slice(0, 300)}`);
  let json: { content?: Array<{ type: string; text?: string }> };
  try {
    json = JSON.parse(bodyText) as { content?: Array<{ type: string; text?: string }> };
  } catch {
    throw new Error("Anthropic returned invalid JSON");
  }
  return json.content?.find((c) => c.type === "text")?.text || "";
}

/** THE THINKING CALL (see AnthropicOptions.think): Opus 5.5, adaptive thinking, the JSON held to the schema by structured
 *  outputs. Long thinking takes minutes, so one attempt may run up to 7 minutes. */
/** schemas the API refused once ("Schema is too complex") — asked as plain JSON from then on, no wasted call */
const plainSchemas = new Set<string>();
async function anthropicThinking(prompt: string, opts: AnthropicOptions, plain = false): Promise<string> {
  if (!plain && opts.jsonSchema && plainSchemas.has(opts.jsonSchema.name || "emit")) plain = true;
  const key = (process.env.ANTHROPIC_API_KEY || "").trim();
  if (!key) throw new Error("no ANTHROPIC_API_KEY");
  const model = opts.thinkModel || (process.env.THINKING_WRITER_MODEL || "").trim() || "claude-sonnet-5-5"; // (the owner, 12-18: "Now that the writer is live, sonnet can likely handle it and should be faster")
  // (structured outputs want every object closed — 'additionalProperties' must be explicitly false: the first live call, 12-18)
  const closed = (v: unknown): unknown => Array.isArray(v) ? v.map(closed) : v && typeof v === "object"
    ? Object.fromEntries([...Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, closed(x)]), ...((v as { type?: unknown }).type === "object" ? [["additionalProperties", false]] : [])])
    : v;
  const schema = opts.jsonSchema?.schema ? (closed(opts.jsonSchema.schema) as Record<string, unknown>) : undefined;
  const ask = schema && plain
    ? `${prompt}\n\nAnswer with ONLY one JSON object matching this JSON Schema — no other text:\n${JSON.stringify(schema)}`
    : prompt;
  const t0 = Date.now();
  const res = await fetchRetry(ANTHROPIC_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-beta": "server-side-fallback-2026-07-01" },
    body: JSON.stringify({
      model,
      max_tokens: Math.max(opts.maxTokens || 0, 48000),
      thinking: { type: "adaptive" },
      output_config: { effort: opts.think, ...(schema && !plain ? { format: { type: "json_schema", schema } } : {}) },
      fallbacks: "default",
      messages: [{ role: "user", content: ask }],
    }),
  }, { label: "anthropic-think", attempts: 3, totalCapMs: 60_000, timeoutMs: 420_000 });
  const bodyText = await res.text();
  if (!res.ok && res.status === 400 && schema && !plain) {
    plainSchemas.add(opts.jsonSchema?.name || "emit");
    console.error(`[anthropic] thinking writer: the schema was refused (${bodyText.slice(0, 200)}) — asked as plain JSON`);
    return anthropicThinking(prompt, opts, true);
  }
  if (!res.ok) throw new Error(`Anthropic API ${res.status}: ${bodyText.slice(0, 300)}`);
  const json = JSON.parse(bodyText) as { stop_reason?: string; content?: Array<{ type: string; text?: string }>; usage?: { output_tokens?: number } };
  if (json.stop_reason === "refusal") throw new Error("refused");
  // (CUT OFF IS SAID — 12-18: the writer spent every token thinking and the script never finished; the log only said "32000 tokens out")
  if (json.stop_reason === "max_tokens") { console.error(`[anthropic] thinking writer (${model}, ${opts.think}): CUT OFF at ${json.usage?.output_tokens ?? "?"} tokens after ${Math.round((Date.now() - t0) / 1000)} s — the old writer takes over`); throw new Error("cut off at max_tokens"); }
  const text = (json.content || []).filter((c) => c.type === "text").map((c) => c.text || "").join("").trim();
  recordWriterCall({ name: opts.jsonSchema?.name || "text", model, effort: String(opts.think), way: schema ? (plain ? "plain JSON asked in the prompt" : "structured output (json_schema)") : "text", seconds: Math.round((Date.now() - t0) / 1000), tokensOut: json.usage?.output_tokens ?? 0, prompt: ask, schema: schema ? JSON.stringify(schema) : "", answer: text });
  console.log(`[anthropic] thinking writer (${model}, ${opts.think}): ${Math.round((Date.now() - t0) / 1000)} s, ${json.usage?.output_tokens ?? "?"} tokens out`);
  if (!schema) return text;
  const a = text.indexOf("{"), b = text.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("no JSON in the answer");
  const out = text.slice(a, b + 1);
  JSON.parse(out);
  return out;
}

/** WHAT THE WRITERS WERE TOLD (the owner, 2026-12-18: "I WANT TO SEE what is said to the thinking writer at every call and
 *  how its structured"). The last calls of this process, whole — read by the admin-only page /web/lab/writer. Kept in
 *  memory only; a restart clears it. */
export type WriterCall = { at: string; name: string; model: string; effort: string; way: string; seconds: number; tokensOut: number; prompt: string; schema: string; answer: string };
export const writerCalls: WriterCall[] = [];
function recordWriterCall(c: Omit<WriterCall, "at">): void {
  writerCalls.push({ at: new Date().toISOString(), ...c, answer: c.answer.slice(0, 20000) });
  while (writerCalls.length > 80) writerCalls.shift();
}
