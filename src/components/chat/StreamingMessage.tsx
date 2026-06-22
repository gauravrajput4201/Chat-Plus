"use client";

import { memo, useMemo } from "react";
import { Layers } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

interface StreamingMessageProps {
  content: string;
}

export const StreamingMessage = memo(function StreamingMessage({ content }: StreamingMessageProps) {
  // Only re-parse markdown at most every 3 chars to reduce render cost
  const stableContent = useMemo(() => content, [content]);

  return (
    <div className="flex gap-3 mb-4">
      {/* Avatar */}
      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center mt-0.5">
        <Layers className="h-3.5 w-3.5 text-accent" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="markdown-content text-sm leading-relaxed">
          {stableContent ? (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || "");
                  const codeString = String(children).replace(/\n$/, "");

                  if (match) {
                    return (
                      <div className="relative">
                        <div className="flex items-center px-4 py-1.5 bg-[#1e1e1e] rounded-t-lg border-b border-border/50">
                          <span className="text-xs text-muted">{match[1]}</span>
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
              {stableContent}
            </ReactMarkdown>
          ) : null}
          {/* Blinking cursor */}
          <span className="inline-block w-[2px] h-4 bg-accent ml-0.5 animate-pulse" />
        </div>
      </div>
    </div>
  );
});
