"use client";

import { useEffect, useRef, useCallback } from "react";
import { Square, Layers } from "lucide-react";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { StreamingMessage } from "./StreamingMessage";
import { ModelSelector } from "./ModelSelector";
import { useChatStore } from "@/store/chatStore";
import { useChat } from "@/hooks/useChat";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Message } from "@/types";

const SUGGESTED_PROMPTS = [
  "Explain quantum computing in simple terms",
  "Write a Python function to reverse a linked list",
  "What are the best practices for REST API design?",
  "Help me debug a React useEffect infinite loop",
];

interface ChatWindowProps {
  initialMessages?: Message[];
}

export function ChatWindow({ initialMessages }: ChatWindowProps) {
  const { messages, isStreaming, streamingContent, setMessages, activeConversationId } =
    useChatStore();
  const { stopGenerating } = useChat();
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasHydrated = useRef(false);

  // Hydrate store with server-fetched messages
  useEffect(() => {
    if (initialMessages && !hasHydrated.current) {
      setMessages(initialMessages);
      hasHydrated.current = true;
    }
  }, [initialMessages, setMessages]);

  // Auto-scroll: instant during streaming (no jank), smooth for new messages
  const isStreamingRef = useRef(false);
  isStreamingRef.current = isStreaming;

  const scrollToBottom = useCallback((smooth: boolean) => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "instant" });
    }
  }, []);

  // Scroll on new messages (smooth)
  useEffect(() => {
    scrollToBottom(!isStreamingRef.current);
  }, [messages, scrollToBottom]);

  // Scroll during streaming (instant, throttled)
  const rafRef = useRef<number>(0);
  useEffect(() => {
    if (!isStreaming || !streamingContent) return;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      scrollToBottom(false);
    });
  }, [streamingContent, isStreaming, scrollToBottom]);

  // Update document title based on active conversation
  useEffect(() => {
    const conversations = useChatStore.getState().conversations;
    const active = conversations.find((c) => c.id === activeConversationId);
    document.title = active?.title ? `${active.title} — Chat+` : "Chat+";
    return () => {
      document.title = "Chat+";
    };
  }, [activeConversationId, messages]);

  const handlePromptClick = (prompt: string) => {
    const event = new CustomEvent("chat:prompt", { detail: prompt });
    window.dispatchEvent(event);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Top bar with model selector */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border">
        <div className="hidden lg:block" />
        <div className="flex items-center gap-3">
          {isStreaming && (
            <Button
              onClick={stopGenerating}
              variant="outline"
              size="sm"
              aria-label="Stop generating"
            >
              <Square className="h-3 w-3" />
              Stop
            </Button>
          )}
          <ModelSelector />
        </div>
      </div>

      {/* Messages area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-6"
      >
        <div className="max-w-3xl mx-auto">
          {messages.length === 0 && !isStreaming && (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center animate-in fade-in duration-150">
              <div className="w-14 h-14 rounded-full bg-accent/20 flex items-center justify-center mb-5">
                <Layers className="h-7 w-7 text-accent" />
              </div>
              <h2 className="text-xl font-medium text-foreground mb-2">
                How can I help you?
              </h2>
              <p className="text-sm text-muted max-w-sm mb-8">
                Ask me anything. I&apos;m direct and to the point.
              </p>

              {/* Suggested prompts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <Button
                    key={prompt}
                    onClick={() => handlePromptClick(prompt)}
                    variant="outline"
                    className="h-auto text-left justify-start px-4 py-3 text-sm text-muted-foreground
                               hover:border-accent/40 leading-snug whitespace-normal"
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}

          {isStreaming && <StreamingMessage content={streamingContent} />}
        </div>
      </div>

      {/* Input area */}
      <ChatInput />
    </div>
  );
}
