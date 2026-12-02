drop policy if exists "Members delete their own pending completions" on public.completions;
create policy "Members delete their own pending completions"
  on public.completions for delete to authenticated
  using (
    player_id = (select auth.uid())
    and verified = false
  );
