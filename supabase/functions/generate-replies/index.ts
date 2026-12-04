// Supabase Edge Function: generate-replies
// POST /generate-replies   { message, tone, conversationContext?, styleExamples?, count? }
// GET  /generate-replies   -> AI connection status check (never exposes keys, only state)

import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const GROQ_MODEL = "openai/gpt-oss-120b";
const OPENAI_MODEL = "gpt-4o-mini";
const RATE_LIMIT = 30;
const RATE_WINDOW_MINUTES = 60;

interface GenerateRequest {
  message?: unknown;
  tone?: unknown;
  conversationContext?: unknown;
  styleExamples?: unknown;
  count?: unknown;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

interface ProviderError extends Error {
  status?: number;
  kind?: string;
}

async function callProvider(
  url: string,
  key: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
): Promise<string[]> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.9,
      max_tokens: 2000,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    const err: ProviderError = new Error(`Provider ${res.status}: ${errText.slice(0, 300)}`);
    err.status = res.status;
    if (res.status === 401 || res.status === 403) err.kind = "key_rejected";
    else if (res.status === 429) err.kind = "rate_limited";
    else err.kind = "provider_error";
    throw err;
  }

  const data = await res.json();
  const content: string = data?.choices?.[0]?.message?.content ?? "";

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("AI returned unreadable response");
  }

  const replies: unknown =
    Array.isArray(parsed) ? parsed : (parsed as { replies?: unknown })?.replies;

  if (!Array.isArray(replies) || replies.length === 0) {
    throw new Error("AI response missing replies");
  }

  const cleaned = replies
    .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
    .map((r) => r.trim().slice(0, 500));

  if (cleaned.length === 0) throw new Error("AI response missing replies");
  return cleaned.slice(0, 8);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  // Secrets: environment variable takes priority; fall back to the locked-down
  // server_secrets table (readable only by service_role, never by browsers).
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const getSecret = async (name: string): Promise<string | null> => {
    const fromEnv = Deno.env.get(name);
    if (fromEnv) return fromEnv;
    try {
      const { data } = await admin
        .from("server_secrets")
        .select("value")
        .eq("name", name)
        .maybeSingle();
      return data?.value ?? null;
    } catch (err) {
      console.error(`secret lookup failed for ${name}:`, (err as Error).message);
      return null;
    }
  };

  // ---------- GET: AI status check ----------
  if (req.method === "GET") {
    const groqKey = await getSecret("GROQ_API_KEY");
    const openaiKey = await getSecret("OPENAI_API_KEY");

    if (!groqKey && !openaiKey) {
      return json({
        status: "not_configured",
        message:
          "The AI service is not connected yet. The site owner still needs to add an AI API key on the server.",
      });
    }

    const provider = groqKey
      ? { name: "groq", key: groqKey, model: GROQ_MODEL, url: "https://api.groq.com/openai/v1/chat/completions" }
      : { name: "openai", key: openaiKey!, model: OPENAI_MODEL, url: "https://api.openai.com/v1/chat/completions" };

    try {
      const testReplies = await callProvider(
        provider.url,
        provider.key,
        provider.model,
        "Reply with JSON only.",
        'Reply with JSON: {"replies":["ok"]}',
      );
      if (testReplies.length > 0) {
        return json({
          status: "connected",
          provider: provider.name,
          message: "AI is connected and working.",
        });
      }
      return json({
        status: "provider_error",
        message: "The AI service responded but returned an empty result. Please try again.",
      });
    } catch (err) {
      const e = err as ProviderError;
      if (e.kind === "key_rejected") {
        return json({
          status: "key_rejected",
          message: "The AI API key was rejected by the provider. The key may be invalid or expired.",
        });
      }
      if (e.kind === "rate_limited") {
        return json({
          status: "connected",
          provider: provider.name,
          message: "AI is connected (the provider is busy right now, generation may be slower).",
        });
      }
      return json({
        status: "provider_error",
        message: "The AI service could not be reached. There may be a temporary outage — try again shortly.",
      });
    }
  }

  // ---------- POST: generate replies ----------
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  let body: GenerateRequest;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request format." }, 400);
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return json({ error: "Please paste the message you want to reply to." }, 400);
  }
  if (message.length > 4000) {
    return json({ error: "The message is too long (maximum 4,000 characters)." }, 413);
  }

  const tone = isNonEmptyString(body.tone) ? body.tone.slice(0, 60) : "Casual";
  const context = isNonEmptyString(body.conversationContext) ? body.conversationContext.slice(0, 3000) : "";
  const styleExamples = isNonEmptyString(body.styleExamples) ? body.styleExamples.slice(0, 1200) : "";
  const rawCount = Number(body.count);
  const count = Math.min(8, Math.max(3, Number.isInteger(rawCount) && rawCount > 0 ? rawCount : 5));

  // ---------- Rate limit: 30/hour per IP (stored in DB, survives restarts) ----------

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  const windowStart = new Date(Date.now() - RATE_WINDOW_MINUTES * 60 * 1000).toISOString();
  const { count: used, error: usageError } = await admin
    .from("generation_usage")
    .select("id", { count: "exact", head: true })
    .eq("client_ip", ip)
    .gte("created_at", windowStart);

  if (usageError) {
    console.error("usage lookup failed:", usageError.message);
  } else if ((used ?? 0) >= RATE_LIMIT) {
    return json(
      { error: `You've reached the hourly limit of ${RATE_LIMIT} generations. Please try again later.` },
      429,
    );
  }

  // ---------- Build prompts ----------
  const systemPrompt = [
    "You are ReplyAI, an expert texting assistant that writes replies the user can send from their phone.",
    "Rules:",
    "- Write like a real person texting: short, natural, contractions, no corporate language.",
    "- Never sound like an AI assistant. No filler like 'Sure thing!' or 'Hope this helps'.",
    "- Never mention that you are an AI or that these are suggestions.",
    "- Each reply must directly respond to what the other person actually said.",
    "- Vary length and approach across replies so the user has genuinely different options.",
    "- If style examples are provided, imitate their voice, punctuation habits, and typical length.",
    'Respond ONLY with JSON in this exact shape: {"replies": ["reply 1", "reply 2", ...]}',
  ].join("\n");

  const userPrompt = [
    `Incoming message to reply to:\n"""${message}"""`,
    `Requested tone: ${tone}`,
    context ? `Conversation context (background info):\n"""${context}"""` : "",
    styleExamples
      ? `The user's own texting style — imitate it closely:\n"""${styleExamples}"""`
      : "",
    `Write exactly ${count} different replies.`,
  ]
    .filter(Boolean)
    .join("\n\n");

  // ---------- Call AI: Groq first, OpenAI fallback ----------
  const groqKey = await getSecret("GROQ_API_KEY");
  const openaiKey = await getSecret("OPENAI_API_KEY");

  let replies: string[] | null = null;
  let lastError: ProviderError | null = null;
  let usedProvider: string | null = null;

  if (groqKey) {
    try {
      replies = await callProvider(
        "https://api.groq.com/openai/v1/chat/completions",
        groqKey,
        GROQ_MODEL,
        systemPrompt,
        userPrompt,
      );
      usedProvider = "groq";
    } catch (err) {
      lastError = err as ProviderError;
      console.error("Groq attempt failed:", lastError.message);
    }
  }

  if (!replies && openaiKey) {
    try {
      replies = await callProvider(
        "https://api.openai.com/v1/chat/completions",
        openaiKey,
        OPENAI_MODEL,
        systemPrompt,
        userPrompt,
      );
      usedProvider = "openai";
    } catch (err) {
      lastError = err as ProviderError;
      console.error("OpenAI attempt failed:", lastError.message);
    }
  }

  if (!replies) {
    if (lastError?.kind === "key_rejected") {
      return json(
        { error: "The AI service rejected its API key. The site owner needs to fix the key configuration." },
        502,
      );
    }
    if (!groqKey && !openaiKey) {
      return json(
        { error: "The AI service is not configured yet. Please add an API key on the server." },
        503,
      );
    }
    return json(
      { error: "Couldn't generate replies right now. The AI service may be busy or temporarily down — please try again." },
      502,
    );
  }

  // Record usage only on success so failures don't eat the user's quota
  const record = admin.from("generation_usage").insert({ client_ip: ip });
  if (typeof EdgeRuntime !== "undefined" && typeof EdgeRuntime.waitUntil === "function") {
    EdgeRuntime.waitUntil(record);
  } else {
    await record;
  }

  return json({ replies, provider: usedProvider, tone });
});
