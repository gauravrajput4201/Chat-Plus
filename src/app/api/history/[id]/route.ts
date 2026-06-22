import { NextRequest, NextResponse } from "next/server";
import { getConversationById } from "@/lib/queries";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { error: "Missing conversation id", status: 400 },
        { status: 400 }
      );
    }

    const conversation = await getConversationById(id);
    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found", status: 404 },
        { status: 404 }
      );
    }

    return NextResponse.json({ conversation });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch conversation";
    return NextResponse.json({ error: message, status: 500 }, { status: 500 });
  }
}
