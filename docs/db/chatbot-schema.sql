-- Enable the pgvector extension to work with embedding vectors
create extension if not exists vector;

-- Create a table to store your documents / knowledge base
create table if not exists documents (
  id bigint primary key generated always as identity,
  content text, -- Correspond to the text content (e.g. flower meaning, product desc)
  metadata jsonb, -- Additional data like product_id, category, etc.
  embedding vector(1536) -- 1536 is the default for OpenAI text-embedding-3-small
);

-- Create a function to search for documents
create or replace function match_documents (
  query_embedding vector(1536),
  match_threshold float,
  match_count int
)
returns table (
  id bigint,
  content text,
  metadata jsonb,
  similarity float
)
language sql stable
as $$
  select
    documents.id,
    documents.content,
    documents.metadata,
    1 - (documents.embedding <=> query_embedding) as similarity
  from documents
  where 1 - (documents.embedding <=> query_embedding) > match_threshold
  order by similarity desc
  limit match_count;
$$;

-- RLS Policies (Optional but recommended)
alter table documents enable row level security;

create policy "Allow public read access"
  on documents
  for select
  to public
  using (true);
