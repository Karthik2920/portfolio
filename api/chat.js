// POST /api/chat — "Ask about my work" assistant for karthiksaraf.dev.
// Answers only from api/_corpus.js, with [id] citations the page turns into links.
// Model: Google Gemini via @google/genai. Key: GEMINI_API_KEY (Vercel environment).
import { GoogleGenAI, ApiError } from "@google/genai";
import { SOURCES, SYSTEM_PROMPT } from "./_corpus.js";

// Model: GEMINI_MODEL if set; otherwise the newest stable Flash-Lite (then Flash) this key
// can use, discovered once per instance. Flash-Lite has the largest free-tier daily quota.
let model = process.env.GEMINI_MODEL || null;
const version = (name) => parseFloat((name.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || "0");
async function resolveModel(ai) {
  if (model) return model;
  const usable = [];
  for await (const m of await ai.models.list({ config: { pageSize: 100 } })) {
    const name = String(m.name || "").replace(/^models\//, "");
    if (!(m.supportedActions || []).includes("generateContent")) continue;
    if (!/^gemini-[\d.]+-flash(-lite)?$/.test(name)) continue; // stable text models only: no preview/exp/latest variants
    usable.push(name);
  }
  const pick = (re) => usable.filter((n) => re.test(n)).sort((a, b) => version(b) - version(a))[0];
  model = pick(/-flash-lite$/) || pick(/-flash$/) || null;
  if (!model) throw new Error("No usable Gemini Flash model found for this key");
  console.log("Using Gemini model:", model);
  return model;
}

const ALLOWED_ORIGINS = new Set([
  "https://karthiksaraf.dev",
  "https://www.karthiksaraf.dev",
  "http://localhost:3000",
]);
const MAX_QUESTION = 500;     // characters per user message
const MAX_TURNS = 6;          // most recent messages sent to the model
const PER_MINUTE = 6;         // per visitor
const PER_DAY = 40;           // per visitor
const INSTANCE_PER_DAY = 400; // per running instance, across all visitors

// Best-effort limits held in memory: each warm instance keeps its own counts.
// Gemini's own free-tier quota is the hard ceiling on top of these.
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
  // The conversation must start and end with the visitor.
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return null;
  return msgs;
}

const UNAVAILABLE = "The assistant isn't available right now. You can email Karthik at karthiksaraf67@gmail.com.";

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

  if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY is not set");
    return res.status(503).json({ error: UNAVAILABLE });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: await resolveModel(ai),
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.2,
        maxOutputTokens: 2048,
      },
    });

    const finish = response.candidates && response.candidates[0] && response.candidates[0].finishReason;
    if (finish === "SAFETY" || finish === "RECITATION" || (response.promptFeedback && response.promptFeedback.blockReason)) {
      return res.status(200).json({ answer: "I can't help with that one. I can answer questions about Karthik's work, projects and experience.", sources: [] });
    }
    let answer = (response.text || "").trim();
    if (!answer) answer = "I don't have an answer for that. You can email Karthik at karthiksaraf67@gmail.com.";
    if (finish === "MAX_TOKENS") answer += " …";

    const ids = new Set(SOURCES.map((s) => s.id));
    const cited = [...new Set([...answer.matchAll(/\[([a-z, ]+)\]/g)].flatMap((m) => m[1].split(/\s*,\s*/)).filter((id) => ids.has(id)))];
    const sources = SOURCES.filter((s) => cited.includes(s.id)).map(({ id, title, url }) => ({ id, title, url }));
    return res.status(200).json({ answer, sources });
  } catch (error) {
    if (error instanceof ApiError) {
      console.error(`Gemini API error ${error.status} (model ${model}):`, error.message);
      if (error.status === 404 && !process.env.GEMINI_MODEL) model = null; // model retired: rediscover next time
      if (error.status === 429) {
        return res.status(503).json({ error: "The assistant has used up its free capacity for now. Try again later, or email Karthik at karthiksaraf67@gmail.com." });
      }
      return res.status(503).json({ error: UNAVAILABLE });
    }
    console.error("Unexpected error:", error);
    return res.status(503).json({ error: UNAVAILABLE });
  }
}
