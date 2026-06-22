"use client";

import { useState, useRef, useEffect, useCallback, type FormEvent, type KeyboardEvent, type ClipboardEvent } from "react";
import { Send, Square } from "lucide-react";
import { useChat } from "@/hooks/useChat";
import { useChatStore } from "@/store/chatStore";
import { ImageUpload } from "./ImageUpload";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function ChatInput() {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { sendMessage, isStreaming } = useChat();
  const { setAttachedImage } = useChatStore();

  // Debounced auto-resize textarea
  useEffect(() => {
    if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current);
    resizeTimerRef.current = setTimeout(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }, 16);
    return () => {
      if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current);
    };
  }, [input]);

  // Listen for prompt events from suggested prompts
  useEffect(() => {
    const handler = (e: Event) => {
      const prompt = (e as CustomEvent<string>).detail;
      if (prompt) {
        setInput(prompt);
        textareaRef.current?.focus();
      }
    };
    window.addEventListener("chat:prompt", handler);
    return () => window.removeEventListener("chat:prompt", handler);
  }, []);

  // Handle image paste
  const handlePaste = useCallback(
    async (e: ClipboardEvent<HTMLTextAreaElement>) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          const file = item.getAsFile();
          if (!file) return;

          try {
            const formData = new FormData();
            formData.append("file", file);
            const res = await fetch("/api/upload", { method: "POST", body: formData });
            if (!res.ok) return;
            const data = await res.json();
            setAttachedImage({ file, preview: data.base64, base64: data.base64 });
          } catch {
            // Silently fail paste upload
          }
          return;
        }
      }
    },
    [setAttachedImage]
  );

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isStreaming) return;
    sendMessage(input.trim());
    setInput("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t border-border bg-background px-4 py-3">
      <form
        onSubmit={handleSubmit}
        className="max-w-3xl mx-auto flex items-end gap-2 bg-surface border border-border rounded-xl px-3 py-2"
      >
        <ImageUpload />

        <Textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder="Message Chat+..."
          disabled={isStreaming}
          rows={1}
          aria-label="Chat message input"
          className="flex-1 py-1.5 max-h-[200px]"
        />

        {input.length > 1000 && (
          <span className="text-xs text-muted self-end pb-1.5">
            {input.length.toLocaleString()}
          </span>
        )}

        <Button
          type="submit"
          size="icon"
          disabled={!input.trim() || isStreaming}
          aria-label="Send message"
        >
          {isStreaming ? (
            <Square className="h-4 w-4 animate-pulse" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </form>
    </div>
  );
}
