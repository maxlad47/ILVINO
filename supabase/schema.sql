-- À coller une fois dans Supabase : SQL Editor > New query > Run.

create table public.records (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id         text        not null,
  kind       text        not null check (kind in ('cellar', 'wine', 'tasting', 'photo')),
  data       jsonb,
  updated_at bigint      not null,
  deleted    boolean     not null default false,
  synced_at  timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create index records_sync on public.records (user_id, synced_at);

-- Ignore un envoi plus ancien que la version en ligne et date chaque écriture.
create function public.records_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;
  end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;

create trigger records_guard before insert or update on public.records
for each row execute function public.records_guard();

-- Chacun ne voit et ne modifie que ses propres lignes.
alter table public.records enable row level security;

create policy "own records" on public.records for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

revoke all on public.records from anon;
grant select, insert, update, delete on public.records to authenticated;
