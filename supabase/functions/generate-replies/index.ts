const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ProviderConfig {
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
}

// Fallback Groq key for when the project Secrets panel isn't available.
// Server-side only — this file is never bundled into the browser app.
const FALLBACK_GROQ_KEY = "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";

function getProvider(): ProviderConfig | null {
  const groqKey = Deno.env.get("GROQ_API_KEY") || FALLBACK_GROQ_KEY;
  if (groqKey) {
    return {
      name: "groq",
      baseUrl: "https://api.groq.com/openai/v1",
      apiKey: groqKey,
      model: Deno.env.get("REPLYAI_MODEL") || "openai/gpt-oss-120b",
    };
  }
  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  if (openaiKey) {
    return {
      name: "openai",
      baseUrl: "https://api.openai.com/v1",
      apiKey: openaiKey,
      model: Deno.env.get("REPLYAI_MODEL") || "gpt-4o-mini",
    };
  }
  return null;
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Hourly cap per client to protect the free AI tier. Enforced server-side via a
// Supabase table; the browser cannot tamper with it. Fails open on internal errors.
const HOURLY_LIMIT = 30;

async function checkRateLimit(clientIp: string): Promise<boolean> {
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  if (!serviceKey || !supabaseUrl) return true;

  const { createClient } = await import("npm:@supabase/supabase-js@2");
  const admin = createClient(supabaseUrl, serviceKey);

  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error } = await admin
    .from("rate_limit_hits")
    .select("id", { count: "exact", head: true })
    .eq("client_ip", clientIp)
    .gte("created_at", hourAgo);
  if (error) {
    console.error("Rate limit check failed:", error.message);
    return true;
  }
  if ((count ?? 0) >= HOURLY_LIMIT) return false;

  await admin.from("rate_limit_hits").insert({ client_ip: clientIp });
  return true;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return json(405, { error: "Method not allowed." });
    }

    const body = await req.json().catch(() => null);
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const tone = typeof body?.tone === "string" ? body.tone.slice(0, 60) : "Casual";
    const context = typeof body?.context === "string" ? body.context.slice(0, 6000) : "";
    const rawCount = Number(body?.count);
    const count = Math.min(8, Math.max(1, Number.isInteger(rawCount) ? rawCount : 5));

    if (!message) {
      return json(400, { error: "Enter the message you want to reply to." });
    }
    if (message.length > 5000) {
      return json(413, { error: "Message is too long (maximum 5,000 characters)." });
    }

    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const allowed = await checkRateLimit(clientIp);
    if (!allowed) {
      return json(429, {
        code: "RATE_LIMITED",
        error: "You've hit the hourly generation limit (30 per hour). Try again in a little while.",
      });
    }

    const provider = getProvider();
    if (!provider) {
      return json(503, {
        code: "AI_NOT_CONFIGURED",
        error:
          "No AI model is connected yet. ReplyAI needs a free Groq API key to generate replies. " +
          "Create one at console.groq.com (no credit card needed), then add it as the secret " +
          "GROQ_API_KEY in your project's Secrets settings.",
      });
    }

    const system = [
      "You are ReplyAI, an expert texting assistant.",
      "The user received a text message and needs help replying to it.",
      `Write exactly ${count} distinct, natural, send-ready replies in a ${tone} tone.`,
      "Every reply must directly address the actual content, meaning, and implied question of the incoming message.",
      "Reference specifics from the message where possible; never reply with generic filler that could fit any message.",
      "Keep each reply between 1 and 2 short sentences, like real texting.",
      "Vary structure and opening words across replies; no two replies may say the same thing.",
      context
        ? `Earlier conversation for context (written by the user):\n${context}`
        : "",
      'Respond ONLY with a JSON array of strings, e.g. ["reply one","reply two"]. No markdown, numbering, or commentary.',
    ]
      .filter(Boolean)
      .join(" ");

    const userPrompt = `Incoming message:\n${message}\n\nTone: ${tone}\n\nWrite ${count} distinct ${tone.toLowerCase()} replies to this exact message.`;

    const aiRes = await fetch(`${provider.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${provider.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: provider.model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.9,
        max_tokens: 700,
      }),
    });

    if (!aiRes.ok) {
      const detail = await aiRes.text().catch(() => "");
      console.error("AI provider error:", aiRes.status, detail.slice(0, 500));
      if (aiRes.status === 401 || aiRes.status === 403) {
        return json(502, {
          code: "AI_AUTH_FAILED",
          error: "The AI service rejected the configured API key. Check the GROQ_API_KEY secret.",
        });
      }
      if (aiRes.status === 429) {
        return json(429, {
          code: "AI_RATE_LIMITED",
          error: "The free AI tier is rate-limited right now. Wait a moment and try again.",
        });
      }
      return json(502, {
        code: "AI_UPSTREAM_ERROR",
        error: "The AI service had a problem generating replies. Please try again.",
      });
    }

    const aiData = await aiRes.json();
    const content: string = aiData?.choices?.[0]?.message?.content ?? "";
    const cleaned = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return json(502, {
        code: "AI_BAD_RESPONSE",
        error: "The AI returned an unreadable response. Please try again.",
      });
    }
    if (!Array.isArray(parsed) || !parsed.every((x) => typeof x === "string")) {
      return json(502, {
        code: "AI_BAD_RESPONSE",
        error: "The AI returned an unexpected format. Please try again.",
      });
    }

    const replies = (parsed as string[])
      .map((r) => r.trim())
      .filter(Boolean)
      .slice(0, count);

    if (replies.length === 0) {
      return json(502, {
        code: "AI_BAD_RESPONSE",
        error: "The AI returned no usable replies. Please try again.",
      });
    }

    return json(200, { replies, model: provider.model });
  } catch (err) {
    console.error("generate-replies error:", err);
    return json(500, {
      error: "ReplyAI couldn't generate suggestions right now. Please try again.",
    });
  }
});
