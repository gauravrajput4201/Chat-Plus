import { NextRequest } from "next/server";
import { PDFParse } from "pdf-parse";
import { getOpenRouterClient, OpenRouterError } from "@/lib/openrouter";
import { getOpenAIClient, OpenAIError } from "@/lib/openai";
import { DEFAULT_MODEL } from "@/lib/models";
import {
  createConversation,
  addMessage,
  updateConversationTitle,
} from "@/lib/queries";
import { checkRateLimit } from "@/lib/rate-limit";
import type { Provider } from "@/types";

const SYSTEM_PROMPT =
  "You are a direct, honest AI assistant. Answer questions accurately and concisely. No sugarcoating, no filler words, no unnecessary caveats. Be helpful, precise, and truthful.";

interface ChatRequestBody {
  messages: { role: "user" | "assistant" | "system"; content: string }[];
  model?: string;
  provider?: Provider;
  conversationId?: string;
  imageBase64?: string;
  fileMimeType?: string;
  fileName?: string;
}

function isImageMimeType(mimeType?: string): boolean {
  return !!mimeType && mimeType.startsWith("image/");
}

async function extractFileContent(dataUrl: string, mimeType?: string): Promise<string> {
  const base64Content = dataUrl.split(",")[1];
  if (!base64Content) return "";
  const buffer = Buffer.from(base64Content, "base64");

  // PDF requires special parsing
  if (mimeType === "application/pdf") {
    try {
      const parser = new PDFParse({ data: new Uint8Array(buffer) });
      const result = await parser.getText();
      await parser.destroy();
      return result.text || "[Could not extract text from PDF]";
    } catch {
      return "[Could not extract text from PDF - the file may be image-based. Try a text-based PDF.]";
    }
  }

  // Text-based files: decode directly
  return buffer.toString("utf-8");
}

export async function POST(req: NextRequest) {
  try {
    // Rate limiting
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const { allowed, remaining } = checkRateLimit(ip);
    if (!allowed) {
      return new Response(
        JSON.stringify({ error: "Too many requests. Please slow down." }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "X-RateLimit-Remaining": String(remaining),
            "Retry-After": "60",
          },
        }
      );
    }

    const body: ChatRequestBody = await req.json();
    const { messages, model = DEFAULT_MODEL, provider = "openrouter", conversationId, imageBase64, fileMimeType, fileName } = body;

    if (!messages || messages.length === 0) {
      return new Response(JSON.stringify({ error: "Messages are required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const client = provider === "openai" ? getOpenAIClient() : getOpenRouterClient();

    // Create or use existing conversation
    let convId = conversationId;
    if (!convId) {
      const conversation = await createConversation(model);
      convId = conversation.id;

      // Auto-generate title from first user message
      const firstUserMsg = messages.find((m) => m.role === "user");
      if (firstUserMsg) {
        const title = firstUserMsg.content.slice(0, 50) +
          (firstUserMsg.content.length > 50 ? "..." : "");
        await updateConversationTitle(convId, title);
      }
    }

    // Save user message to DB
    const lastUserMessage = messages[messages.length - 1];
    if (lastUserMessage && lastUserMessage.role === "user") {
      await addMessage(convId, {
        role: "user",
        content: lastUserMessage.content,
        imageUrl: imageBase64 || null,
      });
    }

    // Build messages for the AI provider
    // Some providers require strict alternating user/assistant roles,
    // so we merge the system prompt into the first user message and
    // ensure no consecutive same-role messages.

    // Extract file content ahead of time (async for PDFs)
    let fileContent = "";
    if (imageBase64 && !isImageMimeType(fileMimeType)) {
      fileContent = await extractFileContent(imageBase64, fileMimeType);
    }

    const formatted = messages.map((m) => {
      if (m === lastUserMessage && imageBase64) {
        if (isImageMimeType(fileMimeType)) {
          // Image files: send as image_url
          return {
            role: m.role,
            content: [
              { type: "text", text: m.content },
              { type: "image_url", image_url: { url: imageBase64 } },
            ] as { type: string; text?: string; image_url?: { url: string } }[],
          };
        } else {
          // Non-image files: include extracted text inline
          const fileLabel = fileName ? `[File: ${fileName}]` : "[Attached file]";
          return {
            role: m.role,
            content: `${m.content}\n\n${fileLabel}\n\`\`\`\n${fileContent.slice(0, 50000)}\n\`\`\`` as string | { type: string; text?: string; image_url?: { url: string } }[],
          };
        }
      }
      return { role: m.role, content: m.content as string | { type: string; text?: string; image_url?: { url: string } }[] };
    });

    // Merge system prompt into the first user message content
    const firstUserIdx = formatted.findIndex((m) => m.role === "user");
    if (firstUserIdx !== -1) {
      const firstUser = formatted[firstUserIdx];
      if (typeof firstUser.content === "string") {
        firstUser.content = `${SYSTEM_PROMPT}\n\n${firstUser.content}`;
      } else {
        firstUser.content = [
          { type: "text", text: SYSTEM_PROMPT },
          ...firstUser.content,
        ];
      }
    }

    // Remove consecutive same-role messages by merging them
    const openRouterMessages: typeof formatted = [];
    for (const msg of formatted) {
      const prev = openRouterMessages[openRouterMessages.length - 1];
      if (prev && prev.role === msg.role) {
        // Merge into previous
        if (typeof prev.content === "string" && typeof msg.content === "string") {
          prev.content = `${prev.content}\n\n${msg.content}`;
        }
      } else {
        openRouterMessages.push({ ...msg });
      }
    }

   
    // Stream response using ReadableStream
    const encoder = new TextEncoder();
    const finalConvId = convId;

    const stream = new ReadableStream({
      async start(controller) {
        try {
          const fullContent = await client.streamChat(
            openRouterMessages as Parameters<typeof client.streamChat>[0],
            model,
            (chunk) => {
              controller.enqueue(encoder.encode(chunk));
            }
          );

          // Save assistant message to DB after stream completes
          await addMessage(finalConvId, {
            role: "assistant",
            content: fullContent,
          });

          controller.close();
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Stream failed";
          controller.enqueue(encoder.encode(`\n\n[Error: ${message}]`));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        "X-Conversation-Id": finalConvId,
      },
    });
  } catch (error) {
    const message =
      error instanceof OpenRouterError
        ? error.message
        : error instanceof OpenAIError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Internal server error";
    const status =
      error instanceof OpenRouterError
        ? (error.status ?? 500)
        : error instanceof OpenAIError
          ? (error.status ?? 500)
          : 500;

    return new Response(JSON.stringify({ error: message }), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }
}
