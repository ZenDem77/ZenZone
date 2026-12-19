create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  version integer not null default 1,
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists saves_touch_updated_at on public.saves;
create trigger saves_touch_updated_at
  before insert or update on public.saves
  for each row execute function public.touch_updated_at();

alter table public.saves enable row level security;

drop policy if exists "saves_select_own" on public.saves;
create policy "saves_select_own" on public.saves
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "saves_insert_own" on public.saves;
create policy "saves_insert_own" on public.saves
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "saves_update_own" on public.saves;
create policy "saves_update_own" on public.saves
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text not null constraint profiles_username_format check (username ~ '^[A-Za-z0-9_]{3,16}$'),
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_username_lower_key on public.profiles (lower(username));

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table if not exists public.match_results (
  id uuid primary key default gen_random_uuid(),
  mode text not null check (mode in ('pvp', 'coop')),
  created_at timestamptz not null default now()
);

create table if not exists public.match_participants (
  match_id uuid not null references public.match_results (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  outcome text,
  stats jsonb,
  primary key (match_id, user_id)
);

create index if not exists match_participants_user_id_idx on public.match_participants (user_id);

alter table public.match_results enable row level security;
alter table public.match_participants enable row level security;

drop policy if exists "match_participants_select_own" on public.match_participants;
create policy "match_participants_select_own" on public.match_participants
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "match_results_select_participant" on public.match_results;
create policy "match_results_select_participant" on public.match_results
  for select to authenticated
  using (exists (
    select 1 from public.match_participants participant
    where participant.match_id = match_results.id
      and participant.user_id = (select auth.uid())
  ));

revoke all on public.saves, public.profiles, public.match_results, public.match_participants from anon;
revoke all on public.saves, public.profiles, public.match_results, public.match_participants from authenticated;
grant select, insert, update on public.saves to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.match_results, public.match_participants to authenticated;

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
