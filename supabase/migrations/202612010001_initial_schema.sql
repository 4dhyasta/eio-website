create extension if not exists pgcrypto;

create type public.member_role as enum ('member', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  roblox_username text not null,
  bio text not null default '',
  avatar_url text,
  banner_url text,
  roblox_profile_url text,
  role public.member_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_length check (char_length(username) between 3 and 20),
  constraint profiles_roblox_username_length check (char_length(roblox_username) between 3 and 32),
  constraint profiles_bio_length check (char_length(bio) <= 240)
);

create unique index profiles_username_lower_unique on public.profiles (lower(username));

create table public.towers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  game text not null,
  difficulty text not null default 'Belum diverifikasi',
  difficulty_rank integer,
  difficulty_verified boolean not null default false,
  place_id bigint,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint towers_difficulty_rank_nonnegative check (difficulty_rank is null or difficulty_rank >= 0),
  constraint towers_verified_has_rank check (not difficulty_verified or difficulty_rank is not null),
  constraint towers_place_id_positive check (place_id is null or place_id > 0)
);

create table public.completions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles (id) on delete cascade,
  tower_id uuid not null references public.towers (id) on delete cascade,
  completed_at timestamptz not null default now(),
  proof_url text,
  verified boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (player_id, tower_id)
);

create index completions_tower_verified_idx on public.completions (tower_id) where verified = true;
create index completions_player_verified_idx on public.completions (player_id) where verified = true;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_username text;
  requested_roblox_username text;
begin
  requested_username := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  requested_roblox_username := trim(coalesce(new.raw_user_meta_data ->> 'roblox_username', ''));

  if requested_username !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'Invalid username';
  end if;
  if char_length(requested_roblox_username) < 3 or char_length(requested_roblox_username) > 32 then
    raise exception 'Invalid Roblox username';
  end if;

  insert into public.profiles (id, username, roblox_username)
  values (new.id, requested_username, requested_roblox_username);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only an admin can change account roles';
  end if;
  return new;
end;
$$;

create trigger profile_role_guard
  before update on public.profiles
  for each row execute procedure public.protect_profile_role();

create or replace function public.prevent_unverifying_tower()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.difficulty_verified = false
    and exists (
      select 1 from public.completions
      where tower_id = new.id and verified = true
    ) then
    raise exception 'A tower with verified completions must keep its difficulty verified';
  end if;
  return new;
end;
$$;

create trigger tower_difficulty_guard
  before update on public.towers
  for each row execute procedure public.prevent_unverifying_tower();

create or replace function public.lock_completion_verification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if tg_op = 'INSERT' then
      new.verified := false;
      new.created_by := auth.uid();
    elsif new.verified is distinct from old.verified then
      raise exception 'Only an admin can change verification status';
    end if;
  elsif new.verified and not exists (
    select 1 from public.towers
    where id = new.tower_id and difficulty_verified = true and difficulty_rank is not null
  ) then
    raise exception 'Verify the tower difficulty before verifying its completions';
  end if;
  return new;
end;
$$;

create trigger completion_verification_guard
  before insert or update on public.completions
  for each row execute procedure public.lock_completion_verification();

alter table public.profiles enable row level security;
alter table public.towers enable row level security;
alter table public.completions enable row level security;

create policy "Profiles are publicly readable"
  on public.profiles for select
  using (true);

create policy "Members update their own profile and admins manage profiles"
  on public.profiles for update
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

create policy "Towers are publicly readable"
  on public.towers for select
  using (true);

create policy "Admins insert towers"
  on public.towers for insert
  with check (public.is_admin());

create policy "Admins update towers"
  on public.towers for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins delete towers"
  on public.towers for delete
  using (public.is_admin());

create policy "Verified completions and own submissions are readable"
  on public.completions for select
  using (verified = true or player_id = (select auth.uid()) or public.is_admin());

create policy "Members can submit their own completion for review"
  on public.completions for insert
  with check (player_id = (select auth.uid()) or public.is_admin());

create policy "Admins manage completion records"
  on public.completions for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins delete completion records"
  on public.completions for delete
  using (public.is_admin());

grant select on public.profiles, public.towers, public.completions to anon, authenticated;
grant update on public.profiles to authenticated;
grant insert, update, delete on public.towers to authenticated;
grant insert, update, delete on public.completions to authenticated;

insert into public.towers (slug, name, game, difficulty, difficulty_verified, description)
values
  ('eternal-tower-of-hell', 'Eternal Tower of Hell', 'Eternal Tower of Hell', 'Belum diverifikasi', false, 'Kesulitan dan link game perlu diverifikasi langsung di Roblox oleh admin.'),
  ('the-eternal-abyss', 'The Eternal Abyss', 'The Eternal Abyss', 'Belum diverifikasi', false, 'Kesulitan dan link game perlu diverifikasi langsung di Roblox oleh admin.'),
  ('caleb-soul-crushing-domain', 'Caleb Soul Crushing Domain', 'Caleb Soul Crushing Domain', 'Belum diverifikasi', false, 'Kesulitan dan link game perlu diverifikasi langsung di Roblox oleh admin.')
on conflict (slug) do nothing;
