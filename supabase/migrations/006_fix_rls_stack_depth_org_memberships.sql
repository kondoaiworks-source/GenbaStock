-- memberships ポリシー内で memberships を再度評価すると「infinite recursion」になる。
-- current_org_id() を SECURITY DEFINER にし、memberships 参照時は RLS をバイパスする。

create or replace function public.current_org_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select org_id
  from public.memberships
  where user_id = auth.uid() and is_primary = true
  order by created_at asc
  limit 1;
$$;

drop policy if exists "org_select_own" on public.organizations;
create policy "org_select_own"
  on public.organizations for select to authenticated
  using (id = public.current_org_id());

drop policy if exists "memberships_select_org_office_admin" on public.memberships;
create policy "memberships_select_org_office_admin"
  on public.memberships for select to authenticated
  using (
    public.is_office_or_admin()
    and org_id = public.current_org_id()
  );
