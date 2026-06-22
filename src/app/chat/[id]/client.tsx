"use client";

import { useLayoutEffect, useRef } from "react";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { useChatStore } from "@/store/chatStore";
import type { ConversationWithMessages } from "@/types";

interface ChatPageClientProps {
  conversation: ConversationWithMessages;
}

export function ChatPageClient({ conversation }: ChatPageClientProps) {
  const { setActiveConversation, setMessages } = useChatStore();
  const prevId = useRef<string | null>(null);

  // useLayoutEffect runs synchronously before browser paint,
  // preventing a flash of stale messages from a previous conversation.
  useLayoutEffect(() => {
    if (prevId.current !== conversation.id) {
      prevId.current = conversation.id;
      setActiveConversation(conversation.id);
      setMessages(conversation.messages);
    }
  }, [conversation, setActiveConversation, setMessages]);

  return <ChatWindow initialMessages={conversation.messages} />;
}
