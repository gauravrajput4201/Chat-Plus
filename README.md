<div align="center">

# Chat+

**A fast, production-ready AI chat app with streaming, multi-provider support, and persistent history.**

Built with Next.js 16 · TypeScript · PostgreSQL · Tailwind CSS v4

</div>

---

## Features

| | |
|---|---|
| **Dual AI Provider** | Switch between OpenAI and OpenRouter in one click |
| **Streaming Responses** | Real-time token-by-token output via Server-Sent Events |
| **Conversation History** | Full chat history persisted in PostgreSQL |
| **Image Attachments** | Upload or paste images for vision-capable models |
| **Model Selector** | All OpenAI models + every free OpenRouter model |
| **Stop Generation** | Abort a stream mid-response at any time |
| **Rate Limiting** | Token-bucket limiter — 20 requests/min per IP |
| **Smooth Navigation** | Zero-blink page transitions using React `startTransition` |
| **Responsive UI** | Mobile sidebar overlay, persistent desktop sidebar |
| **Dark Theme** | Custom dark palette with warm accent colors |

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript (strict) |
| Database | PostgreSQL + Drizzle ORM |
| State | Zustand with persist middleware |
| Styling | Tailwind CSS v4 |
| AI Providers | OpenAI API, OpenRouter API |
| Markdown | react-markdown + remark-gfm + react-syntax-highlighter |
| Runtime | Bun |

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts          # Streaming chat endpoint (SSE)
│   │   ├── models/route.ts        # Unified model list for both providers
│   │   ├── history/route.ts       # Conversation CRUD
│   │   ├── history/[id]/route.ts  # Single conversation fetch/delete
│   │   └── upload/route.ts        # Image upload handler
│   ├── chat/[id]/
│   │   ├── page.tsx               # Server component — fetches conversation
│   │   ├── client.tsx             # Client hydration shell
│   │   ├── loading.tsx            # Skeleton fallback
│   │   └── not-found.tsx          # 404 for invalid IDs
│   ├── page.tsx                   # Home / new chat
│   └── layout.tsx                 # Root layout with AppShell
├── components/
│   ├── chat/                      # ChatWindow, ChatInput, ChatMessage,
│   │                              # ModelSelector, StreamingMessage, ImageUpload
│   ├── layout/AppShell.tsx        # Sidebar + main layout
│   └── ui/                        # Radix-based primitives (Button, Select, …)
├── hooks/
│   ├── useChat.ts                 # Send messages, handle streaming, abort
│   ├── useHistory.ts              # Fetch & delete conversation list
│   └── useModels.ts               # Load available models per provider
├── lib/
│   ├── openai.ts                  # OpenAI streaming client
│   ├── openrouter.ts              # OpenRouter streaming client
│   ├── db.ts                      # Drizzle + pg connection pool
│   ├── schema.ts                  # Database schema (conversations + messages)
│   ├── queries.ts                 # Type-safe DB queries
│   ├── models.ts                  # Model metadata & fetcher
│   ├── rate-limit.ts              # Token bucket rate limiter
│   └── env.ts                     # Zod environment validation
├── store/chatStore.ts             # Zustand global store
└── types/index.ts                 # Shared TypeScript interfaces
```

## Getting Started

### Prerequisites

- [Bun](https://bun.sh) (or Node.js 18+)
- PostgreSQL running locally

### 1. Clone & Install

```bash
git clone https://github.com/gauravrajput4201/Chat-Plus.git
cd Chat-Plus
bun install
```

### 2. Configure Environment

```bash
cp .env.local.example .env
```

Edit `.env` and fill in your keys:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/chatplus
OPENROUTER_API_KEY=sk-or-v1-...
OPENAI_API_KEY=sk-proj-...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Get your keys:
- OpenRouter → [openrouter.ai/keys](https://openrouter.ai/keys)
- OpenAI → [platform.openai.com/api-keys](https://platform.openai.com/api-keys)

### 3. Set Up Database

```bash
# Create the database
createdb chatplus

# Push the schema
bunx drizzle-kit push
```

### 4. Run

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `OPENROUTER_API_KEY` | ✅ | API key from OpenRouter |
| `OPENAI_API_KEY` | ✅ | API key from OpenAI |
| `NEXT_PUBLIC_APP_URL` | ✅ | Public URL (used for CORS / metadata) |

## Scripts

```bash
bun dev          # Development server (Turbopack)
bun build        # Production build
bun start        # Start production server
bun lint         # Run ESLint
bunx drizzle-kit push     # Sync schema to database
bunx drizzle-kit studio   # Open Drizzle Studio (DB GUI)
```

## How It Works

1. **New chat** — First message is sent to `/api/chat`. The server streams the response via SSE and returns the new `conversationId` in a response header. The URL updates to `/chat/:id` using `history.replaceState` — no navigation, no flash.
2. **Streaming** — The client reads the stream chunk-by-chunk and appends to the Zustand store in real time. The user can stop at any time via an `AbortController`.
3. **History** — Each conversation and its messages are stored in PostgreSQL. The sidebar loads history via `useHistory` and navigates with `startTransition` for instant, blink-free transitions.
4. **Models** — On load, the app fetches available models from both providers and populates the dropdown. The selected model and provider are persisted in `localStorage`.

## License

MIT

