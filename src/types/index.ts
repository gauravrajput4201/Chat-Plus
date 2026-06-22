import type { InferSelectModel, InferInsertModel } from "drizzle-orm";
import type { conversations, messages } from "@/lib/schema";

// Database model types
export type Conversation = InferSelectModel<typeof conversations>;
export type ConversationInsert = InferInsertModel<typeof conversations>;
export type Message = InferSelectModel<typeof messages>;
export type MessageInsert = InferInsertModel<typeof messages>;

export interface ConversationWithMessages extends Conversation {
  messages: Message[];
}

export type Provider = "openai" | "openrouter";

export interface Model {
  id: string;
  name: string;
  provider: string;
  contextLength: number;
  supportsImages: boolean;
}

export interface ImageAttachment {
  file: File;
  preview: string; // data URL for preview
  base64: string; // base64 string sent to API
}

export interface StreamingState {
  isStreaming: boolean;
  content: string;
}

export interface ChatState {
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: Message[];
  isStreaming: boolean;
  streamingContent: string;
  selectedModel: string;
  selectedProvider: Provider;
  attachedImage: ImageAttachment | null;
}

export interface ChatActions {
  setActiveConversation: (id: string | null) => void;
  addMessage: (message: Message) => void;
  updateStreamingContent: (content: string) => void;
  setSelectedModel: (model: string) => void;
  setSelectedProvider: (provider: Provider) => void;
  setAttachedImage: (image: ImageAttachment | null) => void;
  clearAttachment: () => void;
  addConversation: (conversation: Conversation) => void;
  removeConversation: (id: string) => void;
  setConversations: (conversations: Conversation[]) => void;
  setMessages: (messages: Message[]) => void;
  setIsStreaming: (streaming: boolean) => void;
  clearStreamingContent: () => void;
}

export interface ChatRequest {
  messages: { role: string; content: string }[];
  model: string;
  provider: Provider;
  conversationId?: string;
  imageBase64?: string;
}

export interface ChatResponse {
  id: string;
  message: Message;
}

export interface ModelsResponse {
  models: Model[];
}

export interface HistoryResponse {
  conversations: Conversation[];
}

export interface UploadResponse {
  url: string;
  filename: string;
}
