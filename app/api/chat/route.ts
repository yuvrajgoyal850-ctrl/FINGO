import { NextResponse } from "next/server";
import type { ChatRequest } from "@/lib/types";
import { generateReply, GeminiApiError } from "@/lib/server/provider";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: ChatRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "BAD_REQUEST", message: "Invalid request body." }, { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json({ code: "BAD_REQUEST", message: "No message to send." }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { code: "AI_NOT_CONFIGURED", message: "Gemini is not configured. Add GEMINI_API_KEY to .env.local, then restart the development server." },
      { status: 503 },
    );
  }

  try {
    const reply = await generateReply(body, apiKey);
    return NextResponse.json({ reply });
  } catch (error) {
    if (error instanceof GeminiApiError) {
      const status = error.status >= 400 && error.status < 600 ? error.status : 502;
      return NextResponse.json({ code: error.code, message: error.message }, { status });
    }
    console.error("FINGO Gemini request failed:", error);
    return NextResponse.json(
      { code: "GEMINI_UPSTREAM_ERROR", message: "Could not get a response from Gemini. Check the server terminal for details and try again." },
      { status: 502 },
    );
  }
}
