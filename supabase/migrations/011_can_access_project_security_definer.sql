-- projects_select が can_access_project(id) を使い、その中で再度 projects を読むと、
-- 評価が projects の RLS に入り直し「stack depth limit exceeded」になる（無限再帰）。
-- can_access_project を SECURITY DEFINER にし、内部の projects / project_members 参照では
-- 定義者権限で RLS を再帰させない。

create or replace function public.can_access_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    (
      public.is_office_or_admin()
      and exists (
        select 1 from public.projects p
        where p.id = p_project_id and p.org_id = public.current_org_id()
      )
    )
    or exists (
      select 1
      from public.project_members pm
      join public.projects p on p.id = pm.project_id
      where pm.project_id = p_project_id
        and pm.user_id = auth.uid()
        and p.org_id = public.current_org_id()
    );
$$;

grant execute on function public.can_access_project(uuid) to authenticated;
