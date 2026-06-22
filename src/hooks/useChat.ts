"use client";

import { useCallback, useRef } from "react";
import { useChatStore } from "@/store/chatStore";
import type { Message } from "@/types";

export function useChat() {
  const abortControllerRef = useRef<AbortController | null>(null);
  const {
    messages,
    selectedModel,
    selectedProvider,
    activeConversationId,
    isStreaming,
    streamingContent,
    attachedImage,
    addMessage,
    setIsStreaming,
    updateStreamingContent,
    clearStreamingContent,
    clearAttachment,
    setActiveConversation,
    addConversation,
  } = useChatStore();

  const stopGenerating = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      if (isStreaming || !content.trim()) return;

      // Add user message to local state
      const userMessage: Message = {
        id: crypto.randomUUID(),
        conversationId: activeConversationId ?? "",
        role: "user",
        content: content.trim(),
        imageUrl: attachedImage?.preview ?? null,
        tokensUsed: null,
        createdAt: new Date(),
      };
      addMessage(userMessage);

      // Build message history for API
      const apiMessages = [...messages, userMessage].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      clearStreamingContent();
      setIsStreaming(true);
      const imageBase64 = attachedImage?.base64 ?? undefined;
      const fileMimeType = attachedImage?.file.type ?? undefined;
      const fileName = attachedImage?.file.name ?? undefined;
      clearAttachment();

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      let attempt = 0;
      const maxRetries = 1;

      while (attempt <= maxRetries) {
        try {
          const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              messages: apiMessages,
              model: selectedModel,
              provider: selectedProvider,
              conversationId: activeConversationId ?? undefined,
              imageBase64,
              fileMimeType,
              fileName,
            }),
            signal: abortController.signal,
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            throw new Error(errorData?.error ?? `Request failed: ${response.status}`);
          }

          // Read conversation ID from response header
          const conversationId = response.headers.get("X-Conversation-Id");
          if (conversationId && !activeConversationId) {
            setActiveConversation(conversationId);
            addConversation({
              id: conversationId,
              title: content.trim().slice(0, 50) + (content.length > 50 ? "..." : ""),
              model: selectedModel,
              createdAt: new Date(),
              updatedAt: new Date(),
            });
            // Shallow URL update — no navigation, no re-render, no loading flash
            window.history.replaceState(null, "", `/chat/${conversationId}`);
          }

          // Stream the response
          const reader = response.body?.getReader();
          if (!reader) throw new Error("No response stream");

          const decoder = new TextDecoder();
          let fullContent = "";

          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;

              const chunk = decoder.decode(value, { stream: true });
              fullContent += chunk;
              updateStreamingContent(chunk);
            }
          } catch (readError) {
            if ((readError as Error).name === "AbortError") {
              // User cancelled — save what we have so far
              if (fullContent) {
                addMessage({
                  id: crypto.randomUUID(),
                  conversationId: conversationId ?? activeConversationId ?? "",
                  role: "assistant",
                  content: fullContent + "\n\n*[Generation stopped]*",
                  imageUrl: null,
                  tokensUsed: null,
                  createdAt: new Date(),
                });
              }
              return;
            }
            throw readError;
          }

          // Finalize: add assistant message to local state
          addMessage({
            id: crypto.randomUUID(),
            conversationId: conversationId ?? activeConversationId ?? "",
            role: "assistant",
            content: fullContent,
            imageUrl: null,
            tokensUsed: null,
            createdAt: new Date(),
          });

          // Success — break retry loop
          return;
        } catch (error) {
          if ((error as Error).name === "AbortError") {
            return; // User cancelled
          }

          // Retry on network errors only
          const isNetworkError =
            error instanceof TypeError && error.message.includes("fetch");
          if (isNetworkError && attempt < maxRetries) {
            attempt++;
            continue;
          }

          const errorMessage =
            error instanceof Error ? error.message : "Failed to get response. Try again.";
          addMessage({
            id: crypto.randomUUID(),
            conversationId: activeConversationId ?? "",
            role: "assistant",
            content: `⚠️ ${errorMessage}`,
            imageUrl: null,
            tokensUsed: null,
            createdAt: new Date(),
          });
          return;
        }
      }
    },
    [
      messages,
      selectedModel,
      activeConversationId,
      isStreaming,
      attachedImage,
      addMessage,
      setIsStreaming,
      updateStreamingContent,
      clearStreamingContent,
      clearAttachment,
      setActiveConversation,
      addConversation,
    ]
  );

  // Wrap sendMessage to always clean up streaming state
  const send = useCallback(
    async (content: string) => {
      try {
        await sendMessage(content);
      } finally {
        useChatStore.getState().setIsStreaming(false);
        useChatStore.getState().clearStreamingContent();
        abortControllerRef.current = null;
      }
    },
    [sendMessage]
  );

  return { sendMessage: send, isStreaming, streamingContent, stopGenerating };
}
