"use client";

import { useLayoutEffect } from "react";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { useChatStore } from "@/store/chatStore";

export default function Home() {
  const { setActiveConversation, setMessages } = useChatStore();

  // Reset state for new chat — useLayoutEffect prevents flash
  useLayoutEffect(() => {
    setActiveConversation(null);
    setMessages([]);
  }, [setActiveConversation, setMessages]);

  return <ChatWindow />;
}
