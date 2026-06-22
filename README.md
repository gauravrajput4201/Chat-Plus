# Chat+

A production-ready AI chat web app built with Next.js 15 (App Router).

## Features

- **Dual Provider Support** — Toggle between OpenAI and OpenRouter
- **OpenAI Models** — GPT-5.5, GPT-5, GPT-4.1, GPT-4o, GPT-4o Mini, o3, o4 Mini, o4 Mini High
- **OpenRouter** — All free models available on OpenRouter
- **Streaming Responses** — Real-time token-by-token output via SSE
- **Conversation History** — Persisted in PostgreSQL with full message history
- **Image Attachments** — Paste or upload images for vision models
- **Dark Theme** — Custom dark UI with accent colors
- **Rate Limiting** — Token bucket (20 req/min per IP)
- **Stop Generation** — Abort streaming mid-response
- **Responsive** — Mobile sidebar overlay, desktop persistent sidebar

## Tech Stack

- **Framework:** Next.js 15 (App Router, Turbopack)
- **Language:** TypeScript (strict)
- **Database:** PostgreSQL + Drizzle ORM
- **State:** Zustand with persist middleware
- **Styling:** Tailwind CSS v4
- **AI:** OpenAI API + OpenRouter API
- **Markdown:** react-markdown + remark-gfm + react-syntax-highlighter

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts        # Streaming chat endpoint
│   │   ├── models/route.ts      # Models list (both providers)
│   │   ├── history/route.ts     # Conversation history CRUD
│   │   └── upload/route.ts      # Image upload
│   ├── chat/[id]/               # Conversation page
│   ├── page.tsx                 # Home / new chat
│   └── layout.tsx               # Root layout
├── components/
│   ├── chat/                    # ChatWindow, ChatInput, ChatMessage, ModelSelector
│   └── layout/                  # AppShell with sidebar
├── hooks/                       # useChat, useModels, useHistory
├── lib/
│   ├── openai.ts                # OpenAI client
│   ├── openrouter.ts            # OpenRouter client
│   ├── db.ts                    # PostgreSQL connection (Drizzle)
│   ├── models.ts                # Model list fetcher (both providers)
│   ├── queries.ts               # Database queries
│   ├── rate-limit.ts            # Token bucket rate limiter
│   └── env.ts                   # Environment validation (Zod)
├── store/                       # Zustand store
└── types/                       # TypeScript interfaces
```

## Getting Started

### Prerequisites

- Node.js 18+ or Bun
- PostgreSQL running locally

### Setup

```bash
# Install dependencies
bun install

# Set up environment variables (edit .env with your keys)
cp .env.example .env

# Push database schema
bunx drizzle-kit push

# Start dev server
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `OPENROUTER_API_KEY` | API key from OpenRouter |
| `OPENAI_API_KEY` | API key from OpenAI |
| `NEXT_PUBLIC_APP_URL` | Public URL of the app |

## Scripts

```bash
bun dev       # Start development server
bun build     # Production build
bun start     # Start production server
bun lint      # Run ESLint
```

