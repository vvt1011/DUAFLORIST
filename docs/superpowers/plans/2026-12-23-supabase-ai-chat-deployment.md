# Supabase AI Chatbot Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Triển khai cơ sở dữ liệu RAG vector (pgvector, bảng documents, RPC match_documents) và Supabase Edge Function (`ai-chat`) để kết nối chatbot frontend với AI thực tế.

**Architecture:** 
- Sử dụng Supabase Edge Function (`ai-chat`) để nhận tin nhắn, gọi OpenAI/Anthropic/Gemini API (hoặc Supabase AI) kết hợp với RAG (Retrieval-Augmented Generation) dựa trên bảng `products` và `meanings`.
- Cấu hình database với `pgvector` và hàm RPC `match_documents` để tìm kiếm thông tin sản phẩm và ý nghĩa hoa phù hợp với câu hỏi của khách hàng.

**Tech Stack:** Supabase (PostgreSQL, pgvector, Edge Functions, Deno), JavaScript.

**Spec:** `docs/superpowers/plans/2026-12-23-ai-chatbot-integration.md`

## Global Constraints
- Supabase project must have `pgvector` extension enabled.
- Edge Function requires proper environment secrets (e.g., `OPENAI_API_KEY` or similar LLM provider key).

## Review Focus
- Đảm bảo câu lệnh SQL trong `docs/db/chatbot-schema.sql` có thể chạy thành công trên Supabase SQL Editor.
- Edge Function `ai-chat` xử lý trường hợp lỗi kết nối API hoặc thiếu cấu hình khóa API một cách mượt mà.

---

### Task 1: Database Setup and Vector Search RPC

**Files:**
- Reference: `docs/db/chatbot-schema.sql`

- [ ] **Step 1: Review and execute `docs/db/chatbot-schema.sql` on Supabase SQL Editor**
- [ ] **Step 2: Verify `pgvector` extension and `match_documents` function exist**

### Task 2: Supabase Edge Function `ai-chat`

**Files:**
- Create: `supabase/functions/ai-chat/index.ts`

- [ ] **Step 1: Create Edge Function template using Deno and Supabase client**
- [ ] **Step 2: Implement embedding generation and RAG context retrieval using `match_documents`**
- [ ] **Step 3: Call LLM API with context and user message, return JSON reply**
- [ ] **Step 4: Deploy Edge Function via Supabase CLI (`supabase functions deploy ai-chat`)**

### Task 3: Frontend Validation & Testing

**Files:**
- Modify/Verify: `js/api.js`, `js/chat.js`

- [ ] **Step 1: Test connection by sending a message in the chat widget**
- [ ] **Step 2: Verify AI responds with accurate store and flower information**
