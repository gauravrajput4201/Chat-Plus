"use client";

import { memo, useState } from "react";
import { Copy, Check, Layers, FileText } from "lucide-react";
import type { Message } from "@/types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Button } from "@/components/ui/button";

interface ChatMessageProps {
  message: Message;
}

export const ChatMessage = memo(function ChatMessage({ message }: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isUser) {
    const hasImage = message.imageUrl && message.imageUrl.startsWith("data:image/");
    const hasFile = message.imageUrl && !message.imageUrl.startsWith("data:image/");

    return (
      <div className="flex justify-end mb-4">
        <div className="max-w-[75%]">
          {hasImage && (
            <img
              src={message.imageUrl!}
              alt="Attached"
              className="max-w-[200px] rounded-lg mb-2 ml-auto border border-border"
            />
          )}
          {hasFile && (
            <div className="flex items-center gap-1.5 mb-2 ml-auto px-2.5 py-1.5 rounded-lg border border-border bg-surface text-xs text-muted-foreground w-fit">
              <FileText className="h-3.5 w-3.5 shrink-0" />
              <span>File attached</span>
            </div>
          )}
          <div className="bg-accent/15 border border-accent/20 rounded-2xl rounded-br-sm px-4 py-2.5">
            <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
              {message.content}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3 mb-4 group">
      {/* Avatar */}
      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center mt-0.5">
        <Layers className="h-3.5 w-3.5 text-accent" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {message.imageUrl && message.imageUrl.startsWith("data:image/") && (
          <img
            src={message.imageUrl}
            alt="Attached"
            className="max-w-[200px] rounded-lg mb-2 border border-border"
          />
        )}
        <div className="markdown-content text-sm leading-relaxed">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              code({ className, children, ...props }) {
                const match = /language-(\w+)/.exec(className || "");
                const codeString = String(children).replace(/\n$/, "");

                if (match) {
                  return (
                    <div className="relative group/code">
                      <div className="flex items-center justify-between px-4 py-1.5 bg-[#1e1e1e] rounded-t-lg border-b border-border/50">
                        <span className="text-xs text-muted">{match[1]}</span>
                        <Button
                          onClick={() => navigator.clipboard.writeText(codeString)}
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-xs text-muted hover:text-foreground"
                          aria-label="Copy code"
                        >
                          <Copy className="h-3 w-3" />
                          Copy
                        </Button>
                      </div>
                      <SyntaxHighlighter
                        style={oneDark}
                        language={match[1]}
                        PreTag="div"
                        customStyle={{
                          margin: 0,
                          borderTopLeftRadius: 0,
                          borderTopRightRadius: 0,
                          borderBottomLeftRadius: "8px",
                          borderBottomRightRadius: "8px",
                          fontSize: "0.8125rem",
                        }}
                      >
                        {codeString}
                      </SyntaxHighlighter>
                    </div>
                  );
                }
                return (
                  <code className={className} {...props}>
                    {children}
                  </code>
                );
              },
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>

        {/* Copy button */}
        <Button
          onClick={handleCopy}
          variant="ghost"
          size="sm"
          className="mt-1.5 h-6 px-2 opacity-0 group-hover:opacity-100 transition-opacity text-xs text-muted"
          aria-label="Copy message"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </Button>
      </div>
    </div>
  );
});
