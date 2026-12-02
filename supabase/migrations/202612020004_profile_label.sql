alter table public.profiles
  add column if not exists profile_label text;

alter table public.profiles
  alter column profile_label set default 'player';

update public.profiles
set profile_label = 'player'
where profile_label is null or char_length(btrim(profile_label)) = 0;

update public.profiles
set profile_label = lower(btrim(profile_label));

alter table public.profiles
  alter column profile_label set not null;

alter table public.profiles
  drop constraint if exists profiles_profile_label_check;

alter table public.profiles
  add constraint profiles_profile_label_check
  check (
    profile_label = lower(profile_label)
    and char_length(btrim(profile_label)) between 1 and 24
  );
