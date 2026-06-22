const OPENAI_BASE_URL = "https://api.openai.com/v1";

export class OpenAIError extends Error {
  constructor(
    message: string,
    public status?: number
  ) {
    super(message);
    this.name = "OpenAIError";
  }
}

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string | { type: string; text?: string; image_url?: { url: string } }[];
}

export interface OpenAIModel {
  id: string;
  name: string;
}

const OPENAI_MODELS: OpenAIModel[] = [
  { id: "gpt-5.5", name: "GPT-5.5" },
  { id: "gpt-5", name: "GPT-5" },
  { id: "gpt-4.1", name: "GPT-4.1" },
  { id: "gpt-4o", name: "GPT-4o" },
  { id: "gpt-4o-mini", name: "GPT-4o Mini" },
  { id: "o3", name: "o3" },
  { id: "o4-mini", name: "o4 Mini" },
  { id: "o4-mini-high", name: "o4 Mini High" },
];

export class OpenAIClient {
  private apiKey: string;

  constructor() {
    const key = process.env.OPENAI_API_KEY;
    if (!key) {
      throw new OpenAIError("OPENAI_API_KEY environment variable is not set");
    }
    this.apiKey = key;
  }

  async streamChat(
    messages: ChatMessage[],
    model: string,
    onChunk: (text: string) => void
  ): Promise<string> {
    const response = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new OpenAIError(`OpenAI API error: ${errorBody}`, response.status);
    }

    if (!response.body) {
      throw new OpenAIError("No response body received");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullContent = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n").filter((line) => line.trim() !== "");

        for (const line of lines) {
          if (line === "data: [DONE]") continue;
          if (!line.startsWith("data: ")) continue;

          try {
            const json = JSON.parse(line.slice(6));
            const delta = json.choices?.[0]?.delta?.content;
            if (delta) {
              fullContent += delta;
              onChunk(delta);
            }
          } catch {
            // Skip malformed JSON lines
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    return fullContent;
  }

  async fetchModels(): Promise<OpenAIModel[]> {
    return OPENAI_MODELS;
  }
}

let clientInstance: OpenAIClient | null = null;

export function getOpenAIClient(): OpenAIClient {
  if (!clientInstance) {
    clientInstance = new OpenAIClient();
  }
  return clientInstance;
}
