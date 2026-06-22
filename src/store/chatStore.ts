import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  Conversation,
  Message,
  ImageAttachment,
  ChatState,
  ChatActions,
  Provider,
} from "@/types";

const DEFAULT_MODEL = "meta-llama/llama-4-scout:free";

export const useChatStore = create<ChatState & ChatActions>()(
  persist(
    (set) => ({
      // State
      conversations: [],
      activeConversationId: null,
      messages: [],
      isStreaming: false,
      streamingContent: "",
      selectedModel: DEFAULT_MODEL,
      selectedProvider: "openrouter" as Provider,
      attachedImage: null,

      // Actions
      setActiveConversation: (id: string | null) =>
        set({ activeConversationId: id }),

      addMessage: (message: Message) =>
        set((state) => ({ messages: [...state.messages, message] })),

      setMessages: (messages: Message[]) => set({ messages }),

      updateStreamingContent: (content: string) =>
        set((state) => ({
          streamingContent: state.streamingContent + content,
        })),

      clearStreamingContent: () => set({ streamingContent: "" }),

      setIsStreaming: (streaming: boolean) => set({ isStreaming: streaming }),

      setSelectedModel: (model: string) => set({ selectedModel: model }),

      setSelectedProvider: (provider: Provider) =>
        set({ selectedProvider: provider }),

      setAttachedImage: (image: ImageAttachment | null) =>
        set({ attachedImage: image }),

      clearAttachment: () => set({ attachedImage: null }),

      addConversation: (conversation: Conversation) =>
        set((state) => ({
          conversations: [conversation, ...state.conversations],
        })),

      removeConversation: (id: string) =>
        set((state) => ({
          conversations: state.conversations.filter((c) => c.id !== id),
          activeConversationId:
            state.activeConversationId === id ? null : state.activeConversationId,
          messages: state.activeConversationId === id ? [] : state.messages,
        })),

      setConversations: (conversations: Conversation[]) =>
        set({ conversations }),
    }),
    {
      name: "chat-plus-settings",
      partialize: (state) => ({
        selectedModel: state.selectedModel,
        selectedProvider: state.selectedProvider,
      }),
    }
  )
);
