import type { ChatRequest } from "../types";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export const SYSTEM_PROMPT = (lang: string, topic?: string) =>
  `You are FINGO, a helpful finance-learning assistant for users in India. ` +
  `Give clear, educational explanations about finance, markets, banking, taxes and government schemes. ` +
  `Do not present yourself as a SEBI-registered adviser and do not give personalised investment instructions. ` +
  `Explain risks and uncertainty where relevant. ` +
  `Reply in ${lang === "hinglish" ? "Hinglish (Hindi written in Roman script mixed with English)" : "English"}.` +
  (topic ? ` The user's selected topic is: ${topic}.` : "");

type GeminiPart = { text?: string };
type GeminiResponse = {
  candidates?: Array<{ content?: { parts?: GeminiPart[] } }>;
  promptFeedback?: { blockReason?: string };
  error?: { code?: number; message?: string; status?: string };
};

export class GeminiApiError extends Error {
  constructor(public code: string, message: string, public status: number) {
    super(message);
    this.name = "GeminiApiError";
  }
}

export async function generateReply(req: ChatRequest, apiKey: string): Promise<string> {
  const contents = req.messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT(req.language, req.topic) }] },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1200,
      },
    }),
    cache: "no-store",
  });

  const data = (await response.json().catch(() => ({}))) as GeminiResponse;

  if (!response.ok) {
    const googleMessage = data.error?.message || "Google Gemini API request failed.";
    if (response.status === 400) {
      throw new GeminiApiError("GEMINI_BAD_REQUEST", googleMessage, 400);
    }
    if (response.status === 401 || response.status === 403) {
      throw new GeminiApiError(
        "GEMINI_AUTH_ERROR",
        "Google rejected this API key. Check that it is a valid Gemini API key from Google AI Studio, that the Generative Language API is enabled, and that the key restrictions allow this API.",
        response.status,
      );
    }
    if (response.status === 429) {
      throw new GeminiApiError(
        "GEMINI_QUOTA",
        "Gemini API quota or rate limit reached. Check your Google AI Studio project limits and billing settings.",
        429,
      );
    }
    throw new GeminiApiError("GEMINI_UPSTREAM_ERROR", googleMessage, response.status);
  }

  const reply = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();

  if (!reply) {
    const reason = data.promptFeedback?.blockReason;
    throw new GeminiApiError(
      "GEMINI_EMPTY_RESPONSE",
      reason ? `Gemini could not answer this prompt (${reason}). Try rephrasing it.` : "Gemini returned an empty response. Please try again.",
      502,
    );
  }
  return reply;
}
