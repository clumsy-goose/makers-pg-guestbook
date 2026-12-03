-- Database schema, table privileges, and Row-Level Security (RLS) policies.
-- Strictly idempotent and safe to re-run across CI deployments and scripts/provision.mjs.
--
-- Security model:
-- 1. With RLS enabled, tables deny all access to client roles (anon / authenticated) by default.
-- 2. The server secret key (sk_, service_role) bypasses RLS and is used only in server auth routes.
-- 3. The credentials table grants no privileges to client roles so password hashes are never exposed.

-- User profiles visible to authenticated users
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  display_name text,
  created_at timestamptz not null default now()
);

-- Password hashes accessible only via the server secret key (sk_)
create table if not exists public.credentials (
  user_id uuid primary key references public.users(id) on delete cascade,
  password_hash text not null
);

-- Guestbook messages linked to their author
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.users(id),
  body text not null,
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security on all tables
alter table public.users enable row level security;
alter table public.credentials enable row level security;
alter table public.messages enable row level security;

-- Grant table privileges to authenticated users for users and messages only
grant usage on schema public to "authenticated";
grant select, update on table public.users to "authenticated";
grant select, insert, update, delete on table public.messages to "authenticated";

-- users policies: readable by all authenticated users; only the owner can update their profile
drop policy if exists users_select on public.users;
create policy users_select on public.users
for select to "authenticated"
using (true);

drop policy if exists users_update on public.users;
create policy users_update on public.users
for update to "authenticated"
using (id = auth.uid()) with check (id = auth.uid());

-- messages policies: readable by all authenticated users; insert/update/delete restricted to author
drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages
for select to "authenticated"
using (true);

drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages
for insert to "authenticated"
with check (author_id = auth.uid());

drop policy if exists messages_update on public.messages;
create policy messages_update on public.messages
for update to "authenticated"
using (author_id = auth.uid())
with check (author_id = auth.uid());

drop policy if exists messages_delete on public.messages;
create policy messages_delete on public.messages
for delete to "authenticated"
using (author_id = auth.uid());
