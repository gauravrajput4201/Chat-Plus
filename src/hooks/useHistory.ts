"use client";

import { useEffect, useState, useCallback } from "react";
import { useChatStore } from "@/store/chatStore";
import type { Conversation } from "@/types";

export function useHistory() {
  const { conversations, setConversations, removeConversation } = useChatStore();
  const [isLoading, setIsLoading] = useState(true);

  const fetchHistory = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/history");
      if (!response.ok) throw new Error("Failed to fetch history");
      const data = await response.json();
      setConversations(data.conversations ?? []);
    } catch {
      // Silently fail — conversations stay empty
    } finally {
      setIsLoading(false);
    }
  }, [setConversations]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const deleteConversation = useCallback(
    async (id: string) => {
      removeConversation(id);
      try {
        await fetch(`/api/history?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
      } catch {
        // Optimistic removal — refetch on failure
        fetchHistory();
      }
    },
    [removeConversation, fetchHistory]
  );

  return { conversations, isLoading, deleteConversation, refetch: fetchHistory };
}
