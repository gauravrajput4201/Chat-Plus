import { notFound } from "next/navigation";
import { getConversationById } from "@/lib/queries";
import { ChatPageClient } from "./client";


interface ChatPageProps {
  params: Promise<{ id: string }>;
}

export default async function ChatPage({ params }: ChatPageProps) {
  const { id } = await params;
  const conversation = await getConversationById(id);

  if (!conversation) {
    notFound();
  }

  return <ChatPageClient conversation={conversation} />;
}
