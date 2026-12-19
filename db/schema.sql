-- Run once in Supabase SQL editor before deployment.
create table if not exists public.cards (
 id uuid primary key,
 name text not null check (char_length(name) <= 32),
 message text not null check (char_length(message) between 3 and 180),
 style text not null check (style in ('classic','snow','berry','gold')),
 created_at bigint not null,
 client_hash text not null
);
create index if not exists cards_created_idx on public.cards (created_at desc);
create index if not exists cards_rate_idx on public.cards (client_hash, created_at);
alter table public.cards enable row level security;
revoke all on public.cards from anon, authenticated;
grant select, insert on public.cards to service_role;
