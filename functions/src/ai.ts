import { HttpsError, onCall } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { logger } from "firebase-functions";
import { db } from "./admin";

/**
 * OpenRouter proxy for Mindora.
 *
 * Step 3 will call this from the UI. The architecture is complete now:
 *  - the API key lives only in a Cloud Functions secret,
 *  - the default model is the free NVIDIA Nemotron 3 Ultra endpoint,
 *  - only allow-listed models are permitted (no silent paid fallback),
 *  - unauthenticated and rate-limited requests are rejected,
 *  - no request is made unless a real student action asks for one, and no
 *    canned/fake completion is ever returned.
 */
const openRouterKey = defineSecret("OPENROUTER_API_KEY");

export const DEFAULT_AI_MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free";

/** Free models only. Adding a paid model here is an explicit product decision. */
const ALLOWED_MODELS = new Set([DEFAULT_AI_MODEL, "nvidia/nemotron-nano-9b-v2:free"]);

const DAILY_REQUEST_LIMIT = 20;
const MAX_MESSAGES = 30;
const MAX_CHARS = 24000;

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface AiChatRequest {
  messages?: ChatMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

function readMessages(input: unknown): ChatMessage[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new HttpsError("invalid-argument", "Provide at least one chat message.");
  }
  if (input.length > MAX_MESSAGES) {
    throw new HttpsError("invalid-argument", `At most ${MAX_MESSAGES} messages are allowed.`);
  }
  let total = 0;
  return input.map((entry) => {
    const message = entry as Partial<ChatMessage>;
    if (message.role !== "system" && message.role !== "user" && message.role !== "assistant") {
      throw new HttpsError("invalid-argument", "Each message needs a valid role.");
    }
    if (typeof message.content !== "string" || !message.content.trim()) {
      throw new HttpsError("invalid-argument", "Each message needs content.");
    }
    total += message.content.length;
    if (total > MAX_CHARS) {
      throw new HttpsError("invalid-argument", "That conversation is too long for one request.");
    }
    return { role: message.role, content: message.content };
  });
}

async function chargeQuota(uid: string): Promise<number> {
  const ref = db.collection("aiUsage").doc(uid);
  const today = new Date().toISOString().slice(0, 10);
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const data = snapshot.data() as { day?: string; count?: number } | undefined;
    const count = data?.day === today ? (data.count ?? 0) : 0;
    if (count >= DAILY_REQUEST_LIMIT) {
      throw new HttpsError("resource-exhausted", "Daily AI request limit reached. Try again tomorrow.");
    }
    transaction.set(ref, { day: today, count: count + 1, updated_at: new Date().toISOString() }, { merge: true });
    return count + 1;
  });
}

export const aiChat = onCall(
  {
    region: "us-central1",
    secrets: [openRouterKey],
    enforceAppCheck: true,
    timeoutSeconds: 120,
    memory: "256MiB",
  },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) throw new HttpsError("unauthenticated", "Sign in to use AI study tools.");

    const apiKey = openRouterKey.value();
    if (!apiKey) {
      throw new HttpsError(
        "failed-precondition",
        "The OPENROUTER_API_KEY secret is not configured. Run: firebase functions:secrets:set OPENROUTER_API_KEY",
      );
    }

    const input = (request.data ?? {}) as AiChatRequest;
    const messages = readMessages(input.messages);
    const model = input.model ?? DEFAULT_AI_MODEL;
    if (!ALLOWED_MODELS.has(model)) {
      throw new HttpsError("invalid-argument", "That model is not enabled for Mindora.");
    }

    const remaining = DAILY_REQUEST_LIMIT - (await chargeQuota(uid)) ;

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://mindora.app",
        "X-Title": "Mindora",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: typeof input.temperature === "number" ? Math.min(1, Math.max(0, input.temperature)) : 0.4,
        max_tokens: typeof input.maxTokens === "number" ? Math.min(4096, Math.max(64, input.maxTokens)) : 1024,
        usage: { include: true },
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      logger.error("OpenRouter request failed", { status: response.status, detail: detail.slice(0, 500), model });
      if (response.status === 401 || response.status === 403) {
        throw new HttpsError("failed-precondition", "OpenRouter rejected the configured API key.");
      }
      if (response.status === 429) {
        throw new HttpsError("resource-exhausted", "The AI provider is rate limiting requests. Try again shortly.");
      }
      throw new HttpsError("unavailable", "The AI provider could not answer that request.");
    }

    const payload = (await response.json()) as {
      model?: string;
      choices?: { message?: { content?: string } }[];
      usage?: Record<string, unknown>;
    };

    const content = payload.choices?.[0]?.message?.content ?? "";
    if (!content) throw new HttpsError("internal", "The AI provider returned an empty answer.");

    return {
      model: payload.model ?? model,
      content,
      usage: payload.usage ?? null,
      remainingRequestsToday: Math.max(0, remaining),
    };
  },
);
