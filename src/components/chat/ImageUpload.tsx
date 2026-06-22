"use client";

import { useRef, type ChangeEvent } from "react";
import { Paperclip, X, FileText } from "lucide-react";
import { useChatStore } from "@/store/chatStore";
import { Button } from "@/components/ui/button";

export function ImageUpload() {
  const inputRef = useRef<HTMLInputElement>(null);
  const { attachedImage, setAttachedImage, clearAttachment, isStreaming } =
    useChatStore();

  const handleChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so the same file can be selected again
    if (inputRef.current) inputRef.current.value = "";

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Upload failed");
      }

      const data = await res.json();
      setAttachedImage({
        file,
        preview: data.base64,
        base64: data.base64,
      });
    } catch {
      // Upload failed silently — user can retry
    }
  };

  return (
    <div className="flex items-center">
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.pdf,.txt,.csv,.md,.json,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.html,.css,.js,.ts,.xml,.zip"
        onChange={handleChange}
        className="hidden"
      />

      {attachedImage ? (
        <div className="relative flex items-center gap-2">
          {attachedImage.file.type.startsWith("image/") ? (
            <img
              src={attachedImage.preview}
              alt="Attached"
              className="w-10 h-10 rounded-lg object-cover border border-border"
            />
          ) : (
            <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-border bg-surface text-xs text-muted-foreground max-w-[140px]">
              <FileText className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{attachedImage.file.name}</span>
            </div>
          )}
          <Button
            type="button"
            onClick={clearAttachment}
            variant="ghost"
            className="absolute -top-1.5 -right-1.5 h-4 w-4 p-0 rounded-full bg-surface border border-border"
            aria-label="Remove attachment"
          >
            <X className="h-2 w-2" />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isStreaming}
          variant="ghost"
          size="icon"
          aria-label="Attach file"
        >
          <Paperclip className="h-4.5 w-4.5" />
        </Button>
      )}
    </div>
  );
}
