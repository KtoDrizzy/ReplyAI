-- ReplyAI history table
create extension if not exists pgcrypto;

create table if not exists public.reply_history (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  tone text not null,
  context text,
  replies jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.reply_history enable row level security;

-- Current ReplyAI client uses the anon key without user accounts.
-- These policies preserve the existing shared-history behavior until
-- per-user authentication and ownership policies are implemented.
drop policy if exists "Allow public read access" on public.reply_history;
drop policy if exists "Allow public insert access" on public.reply_history;
drop policy if exists "Allow public delete access" on public.reply_history;
drop policy if exists "Enable read access for all users" on public.reply_history;
drop policy if exists "Enable insert access for all users" on public.reply_history;
drop policy if exists "Enable delete access for all users" on public.reply_history;

create policy "Allow public read access"
  on public.reply_history for select
  to anon, authenticated
  using (true);

create policy "Allow public insert access"
  on public.reply_history for insert
  to anon, authenticated
  with check (true);

create policy "Allow public delete access"
  on public.reply_history for delete
  to anon, authenticated
  using (true);

grant select, insert, delete on public.reply_history to anon, authenticated;
