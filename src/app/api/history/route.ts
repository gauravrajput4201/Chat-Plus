import { NextRequest, NextResponse } from "next/server";
import { getConversations, deleteConversation } from "@/lib/queries";

export async function GET() {
  try {
    const conversations = await getConversations();
    return NextResponse.json({ conversations });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch history";
    return NextResponse.json({ error: message, status: 500 }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Missing id parameter", status: 400 },
        { status: 400 }
      );
    }
    await deleteConversation(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete conversation";
    return NextResponse.json({ error: message, status: 500 }, { status: 500 });
  }
}
