// POST /api/chat — "Ask about my work" assistant for karthiksaraf.dev.
// Answers only from api/_corpus.js, with [id] citations the page turns into links.
import Anthropic from "@anthropic-ai/sdk";
import { SOURCES, SYSTEM_PROMPT } from "./_corpus.js";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the Vercel environment

const ALLOWED_ORIGINS = new Set([
  "https://karthiksaraf.dev",
  "https://www.karthiksaraf.dev",
  "http://localhost:3000",
]);
const MAX_QUESTION = 500;   // characters per user message
const MAX_TURNS = 6;        // most recent messages sent to the model
const PER_MINUTE = 6;       // per visitor
const PER_DAY = 40;         // per visitor
const INSTANCE_PER_DAY = 400; // per running instance, across all visitors

// Best-effort limits held in memory: each warm instance keeps its own counts.
// The hard backstop is the monthly spend limit set on the Anthropic Console.
const hits = new Map();
let day = new Date().toISOString().slice(0, 10);
let instanceCount = 0;

function limited(ip) {
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);
  if (today !== day) { day = today; instanceCount = 0; hits.clear(); }
  if (instanceCount >= INSTANCE_PER_DAY) return "The assistant is resting for today. Please email Karthik instead.";
  const h = hits.get(ip) || { recent: [], total: 0 };
  h.recent = h.recent.filter((t) => now - t < 60_000);
  if (h.recent.length >= PER_MINUTE) return "That's a lot of questions at once. Try again in a minute.";
  if (h.total >= PER_DAY) return "You've reached today's question limit. Email Karthik for anything else.";
  h.recent.push(now); h.total += 1; instanceCount += 1;
  hits.set(ip, h);
  return null;
}

function cleanMessages(raw) {
  if (!Array.isArray(raw)) return null;
  const msgs = raw.slice(-MAX_TURNS).map((m) => ({
    role: m && m.role === "assistant" ? "assistant" : "user",
    content: String((m && m.content) || "").slice(0, m && m.role === "assistant" ? 2000 : MAX_QUESTION).trim(),
  })).filter((m) => m.content);
  // The API expects the conversation to start with the user and end with the user.
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return null;
  return msgs;
}

export default async function handler(req, res) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.has(origin)) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") { res.setHeader("Access-Control-Allow-Methods", "POST"); res.setHeader("Access-Control-Allow-Headers", "content-type"); return res.status(204).end(); }
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });
  if (!ALLOWED_ORIGINS.has(origin)) return res.status(403).json({ error: "This assistant only answers on karthiksaraf.dev." });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  const limit = limited(ip);
  if (limit) return res.status(429).json({ error: limit });

  const messages = cleanMessages(req.body && req.body.messages);
  if (!messages) return res.status(400).json({ error: "Send a question." });

  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 2000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages,
    });

    if (response.stop_reason === "refusal") {
      return res.status(200).json({ answer: "I can't help with that one. I can answer questions about Karthik's work, projects and experience.", sources: [] });
    }
    let answer = response.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
    if (!answer) answer = "I don't have an answer for that. You can email Karthik at karthik@myjobsmail.com.";
    if (response.stop_reason === "max_tokens") answer += " …";

    const cited = [...new Set([...answer.matchAll(/\[([a-z]+)\]/g)].map((m) => m[1]))];
    const sources = SOURCES.filter((s) => cited.includes(s.id)).map(({ id, title, url }) => ({ id, title, url }));
    return res.status(200).json({ answer, sources });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return res.status(503).json({ error: "The assistant is busy right now. Try again shortly." });
    } else if (error instanceof Anthropic.AuthenticationError) {
      console.error("Anthropic authentication failed: check ANTHROPIC_API_KEY");
      return res.status(503).json({ error: "The assistant isn't available right now." });
    } else if (error instanceof Anthropic.APIError) {
      console.error(`Anthropic API error ${error.status}:`, error.message);
      return res.status(503).json({ error: "The assistant isn't available right now." });
    }
    // Most often a missing ANTHROPIC_API_KEY (the SDK throws before any request is sent).
    console.error("Unexpected error:", error);
    return res.status(503).json({ error: "The assistant isn't available right now." });
  }
}
