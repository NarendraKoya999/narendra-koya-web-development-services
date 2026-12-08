-- Provision the owner's auth account and register its UUID separately.
create table public.tracker_owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid unique not null references auth.users(id)
);
create table public.tracker_clients (
  id text primary key,
  revision uuid not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'
    and payload ? 'id' and payload->>'id' = id)
);
alter table public.tracker_owner enable row level security;
alter table public.tracker_clients enable row level security;
revoke all on public.tracker_owner, public.tracker_clients from public, anon, authenticated;
grant select on public.tracker_owner to authenticated;
grant select, insert, update, delete on public.tracker_clients to authenticated;
create policy read_own_membership on public.tracker_owner for select to authenticated
  using (user_id = (select auth.uid()));
create policy tracker_owner_only on public.tracker_clients to authenticated
  using (exists (select 1 from public.tracker_owner where user_id = (select auth.uid())))
  with check (exists (select 1 from public.tracker_owner where user_id = (select auth.uid())));
