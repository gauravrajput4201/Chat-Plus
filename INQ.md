# Chat+ — Interview Preparation Guide

> Use this file to prepare for interviews. Every question an interviewer can ask about this project — and how to answer it confidently.

---

## 1. The 30-Second Intro (Say This First)

> *"I built a full-stack AI chat application called Chat+ using Next.js 16, TypeScript, and PostgreSQL. It supports real-time streaming responses from both OpenAI and OpenRouter, persists full conversation history in a database, and handles ǐmage/file uploads. The interesting engineering challenges were implementing token-by-token streaming, making page transitions feel instant without any blink, and designing a clean separation between server and client responsibilities."*


## 2. The 2-Minute Walkthrough (When They Say "Tell Me About It")

Walk them through this order:

**1. What it does (user perspective)**
> "The user opens the app, types a message, and sees the AI response appear word by word in real time — just like ChatGPT. They can switch between different AI models and providers, attach images, and all their conversations are saved and accessible from the sidebar."

**2. How it's built (tech stack)**
**3. The hardest part**
> "The most technically interesting part was the streaming. The AI response doesn't come back as one complete JSON — it arrives as a stream of tiny chunks, one token at a time. I had to implement Server-Sent Events on the server, read the stream on the client, and update the UI on every chunk without causing layout jank."

**4. What you're proud of**
> "I'm proud of the zero-blink navigation. Most apps flash a loading skeleton when you switch between pages. I eliminated that by using React's `startTransition` and `useLayoutEffect` strategically, and by updating the URL silently with `window.history.replaceState` instead of triggering a full navigation during a stream."

---

## 3. Question Bank — With Answers

---

### 🔵 About the Project

**Q: Why did you build this?**
> "I wanted to understand how streaming AI responses actually work under the hood — not just use an SDK that hides the complexity. I also wanted to practice Next.js App Router's server component model, which was a meaningful shift from the Pages Router."

---

**Q: What was the most challenging part?**
> "Two things. First, the streaming — reading a live HTTP stream on the client, parsing SSE format, and updating React state on every chunk without performance issues. Second, the page transitions — the default Next.js App Router behavior flashes a loading skeleton on every navigation, which looks bad. I had to understand React's concurrent rendering model to eliminate that."

---

**Q: What would you do differently if you started over?**
> "I'd add user authentication from day one. Right now it's single-user. Adding auth would require associating conversations with users, which changes the DB schema. Retrofitting auth is always harder than designing for it upfront. I'd also use the Vercel AI SDK for the streaming layer — I reinvented a lot of that wheel manually."

---

**Q: How would you scale this to 10,000 users?**
> "Currently the rate limiter is in-memory, which only works on a single server instance. At scale I'd replace it with Redis. The PostgreSQL connection pool would need tuning — or swap to PlanetScale/Neon for serverless-compatible connections. I'd also move image storage from base64 in the DB to S3/R2, because base64 images in a PostgreSQL `text` column are very inefficient at scale."

---

### 🔵 About Next.js & Architecture

**Q: Why Next.js App Router instead of Pages Router?**
> "Two main reasons. Server Components let me fetch the conversation directly from PostgreSQL on the server and pass it as props — no client-side loading state needed for that data. And the nested layout system means `AppShell` (the sidebar) is mounted once and never re-renders during navigation, which is impossible to do cleanly in the Pages Router."

---

**Q: Explain Server Components vs Client Components in your project.**
> "The `/chat/[id]/page.tsx` is a Server Component — it runs only on the server, directly queries PostgreSQL with Drizzle, and has zero client-side JavaScript. It passes the data down to `ChatPageClient`, which is a Client Component that can use hooks, Zustand, and browser APIs. The rule I follow: if it needs `useState`, `useEffect`, or browser APIs, it's a Client Component. Otherwise, keep it on the server."

---

**Q: Why do you have a `client.tsx` wrapper inside the chat page folder?**
> "Server Components can fetch data but can't interact with Zustand, which is client-side state. So I have a thin Client Component wrapper — `ChatPageClient` — whose only job is to receive the server-fetched conversation and put it into the Zustand store using `useLayoutEffect`. It's a bridge between server data and client state."

---

**Q: What does `loading.tsx` do?**
> "It defines the Suspense fallback for that route segment. While the server component is fetching data from the database, Next.js automatically shows `loading.tsx` instead. Mine shows an animated skeleton that looks like chat messages — same layout as the real content, so the visual shift is minimal when real data loads."

---

**Q: How does the App Router handle the URL `/chat/[id]`?**
> "Next.js uses file-system routing. The folder `app/chat/[id]/` creates a dynamic route where `[id]` is a URL parameter. When someone visits `/chat/abc-123`, the `page.tsx` inside that folder receives `params.id === "abc-123"` as a prop. The server component then queries the DB with that ID."

---

### 🔵 About Streaming

**Q: Explain how the streaming works end to end.**
> "The client sends a POST request to `/api/chat`. On the server, I call the AI provider's API with `stream: true` — this gives me back a stream of Server-Sent Events. I read that stream and immediately pipe it into a `ReadableStream` that I return as the HTTP response body. On the client, I use `response.body.getReader()` to read the stream chunk by chunk. Each chunk is decoded and appended to the `streamingContent` field in Zustand. The `StreamingMessage` component re-renders on every store update, so the user sees text appearing in real time."

---

**Q: What is SSE (Server-Sent Events)?**
> "SSE is a text protocol over HTTP where the server pushes data to the client in a single long-lived connection. Each message is a line prefixed with `data:`. In the AI context, the provider sends: `data: {"choices":[{"delta":{"content":"Hello"}}]}`. I parse each line, extract the `delta.content`, and push it downstream."

---

**Q: How does the "Stop" button work?**
> "I create an `AbortController` before the fetch call and pass `controller.signal` to the fetch options. When the user clicks Stop, I call `controller.abort()`. This throws an `AbortError` inside the stream reader loop. I catch it, save whatever partial content has been received so far, and add `*[Generation stopped]*` to the end. The `finally` block always resets `isStreaming` to false."

---

**Q: How do you update the URL without causing a page reload during streaming?**
> "When the server responds, it includes an `X-Conversation-Id` header with the new conversation's UUID. At that point I call `window.history.replaceState(null, '', '/chat/uuid')`. This updates the browser's address bar and history stack without triggering any React re-render or Next.js navigation. The stream continues uninterrupted."

---

### 🔵 About State Management

**Q: Why Zustand instead of Redux or Context API?**
> "Zustand requires zero boilerplate. There are no actions, reducers, or `dispatch` calls — you just call `setMessages([])` directly from anywhere. It's also trivial to read store state outside of React components, which I do in the `finally` block of `useChat` to ensure streaming state is always cleaned up. Redux would be overkill for this scale. Context API causes unnecessary re-renders when any part of the context changes."

---

**Q: What state is persisted to localStorage and why?**
> "Only `selectedModel` and `selectedProvider`. These are user preferences — you don't want to re-select your preferred model every time you open the app. Chat messages and conversation list are not persisted in `localStorage` because they're in PostgreSQL. Zustand's `persist` middleware with `partialize` lets me selectively choose what gets serialized."

---

**Q: Explain the `streamingContent` field in your store.**
> "During streaming, I don't want to call `addMessage()` on every token because that would create a new array reference (and re-render the full message list) hundreds of times per second. Instead, I have a separate `streamingContent` string that gets chunks appended to it. Only the `StreamingMessage` component subscribes to this field. When streaming ends, I call `addMessage()` once with the full content, then clear `streamingContent`."

---

### 🔵 About the Database

**Q: Walk me through your database schema.**
> "Two tables: `conversations` and `messages`. A conversation has an ID, title, the model used, and timestamps. Messages have an ID, a foreign key to their conversation, the role (user/assistant/system), the content, an optional image URL, and a created timestamp. Messages cascade delete when their conversation is deleted. Every time a message is added, the conversation's `updated_at` is bumped so the sidebar always shows the most recently active chat at the top."

---

**Q: Why Drizzle ORM instead of Prisma?**
> "Drizzle's schema is plain TypeScript with no separate `.prisma` file or language to learn. The generated SQL is clean and predictable. `drizzle-kit push` syncs the schema directly to the database without creating a migration file in development — faster iteration. TypeScript types are inferred directly from the schema definitions, so there's no type generation step."

---

**Q: How do you prevent SQL injection?**
> "Drizzle uses parameterized queries internally — you never concatenate user input into a SQL string. The query builder generates `WHERE id = $1` with the value passed separately, so injection is structurally impossible."

---

### 🔵 About Performance & Security

**Q: How does your rate limiting work?**
> "I implemented a token bucket algorithm in memory. Each IP address gets a bucket with 20 tokens. Each request consumes one token. The bucket refills to 20 every 60 seconds. If a request arrives when the bucket is empty, the server returns 429 with a `Retry-After` header. A cleanup interval runs every 5 minutes to remove stale IP entries and prevent the Map from growing forever."

---

**Q: What are the security limitations of your current approach?**
> "The rate limiter is in-memory and per-process. On a multi-instance deployment, each instance has its own buckets — so a user could send 20 requests to each instance. The fix is Redis with an atomic decrement. Also, there's no authentication, so anyone with the URL can use the app and rack up API costs. For production, I'd add auth and per-user rate limits."

---

**Q: How do you validate environment variables?**
> "I use Zod at the top of `src/lib/env.ts` to define a schema for all required environment variables. On server startup, Zod parses `process.env`. If any variable is missing or wrong format, the app throws immediately with a clear error message pointing to exactly which variable is wrong. This is much better than a mysterious `undefined is not a function` error deep in the call stack."

---

### 🔵 About TypeScript

**Q: How do you keep types in sync with the database?**
> "Drizzle's `$inferSelect` utility infers TypeScript types directly from the schema. For example: `type Conversation = typeof conversations.$inferSelect`. If I add a column to the schema, the type automatically includes it — no manual sync needed."

---

**Q: What is the `ConversationWithMessages` type?**
> "It's an intersection: `Conversation & { messages: Message[] }`. Drizzle's relational query (`findFirst` with `with: { messages: true }`) returns this shape. Having a named type for it means every function that returns a full conversation with its messages is explicitly typed — no implicit `any`."

---

## 4. Behavioral Questions (STAR Format)

**Q: Tell me about a technical problem you solved.**

> **Situation:** After implementing navigation in the chat app, I noticed a visible flash (blink) every time the user navigated between conversations or started a new chat.
>
> **Task:** Eliminate the flash without degrading user experience or making the code significantly more complex.
>
> **Action:** I identified three separate root causes. First, calling `setMessages([])` before navigation caused the current page to re-render empty before the new page loaded — fixed by removing that premature reset. Second, `router.replace()` during active streaming showed the loading skeleton over the stream — fixed by using `window.history.replaceState` instead. Third, messages from the previous conversation flashed for one frame on the new page — fixed by changing `useEffect` to `useLayoutEffect` in the client hydration component. I also wrapped all `router.push()` calls in React's `startTransition` to defer showing the loading skeleton.
>
> **Result:** Completely blink-free navigation across all three scenarios — new chat, existing chat, and switching conversations.

---

**Q: How did you approach a feature you hadn't built before?**

> **Situation:** I'd never implemented SSE streaming from scratch before — I'd only used libraries that abstracted it.
>
> **Task:** Build the full streaming pipeline: AI provider → server → client → UI, without relying on a streaming SDK.
>
> **Action:** I read the OpenAI streaming API docs and studied the SSE protocol format. I built the server side first using a `ReadableStream` and tested it with `curl`. Then I built the client reader using `response.body.getReader()` and confirmed chunks were arriving. Finally, I connected it to Zustand and the UI.
>
> **Result:** A working streaming implementation that I fully understand and can debug at any layer of the stack.

---

## 5. Quick-Fire Facts (For Fast Interviews)

| Question | Answer |
|---|---|
| Framework | Next.js 16, App Router |
| Language | TypeScript (strict mode) |
| Database | PostgreSQL + Drizzle ORM |
| State | Zustand with localStorage persist |
| Styling | Tailwind CSS v4 |
| AI Providers | OpenAI API + OpenRouter API |
| Streaming method | SSE → ReadableStream → `getReader()` |
| Rate limit | Token bucket, 20 req/min per IP |
| Auth | None (single-user local app) |
| Package manager | Bun |
| Lines of code | ~3,500 |
| Tables in DB | 2 (conversations, messages) |
| API routes | 5 (chat, models, history, history/[id], upload) |

---

## 6. Questions to Ask the Interviewer

These show you think deeply about engineering:

- *"How does your team handle streaming AI responses at scale — do you use SSE or WebSockets?"*
- *"What's your approach to rate limiting across multiple service instances?"*
- *"How do you think about the tradeoff between server components and client components in Next.js?"*
- *"Are you using any AI SDKs like Vercel AI SDK, or building closer to the raw API?"*
