# Plan: AI RAG Chatbot Integration

Add a floating AI assistant to DuaFlorist that answers customer questions based on store products and flower meanings.

## Context
- **Tech Stack:** Vanilla JS, CSS, Supabase.
- **Current Data:** `products` table (name, price, desc), `meanings` table (flower meanings).

## User Review Required
> [!IMPORTANT]
> The plan assumes a Supabase Edge Function named `ai-chat` will handle the LLM logic. The frontend will call this function.

---

## Tasks

### Task 1: UI - Chat Bubble and Window (CSS/HTML)
- **Description:** Inject the chat UI into the DOM and style it to match the brand.
- **Steps:**
    1. Create `js/chat.js` with `renderChatUI()` function.
    2. Add styles to `css/main.css` for `.chat-bubble`, `.chat-window`, `.message-ai`, `.message-user`.
    3. Call `renderChatUI()` in `js/app.js`.
- **Expected:** A pink/green floating bubble appears at bottom-right. Clicking it opens a chat panel.
- **Commit:** `ui: add floating chat bubble and window styles`

### Task 2: UI - Message Handling and State
- **Description:** Implement sending/receiving logic with mock responses and "typing" animation.
- **Steps:**
    1. In `js/chat.js`, implement `appendMessage(text, sender)`.
    2. Add event listener to the chat input (Enter key).
    3. Implement a mock response delay with a "..." indicator.
- **Expected:** Users can type messages; messages appear in bubbles; AI responds with a placeholder after 1s.
- **Commit:** `feat: implement chat message handling and mock responses`

### Task 3: Backend - Database Schema (SQL)
- **Description:** Create the SQL schema for RAG (vector storage).
- **Steps:**
    1. Create `docs/db/chatbot-schema.sql`.
    2. Include `pgvector` setup, `documents` table, and `match_documents` RPC function.
- **Expected:** Documentation file created for the user to run in Supabase SQL Editor.
- **Commit:** `docs: add database schema for AI RAG`

### Task 4: Integration - Call Supabase Edge Function
- **Description:** Connect the UI to the actual AI backend.
- **Steps:**
    1. Update `js/api.js` to add `invokeChat(message, history)`.
    2. Update `js/chat.js` to use `invokeChat` instead of mock responses.
    3. Handle error states (e.g., Supabase not configured).
- **Expected:** The chat window communicates with the Supabase `ai-chat` function.
- **Commit:** `feat: connect chatbot to supabase edge function`
