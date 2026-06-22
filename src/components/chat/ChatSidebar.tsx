"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Trash2 } from "lucide-react";
import { useHistory } from "@/hooks/useHistory";
import { useChatStore } from "@/store/chatStore";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface ChatSidebarProps {
  onClose?: () => void;
}

export function ChatSidebar({ onClose }: ChatSidebarProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const { conversations, deleteConversation } = useHistory();
  const { activeConversationId } = useChatStore();

  const handleNewChat = () => {
    onClose?.();
    startTransition(() => {
      router.push("/");
    });
  };

  const handleSelectConversation = (id: string) => {
    if (id === activeConversationId) return;
    onClose?.();
    startTransition(() => {
      router.push(`/chat/${id}`);
    });
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const isActive = activeConversationId === id;
    deleteConversation(id);
    if (isActive) {
      router.push("/");
    }
  };

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const diffDays = Math.floor(
      (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <span className="text-sm font-semibold tracking-tight text-foreground">
          Chat+
        </span>
        <Button
          onClick={onClose}
          variant="ghost"
          size="icon-sm"
          className="lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* New Chat button */}
      <div className="px-3 pb-3">
        <Button
          onClick={handleNewChat}
          variant="outline"
          className="w-full justify-start gap-2"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
      </div>

      <Separator />

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <nav className="px-2 py-2 space-y-0.5">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => handleSelectConversation(conv.id)}
              className={`
                flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer
                text-sm transition-colors
                ${
                  activeConversationId === conv.id
                    ? "bg-border/50 text-foreground"
                    : "text-muted-foreground hover:bg-border/30 hover:text-foreground"
                }
              `}
            >
              <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap block">{conv.title}</span>
              <button
                onClick={(e) => handleDelete(e, conv.id)}
                className="shrink-0 p-1 rounded text-muted hover:text-red-400 transition-colors"
                aria-label="Delete conversation"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
}
