-- projects の WITH CHECK で memberships を invoker の EXISTS だけに頼ると偽になり INSERT が弾かれることがある。
-- auth_has_primary_membership_for_org は SECURITY DEFINER で memberships を読み RLS をバイパスする。

create or replace function public.auth_has_primary_membership_for_org(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.memberships m
    where m.user_id = auth.uid()
      and m.org_id = p_org_id
  );
$$;

drop policy if exists "projects_insert" on public.projects;
create policy "projects_insert"
  on public.projects for insert to authenticated
  with check (
    org_id is not null
    and public.auth_has_primary_membership_for_org(org_id)
  );

drop policy if exists "projects_update" on public.projects;
create policy "projects_update"
  on public.projects for update to authenticated
  using (public.can_access_project(id))
  with check (
    org_id is not null
    and public.auth_has_primary_membership_for_org(org_id)
  );

drop policy if exists "projects_delete_admin" on public.projects;
create policy "projects_delete_admin"
  on public.projects for delete to authenticated
  using (
    public.current_profile_role() = 'admin'
    and public.auth_has_primary_membership_for_org(org_id)
  );
