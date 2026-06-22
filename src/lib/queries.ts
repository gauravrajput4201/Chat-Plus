import { eq, desc } from "drizzle-orm";
import { db } from "./db";
import { conversations, messages } from "./schema";
import type {
  Conversation,
  ConversationWithMessages,
  Message,
  MessageInsert,
} from "@/types";

export async function createConversation(model: string): Promise<Conversation> {
  const [conversation] = await db
    .insert(conversations)
    .values({ model })
    .returning();
  return conversation;
}

export async function getConversations(): Promise<Conversation[]> {
  return db
    .select()
    .from(conversations)
    .orderBy(desc(conversations.updatedAt));
}

export async function getConversationById(
  id: string
): Promise<ConversationWithMessages | null> {
  const conversation = await db.query.conversations.findFirst({
    where: eq(conversations.id, id),
    with: {
      messages: {
        orderBy: (messages, { asc }) => [asc(messages.createdAt)],
      },
    },
  });

  return conversation ?? null;
}

export async function addMessage(
  conversationId: string,
  message: Omit<MessageInsert, "conversationId">
): Promise<Message> {
  const [inserted] = await db
    .insert(messages)
    .values({ ...message, conversationId })
    .returning();

  // Update conversation's updatedAt timestamp
  await db
    .update(conversations)
    .set({ updatedAt: new Date() })
    .where(eq(conversations.id, conversationId));

  return inserted;
}

export async function updateConversationTitle(
  id: string,
  title: string
): Promise<void> {
  await db
    .update(conversations)
    .set({ title, updatedAt: new Date() })
    .where(eq(conversations.id, id));
}

export async function deleteConversation(id: string): Promise<void> {
  await db.delete(conversations).where(eq(conversations.id, id));
}

export async function updateConversationModel(
  id: string,
  model: string
): Promise<void> {
  await db
    .update(conversations)
    .set({ model, updatedAt: new Date() })
    .where(eq(conversations.id, id));
}
