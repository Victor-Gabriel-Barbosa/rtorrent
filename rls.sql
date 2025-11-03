create table public.files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  path text not null unique,
  size_bytes bigint not null,
  mime text not null,
  created_at timestamptz not null default now()
);

alter table public.files enable row level security;

create policy "select own files" on public.files
for select using ( auth.uid() = user_id );

create policy "insert own files" on public.files
for insert with check ( auth.uid() = user_id );

create policy "delete own files" on public.files
for delete using ( auth.uid() = user_id );