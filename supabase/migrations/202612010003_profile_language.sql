alter table public.profiles
  add column preferred_language text not null default 'id'
  constraint profiles_preferred_language_check check (preferred_language in ('id', 'en'));
