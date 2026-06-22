import { NextRequest, NextResponse } from "next/server";
import { getAvailableModels, getOpenAIModels } from "@/lib/models";

export async function GET(req: NextRequest) {
  try {
    const provider = req.nextUrl.searchParams.get("provider") ?? "openrouter";
    const models =
      provider === "openai"
        ? await getOpenAIModels()
        : await getAvailableModels();
    return NextResponse.json({ models });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch models";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
