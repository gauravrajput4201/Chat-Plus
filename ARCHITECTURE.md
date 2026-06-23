# Chat+ — Complete Architecture & Developer Documentation

> This document explains **everything**: how the app is structured, what every file and function does, how data flows end-to-end, and how all the pieces connect. Read this once and you'll understand the entire codebase.

---

## Table of Contents

1. [Big Picture](#1-big-picture)
2. [Folder Structure](#2-folder-structure)
3. [System Architecture Diagram](#3-system-architecture-diagram)
4. [Database Schema](#4-database-schema)
5. [Request & Data Flow](#5-request--data-flow)
6. [Streaming Flow (Step by Step)](#6-streaming-flow-step-by-step)
7. [State Management](#7-state-management)
8. [Navigation & Page Transitions](#8-navigation--page-transitions)
9. [File-by-File Reference](#9-file-by-file-reference)
   - [API Routes](#api-routes)
   - [Pages](#pages)
   - [Components](#components)
   - [Hooks](#hooks)
   - [Lib (Server Utilities)](#lib-server-utilities)
   - [Store](#store)
   - [Types](#types)
10. [Security & Rate Limiting](#10-security--rate-limiting)
11. [Key Design Decisions](#11-key-design-decisions)

---

## 1. Big Picture

Chat+ is a **full-stack AI chat application**. Here's the simplest way to understand it:

```
User types a message
       ↓
Browser sends it to /api/chat
       ↓
Server calls OpenAI or OpenRouter API
       ↓
AI response streams back token by token
       ↓
Browser shows each token in real time
       ↓
Conversation is saved in PostgreSQL
```

The frontend is a **Next.js 16 App Router** app. The backend is a set of **Next.js API Route Handlers**. There is no separate backend server — everything runs in one Next.js process.

---

## 2. Folder Structure

```
chat-plus/
├── src/
│   ├── app/                        ← Next.js App Router pages & API routes
│   │   ├── api/
│   │   │   ├── chat/route.ts       ← POST: send message, stream AI response
│   │   │   ├── models/route.ts     ← GET: list available AI models
│   │   │   ├── history/
│   │   │   │   ├── route.ts        ← GET: all conversations
│   │   │   │   └── [id]/route.ts   ← GET/DELETE: single conversation
│   │   │   └── upload/route.ts     ← POST: handle file/image upload
│   │   ├── chat/
│   │   │   └── [id]/
│   │   │       ├── page.tsx        ← Server component: fetches conversation from DB
│   │   │       ├── client.tsx      ← Client component: hydrates Zustand store
│   │   │       ├── loading.tsx     ← Skeleton shown while server fetches data
│   │   │       └── not-found.tsx   ← Shown when conversation ID doesn't exist
│   │   ├── globals.css             ← Global styles + Tailwind + CSS variables
│   │   ├── layout.tsx              ← Root HTML shell with AppShell + Providers
│   │   └── page.tsx                ← Home page (new/empty chat)
│   ├── components/
│   │   ├── chat/
│   │   │   ├── ChatWindow.tsx      ← Main chat area (messages + input)
│   │   │   ├── ChatInput.tsx       ← Text input + send button
│   │   │   ├── ChatMessage.tsx     ← Single rendered message bubble
│   │   │   ├── ChatSidebar.tsx     ← Left sidebar with conversation history
│   │   │   ├── ModelSelector.tsx   ← Provider toggle + model dropdown
│   │   │   ├── StreamingMessage.tsx← AI response while it's being streamed
│   │   │   └── ImageUpload.tsx     ← File/image attachment button
│   │   ├── layout/
│   │   │   └── AppShell.tsx        ← Sidebar + main layout wrapper
│   │   ├── ui/                     ← Low-level Radix + Tailwind primitives
│   │   │   ├── button.tsx
│   │   │   ├── select.tsx
│   │   │   ├── scroll-area.tsx
│   │   │   ├── textarea.tsx
│   │   │   ├── separator.tsx
│   │   │   ├── toggle-group.tsx
│   │   │   └── tooltip.tsx
│   │   ├── ErrorBoundary.tsx       ← React error boundary wrapper
│   │   └── providers.tsx           ← React Query provider (future-ready)
│   ├── hooks/
│   │   ├── useChat.ts              ← Send messages, stream, abort, retry
│   │   ├── useHistory.ts           ← Load + delete conversation list
│   │   └── useModels.ts            ← Fetch available models per provider
│   ├── lib/
│   │   ├── db.ts                   ← Drizzle ORM + pg connection pool
│   │   ├── schema.ts               ← Database table definitions
│   │   ├── queries.ts              ← All DB read/write functions
│   │   ├── openai.ts               ← OpenAI API client (streaming)
│   │   ├── openrouter.ts           ← OpenRouter API client (streaming)
│   │   ├── models.ts               ← Model fetcher with 10-min cache
│   │   ├── rate-limit.ts           ← Token bucket rate limiter (in-memory)
│   │   ├── env.ts                  ← Zod env validation (fail-fast on startup)
│   │   └── utils.ts                ← `cn()` class name helper
│   ├── store/
│   │   └── chatStore.ts            ← Zustand global state
│   └── types/
│       └── index.ts                ← All shared TypeScript interfaces
├── drizzle/
│   ├── 0000_init.sql               ← Generated migration SQL
│   └── meta/                       ← Drizzle migration metadata
├── drizzle.config.ts               ← Drizzle Kit config (points to schema + DB)
├── next.config.ts                  ← Next.js config
├── tailwind.config.ts              ← Tailwind theme config
└── .env                            ← Environment variables (gitignored)
```

---

## 3. System Architecture Diagram

```mermaid
graph TB
    subgraph Browser["Browser (Client)"]
        UI[React UI Components]
        ZS[Zustand Store]
        Hooks[Custom Hooks]
        UI <--> ZS
        UI --> Hooks
        Hooks --> ZS
    end

    subgraph NextJS["Next.js Server"]
        Pages[Server Components<br/>app/chat/[id]/page.tsx]
        API_Chat[POST /api/chat]
        API_Models[GET /api/models]
        API_History[GET/DELETE /api/history]
        API_Upload[POST /api/upload]
        RateLimit[Rate Limiter]
        API_Chat --> RateLimit
    end

    subgraph DB["PostgreSQL Database"]
        Conv[conversations table]
        Msgs[messages table]
        Conv -->|one-to-many| Msgs
    end

    subgraph AI["AI Providers"]
        OR[OpenRouter API]
        OAI[OpenAI API]
    end

    Browser -->|POST /api/chat| API_Chat
    Browser -->|GET /api/models| API_Models
    Browser -->|GET /api/history| API_History
    Browser -->|POST /api/upload| API_Upload
    Pages -->|Drizzle ORM| DB
    API_Chat -->|Drizzle ORM| DB
    API_History -->|Drizzle ORM| DB
    API_Chat -->|stream| OR
    API_Chat -->|stream| OAI
    OR -->|SSE chunks| API_Chat
    OAI -->|SSE chunks| API_Chat
    API_Chat -->|ReadableStream| Browser
```

---

## 4. Database Schema

There are **two tables**. That's it — simple and clean.

```mermaid
erDiagram
    conversations {
        uuid id PK "Auto-generated UUID"
        text title "First 50 chars of first message"
        text model "Model ID used (e.g. gpt-4o)"
        timestamp created_at
        timestamp updated_at "Updated on every new message"
    }

    messages {
        uuid id PK "Auto-generated UUID"
        uuid conversation_id FK "References conversations.id"
        text role "user | assistant | system"
        text content "Full message text"
        text image_url "Base64 data URL (nullable)"
        integer tokens_used "Token count (nullable)"
        timestamp created_at
    }

    conversations ||--o{ messages : "has many"
```

### Why this design?

- **Cascade delete**: When you delete a conversation, all its messages are automatically deleted (`onDelete: "cascade"`).
- **`updated_at` on conversations**: Every time a message is added, `conversations.updated_at` is bumped. The sidebar sorts by this, so the most recently active chat rises to the top.
- **No user table**: There's no auth system. This is a single-user local app.

---

## 5. Request & Data Flow

### Flow A: Sending the First Message (New Chat)

```mermaid
sequenceDiagram
    participant User
    participant ChatInput
    participant useChat Hook
    participant Zustand Store
    participant API /api/chat
    participant PostgreSQL
    participant AI Provider

    User->>ChatInput: Types message + clicks Send
    ChatInput->>useChat Hook: sendMessage("Hello")
    useChat Hook->>Zustand Store: addMessage(userMessage)
    Note over Zustand Store: UI immediately shows user bubble
    useChat Hook->>Zustand Store: setIsStreaming(true)
    useChat Hook->>API /api/chat: POST {messages, model, provider}

    API /api/chat->>API /api/chat: checkRateLimit(ip)
    API /api/chat->>PostgreSQL: createConversation(model)
    PostgreSQL-->>API /api/chat: {id: "uuid-123"}
    API /api/chat->>PostgreSQL: addMessage(convId, userMessage)
    API /api/chat->>AI Provider: streamChat(messages, model)

    Note over API /api/chat: Returns ReadableStream immediately
    Note over API /api/chat: Response header: X-Conversation-Id: uuid-123

    useChat Hook->>useChat Hook: Read X-Conversation-Id header
    useChat Hook->>Zustand Store: setActiveConversation("uuid-123")
    useChat Hook->>Browser: window.history.replaceState("/chat/uuid-123")
    Note over Browser: URL updates silently — no page reload

    loop Streaming chunks
        AI Provider-->>API /api/chat: token chunk
        API /api/chat-->>useChat Hook: raw text chunk
        useChat Hook->>Zustand Store: updateStreamingContent(chunk)
        Zustand Store-->>StreamingMessage: re-render with new text
    end

    Note over AI Provider: Stream ends
    API /api/chat->>PostgreSQL: addMessage(convId, assistantMessage)
    useChat Hook->>Zustand Store: addMessage(fullAssistantMessage)
    useChat Hook->>Zustand Store: setIsStreaming(false)
    useChat Hook->>Zustand Store: clearStreamingContent()
```

### Flow B: Opening an Existing Conversation

```mermaid
sequenceDiagram
    participant User
    participant ChatSidebar
    participant Next.js Router
    participant Server Component
    participant PostgreSQL
    participant ChatPageClient
    participant Zustand Store
    participant ChatWindow

    User->>ChatSidebar: Clicks a conversation
    ChatSidebar->>Next.js Router: startTransition(() => router.push("/chat/id"))
    Note over Next.js Router: Stays on current page while new page loads

    Next.js Router->>Server Component: Render /chat/[id]/page.tsx
    Server Component->>PostgreSQL: getConversationById(id)
    PostgreSQL-->>Server Component: conversation + messages[]

    Server Component->>ChatPageClient: <ChatPageClient conversation={data} />
    ChatPageClient->>Zustand Store: useLayoutEffect → setMessages(messages)
    Note over Zustand Store: Runs BEFORE browser paint — no flash
    Zustand Store-->>ChatWindow: Re-render with correct messages
    Next.js Router->>Browser: Swap to new page
```

---

## 6. Streaming Flow (Step by Step)

This is the most technically interesting part. Here's exactly how text appears word-by-word on screen:

```
1. Client sends POST /api/chat

2. Server creates a ReadableStream:
   const stream = new ReadableStream({
     start(controller) {
       // Every time AI sends a chunk, push it to the stream
       client.streamChat(messages, model, (chunk) => {
         controller.enqueue(encoder.encode(chunk));
       });
     }
   });

3. Server returns: new Response(stream)
   — The response body is a live stream, not a complete JSON

4. Client reads it with response.body.getReader():
   while (true) {
     const { done, value } = await reader.read();
     if (done) break;
     const chunk = decoder.decode(value);    // "Hello" → "Hello, " → "Hello, how"
     updateStreamingContent(chunk);           // appended to Zustand store
   }

5. StreamingMessage component reads streamingContent from store
   — React re-renders on every chunk update
   — User sees text appear in real time

6. When stream ends:
   — addMessage(fullContent) saves to Zustand
   — streamingContent is cleared
   — StreamingMessage disappears
   — ChatMessage (permanent) takes its place
```

### Abort / Stop Generation

```
User clicks "Stop" button
       ↓
stopGenerating() calls abortController.abort()
       ↓
fetch() throws AbortError
       ↓
Caught in catch block → saves partial content with "*[Generation stopped]*"
       ↓
setIsStreaming(false) in finally block
```

---

## 7. State Management

All UI state lives in a single **Zustand store** (`src/store/chatStore.ts`).

```mermaid
graph LR
    subgraph Store["Zustand Store (chatStore.ts)"]
        conversations["conversations[]<br/>List for sidebar"]
        activeId["activeConversationId<br/>Currently open chat"]
        messages["messages[]<br/>Current chat messages"]
        isStreaming["isStreaming: boolean"]
        streamingContent["streamingContent: string<br/>Accumulates during stream"]
        selectedModel["selectedModel: string"]
        selectedProvider["selectedProvider: Provider"]
        attachedImage["attachedImage: ImageAttachment | null"]
    end

    subgraph Persisted["Persisted to localStorage"]
        selectedModel
        selectedProvider
    end

    subgraph NotPersisted["In-memory only (resets on refresh)"]
        conversations
        activeId
        messages
        isStreaming
        streamingContent
        attachedImage
    end
```

### Why Zustand?

- **No boilerplate**: No actions, reducers, or providers needed compared to Redux.
- **Direct updates**: Call `setMessages([])` anywhere — no dispatch needed.
- **Persist middleware**: `selectedModel` and `selectedProvider` survive page refreshes via `localStorage`.
- **Selective persistence**: We only persist settings, not chat data (that lives in PostgreSQL).

### Store Actions Reference

| Action | What it does |
|--------|-------------|
| `setActiveConversation(id)` | Sets which conversation is open |
| `addMessage(msg)` | Appends one message to `messages[]` |
| `setMessages(msgs[])` | Replaces entire message list (used on page load) |
| `updateStreamingContent(chunk)` | Appends a chunk to `streamingContent` |
| `clearStreamingContent()` | Resets `streamingContent` to `""` |
| `setIsStreaming(bool)` | Flips the streaming flag |
| `setSelectedModel(id)` | Updates + persists model choice |
| `setSelectedProvider(p)` | Updates + persists provider choice |
| `setAttachedImage(img)` | Stores image for next send |
| `clearAttachment()` | Removes attached image |
| `addConversation(conv)` | Prepends new conversation to sidebar list |
| `removeConversation(id)` | Removes from list + clears messages if active |
| `setConversations(convs[])` | Replaces entire conversation list |

---

## 8. Navigation & Page Transitions

One of the tricky parts of the app is making navigation **feel instant with no blink**. Here's how it works:

### Problem: The Blink

Without special handling, every navigation in Next.js App Router shows a `loading.tsx` skeleton immediately, causing a visible flash between pages.

### Solution 1: `startTransition` in Sidebar

```typescript
// ChatSidebar.tsx
const [, startTransition] = useTransition();

const handleSelectConversation = (id: string) => {
  onClose?.();
  startTransition(() => {
    router.push(`/chat/${id}`);   // ← wrapped in startTransition
  });
};
```

`startTransition` tells React: *"This navigation is non-urgent. Stay on the current page until the new one is ready."* The `loading.tsx` skeleton is only shown if the server takes too long (>300ms).

### Solution 2: `window.history.replaceState` for New Chats

When you send the first message on the home page, we **don't navigate at all**:

```typescript
// useChat.ts — after receiving X-Conversation-Id header
window.history.replaceState(null, "", `/chat/${conversationId}`);
```

This updates the URL bar silently — zero re-render, zero navigation, zero blink. The streaming continues uninterrupted.

### Solution 3: `useLayoutEffect` in ChatPageClient

```typescript
// client.tsx
useLayoutEffect(() => {
  setActiveConversation(conversation.id);
  setMessages(conversation.messages);   // ← runs BEFORE browser paints
}, [conversation]);
```

`useLayoutEffect` runs synchronously after the DOM updates but before the browser paints. So the store is already loaded with the correct messages when the screen is first drawn — no flash of old messages.

---

## 9. File-by-File Reference

---

### API Routes

#### `src/app/api/chat/route.ts`

**Purpose:** The core of the app. Receives a chat message, calls the AI provider, and streams the response back.

**Function:** `POST(req: NextRequest)`

```
1. Extract client IP → checkRateLimit(ip)
   If limited → return 429 with Retry-After header

2. Parse body: { messages, model, provider, conversationId, imageBase64, ... }

3. Select AI client:
   provider === "openai" → getOpenAIClient()
   provider === "openrouter" → getOpenRouterClient()

4. If no conversationId → createConversation(model) → get new UUID
   Auto-generate title from first user message (first 50 chars)

5. Save user message to DB: addMessage(convId, userMessage)

6. If imageBase64 attached:
   - Is it an image? → Include as base64 data URL in message content
   - Is it a PDF/text? → extractFileContent() → append text to message

7. Format messages for AI:
   - Inject SYSTEM_PROMPT into first user message
   - Ensure no consecutive same-role messages (some providers require this)

8. Create ReadableStream:
   client.streamChat(messages, model, (chunk) => {
     controller.enqueue(encoder.encode(chunk))   // push each token to stream
   })

9. After stream completes:
   addMessage(convId, assistantMessage)   // save full response to DB

10. Return: new Response(stream, {
      headers: {
        "X-Conversation-Id": convId,    // client reads this to update URL
        "Content-Type": "text/plain",
        "Transfer-Encoding": "chunked"
      }
    })
```

---

#### `src/app/api/models/route.ts`

**Purpose:** Returns the list of available AI models for the selected provider.

**Function:** `GET(req: NextRequest)`

```
1. Read ?provider= query param (default: "openrouter")
2. provider === "openai"   → getOpenAIModels()
3. provider === "openrouter" → getAvailableModels()
4. Both use a 10-minute in-memory cache
5. Return JSON array of Model objects
```

---

#### `src/app/api/history/route.ts`

**Purpose:** Fetch all conversations for the sidebar.

**Function:** `GET()`

```
1. getConversations() → SELECT * FROM conversations ORDER BY updated_at DESC
2. Return JSON array
```

---

#### `src/app/api/history/[id]/route.ts`

**Purpose:** Fetch or delete a single conversation.

**`GET(req, { params })`**
```
1. getConversationById(id)
   → SELECT conversation + all messages (ordered by created_at ASC)
2. If not found → 404
3. Return { conversation }
```

**`DELETE(req, { params })`**
```
1. deleteConversation(id)
   → DELETE FROM conversations WHERE id = ?
   → Cascade deletes all messages automatically
2. Return 204 No Content
```

---

#### `src/app/api/upload/route.ts`

**Purpose:** Accepts a file upload and converts it to a base64 data URL that the chat API can use.

**Function:** `POST(req)`

```
1. Parse multipart form data
2. Read file as ArrayBuffer → convert to base64
3. Return { base64: "data:image/jpeg;base64,..." }
```

---

### Pages

#### `src/app/page.tsx` — Home / New Chat

```typescript
export default function Home() {
  useLayoutEffect(() => {
    setActiveConversation(null);   // no active conversation
    setMessages([]);               // empty message list
  }, []);

  return <ChatWindow />;           // renders empty chat with welcome screen
}
```

**Key point:** `useLayoutEffect` runs synchronously before paint — this ensures the store is reset to empty before the home page is drawn, preventing any flash of a previous conversation's messages.

---

#### `src/app/chat/[id]/page.tsx` — Conversation Page

```typescript
// This is a SERVER COMPONENT — runs on the server
export default async function ChatPage({ params }) {
  const { id } = await params;
  const conversation = await getConversationById(id);  // direct DB query

  if (!conversation) notFound();   // → renders not-found.tsx

  return <ChatPageClient conversation={conversation} />;
}
```

**Key point:** Data fetching happens on the **server**, not the client. The component receives the full conversation (including all messages) as props — no loading spinner needed for the data itself.

---

#### `src/app/chat/[id]/client.tsx` — Client Hydration Shell

```typescript
export function ChatPageClient({ conversation }) {
  useLayoutEffect(() => {
    // Runs synchronously before browser paint
    setActiveConversation(conversation.id);
    setMessages(conversation.messages);
  }, [conversation]);

  return <ChatWindow initialMessages={conversation.messages} />;
}
```

**Why does this exist?** The server component fetches data but can't touch Zustand (which is client-side). This thin client wrapper bridges them — it takes the server-fetched data and puts it into the store.

---

#### `src/app/chat/[id]/loading.tsx` — Skeleton Fallback

Shown automatically by Next.js while the server component is fetching. Displays animated skeleton bones that match the shape of the actual UI (messages + input bar). Users see this for ~100-300ms before real content loads.

---

### Components

#### `src/components/layout/AppShell.tsx`

The root layout wrapper. Renders:
- **Desktop**: persistent sidebar on the left, main content on the right
- **Mobile**: sidebar hidden by default, opens as an overlay when the menu button is tapped

```
AppShell
├── <aside> (sidebar — fixed on mobile, relative on desktop)
│   └── <ChatSidebar />
└── <div> (main content area)
    ├── <header> (mobile only — menu toggle button)
    └── <main>
        └── {children}   ← page content injected here
```

---

#### `src/components/chat/ChatWindow.tsx`

The main chat area. Contains:
- **Top bar**: Stop button (during streaming) + ModelSelector
- **Message list**: Scrollable area with all ChatMessage bubbles
- **Streaming area**: StreamingMessage (visible only during streaming)
- **Empty state**: Welcome screen with suggested prompts (when no messages)
- **Input area**: ChatInput at the bottom

**Auto-scroll logic:**
- New message arrives → smooth scroll to bottom
- Streaming in progress → instant scroll (no jank) via `requestAnimationFrame`

---

#### `src/components/chat/ChatMessage.tsx`

Renders a single message bubble.
- **User messages**: Right-aligned, plain text, shows attached image if present
- **Assistant messages**: Left-aligned with AI avatar icon, renders markdown via `react-markdown`
- Markdown features: code blocks with syntax highlighting, tables, lists, bold/italic, links

---

#### `src/components/chat/StreamingMessage.tsx`

Shown **only while the AI is generating a response**. Reads `streamingContent` from Zustand and renders it as markdown in real time. Has a pulsing cursor at the end to indicate live generation.

When streaming ends, this component disappears and a regular `ChatMessage` (with the full content) takes its place.

---

#### `src/components/chat/ChatInput.tsx`

The message input at the bottom.
- Auto-resizes textarea as you type
- Pressing **Enter** sends the message; **Shift+Enter** adds a new line
- Disabled while streaming is in progress
- Listens for `chat:prompt` custom events (fired when suggested prompts are clicked)

---

#### `src/components/chat/ChatSidebar.tsx`

The left sidebar.

| Function | What it does |
|----------|-------------|
| `handleNewChat()` | Navigates to `/` with `startTransition` (no blink) |
| `handleSelectConversation(id)` | Navigates to `/chat/id` with `startTransition` |
| `handleDelete(e, id)` | Calls `deleteConversation(id)`, redirects to `/` if active |
| `formatDate(date)` | Formats timestamps: "Today", "Yesterday", "3d ago", "Jun 5" |

---

#### `src/components/chat/ModelSelector.tsx`

Two controls in the top bar:
1. **Provider toggle** (OpenRouter / OpenAI) — a radio toggle group
2. **Model dropdown** — lists all models from the selected provider

When you change provider, it fetches that provider's models via `useModels` hook and resets to the default model for that provider.

---

#### `src/components/chat/ImageUpload.tsx`

A file input button that accepts images and PDFs. On file selection:
1. Reads the file as a base64 data URL
2. Stores it in Zustand (`attachedImage`)
3. Shows a preview thumbnail in the input area
4. On send, the base64 string is included in the API request body

---

### Hooks

#### `src/hooks/useChat.ts`

The most important hook. Manages the entire send-message lifecycle.

```
sendMessage(content: string)
│
├── Guard: if already streaming, return early
├── Build userMessage object with crypto.randomUUID()
├── addMessage(userMessage) → shows message immediately in UI
├── Build apiMessages array from store messages + new message
├── setIsStreaming(true)
├── Create AbortController for cancellation
│
├── POST /api/chat with retry loop (maxRetries: 1)
│   ├── On success:
│   │   ├── Read X-Conversation-Id header
│   │   ├── If new conversation:
│   │   │   ├── setActiveConversation(id)
│   │   │   ├── addConversation(...)
│   │   │   └── window.history.replaceState("/chat/id")
│   │   ├── Get ReadableStream reader
│   │   ├── Decode chunks → updateStreamingContent(chunk)
│   │   └── After done → addMessage(fullAssistantMessage)
│   │
│   ├── On AbortError: save partial content + return
│   └── On network error: retry once, then show error message
│
└── finally: setIsStreaming(false), clearStreamingContent()
```

---

#### `src/hooks/useHistory.ts`

Manages the conversation list in the sidebar.

```
useHistory()
├── useEffect on mount → fetch("/api/history") → setConversations(data)
├── deleteConversation(id):
│   ├── removeConversation(id) from Zustand store (optimistic UI)
│   └── DELETE /api/history/id (server sync)
└── Returns: { conversations, deleteConversation, isLoading }
```

**Optimistic update**: The conversation disappears from the sidebar immediately when deleted, without waiting for the server to respond.

---

#### `src/hooks/useModels.ts`

Fetches available models from `/api/models`.

```
useModels(provider: Provider)
├── useEffect on mount + provider change:
│   └── GET /api/models?provider={provider}
├── Returns: { models: Model[], isLoading, error }
└── Models are cached on the server for 10 minutes
```

---

### Lib (Server Utilities)

#### `src/lib/db.ts`

```typescript
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });
```

Creates a **connection pool** (multiple reusable connections to PostgreSQL). Drizzle wraps the pool with a type-safe query builder.

---

#### `src/lib/schema.ts`

Defines the two database tables using Drizzle's schema builder. The schema is the single source of truth — TypeScript types are inferred from it automatically.

---

#### `src/lib/queries.ts`

All database operations in one place:

| Function | SQL equivalent |
|----------|---------------|
| `createConversation(model)` | `INSERT INTO conversations ...` |
| `getConversations()` | `SELECT * FROM conversations ORDER BY updated_at DESC` |
| `getConversationById(id)` | `SELECT ... JOIN messages WHERE id = ?` |
| `addMessage(convId, msg)` | `INSERT INTO messages ...` + bumps `updated_at` |
| `updateConversationTitle(id, title)` | `UPDATE conversations SET title = ?` |
| `deleteConversation(id)` | `DELETE FROM conversations WHERE id = ?` (cascades to messages) |
| `updateConversationModel(id, model)` | `UPDATE conversations SET model = ?` |

---

#### `src/lib/openrouter.ts` and `src/lib/openai.ts`

Both follow the same pattern:

```
class OpenRouterClient / OpenAIClient
├── constructor(): reads API key from env, throws if missing
├── streamChat(messages, model, onChunk):
│   ├── POST to provider API with stream: true
│   ├── Read response as Server-Sent Events (SSE)
│   ├── Parse each "data: {...}" line
│   ├── Extract delta.content text
│   └── Call onChunk(text) for each token
└── fetchModels(): GET /models → return list
```

The SSE parsing loop:
```
data: {"choices":[{"delta":{"content":"Hello"}}]}
           ↓ parse JSON
           ↓ extract "Hello"
           ↓ call onChunk("Hello")
           ↓ controller.enqueue("Hello") → sent to client
```

---

#### `src/lib/models.ts`

Wraps the OpenRouter and OpenAI model fetchers with a **10-minute in-memory cache**:

```
getAvailableModels():
├── If cache is fresh (< 10 min old) → return cached list
├── Otherwise → call OpenRouter API
└── Transform + cache result

getOpenAIModels():
├── If cache is fresh → return cached list
└── Otherwise → call OpenAI API
```

Why cache? The OpenRouter API has hundreds of models. Fetching them on every request would be slow and hit rate limits. 10 minutes is a good balance — models don't change frequently.

---

#### `src/lib/rate-limit.ts`

A **token bucket** rate limiter stored in memory.

```
How the token bucket works:
┌─────────────────────────────────────────────┐
│  Each IP gets a bucket with 20 tokens        │
│  Each request consumes 1 token               │
│  Bucket refills to 20 every 60 seconds       │
│  If bucket is empty → 429 Too Many Requests  │
└─────────────────────────────────────────────┘

checkRateLimit(ip):
├── Get or create bucket for this IP
├── If 60s have passed → refill to 20 tokens
├── If tokens > 0 → consume 1, return allowed: true
└── Otherwise → return allowed: false
```

Cleanup runs every 5 minutes to remove stale IP entries and prevent memory leaks.

---

#### `src/lib/env.ts`

Validates all required environment variables at startup using Zod:

```typescript
const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  OPENROUTER_API_KEY: z.string().min(1),
  OPENAI_API_KEY: z.string().min(1),
  NEXT_PUBLIC_APP_URL: z.string().url(),
});
```

If any variable is missing or malformed, the app crashes immediately with a clear error message — better than a mysterious runtime failure later.

---

### Store

#### `src/store/chatStore.ts`

```typescript
create<ChatState & ChatActions>()(
  persist(
    (set) => ({ ...state, ...actions }),
    {
      name: "chat-plus-settings",
      partialize: (state) => ({
        selectedModel: state.selectedModel,      // ← only these two
        selectedProvider: state.selectedProvider  //   are saved to localStorage
      })
    }
  )
)
```

The `partialize` function controls what gets serialized to `localStorage`. We only persist user preferences (model + provider), not chat state — chat is fetched fresh from the DB each time.

---

### Types

#### `src/types/index.ts`

All shared TypeScript interfaces. Inferred from the database schema where possible:

```typescript
type Conversation = typeof conversations.$inferSelect;
type Message = typeof messages.$inferSelect;
type ConversationWithMessages = Conversation & { messages: Message[] };
type Provider = "openai" | "openrouter";
interface Model { id, name, provider, contextLength, supportsImages }
interface ImageAttachment { file, preview, base64 }
```

---

## 10. Security & Rate Limiting

| Concern | How it's handled |
|---------|-----------------|
| **API key exposure** | Keys are server-side only (never in `NEXT_PUBLIC_*`) |
| **Rate limiting** | Token bucket: 20 requests/min per IP |
| **Input validation** | Zod validates env vars; messages array checked before use |
| **SQL injection** | Impossible — Drizzle uses parameterized queries |
| **Sensitive data in git** | `.env*` is in `.gitignore`; `.env.local.example` with placeholder values is committed |
| **XSS in markdown** | `react-markdown` sanitizes HTML by default |
| **Cascade deletes** | Messages are deleted when their conversation is deleted |

---

## 11. Key Design Decisions

### Why Next.js App Router (not Pages Router)?

- **Server Components**: The chat page (`/chat/[id]/page.tsx`) fetches data directly from PostgreSQL on the server — no client-side loading spinner needed.
- **Nested layouts**: `layout.tsx` wraps all pages with `AppShell` once, avoiding re-mounting the sidebar on every navigation.
- **`loading.tsx`**: Automatic Suspense boundary with skeleton UI, zero extra code.

### Why Zustand (not Context API or Redux)?

- Zero boilerplate — no action creators, reducers, or providers to wrap the app.
- Direct store updates (`setMessages([])`) work from anywhere including API callbacks.
- Tiny bundle size (~1KB gzipped).

### Why `window.history.replaceState` instead of `router.replace`?

When you send the first message, calling `router.replace("/chat/id")` would trigger a full Next.js navigation, showing the `loading.tsx` skeleton and interrupting the streaming. `window.history.replaceState` silently updates the URL bar without React knowing about it — the stream continues uninterrupted.

### Why Drizzle ORM (not Prisma)?

- Drizzle generates raw SQL that's predictable and fast.
- Schema is plain TypeScript — no separate `.prisma` file to learn.
- `drizzle-kit push` syncs schema directly without needing migrations in development.

### Why raw SSE streaming (not Vercel AI SDK)?

Full control over the stream format. The AI SDK adds helpful abstractions but also adds significant bundle size and constraints on how you handle retries, errors, and partial saves.