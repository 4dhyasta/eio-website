drop policy if exists "Verified completions and own submissions are readable" on public.completions;
drop policy if exists "Completions are publicly readable" on public.completions;
create policy "Completions are publicly readable"
  on public.completions for select
  using (true);
