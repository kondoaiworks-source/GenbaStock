-- 現場ユーザーが自分で作成した案件に、最初の project_members として自分を追加できる。
-- 002 の project_members_insert_office_admin では事務/管理者のみだったため、
-- 案件作成 → project_requirements 投入の流れで can_access_project が常に false になり失敗していた。

drop policy if exists "project_members_insert_self_created_project" on public.project_members;
create policy "project_members_insert_self_created_project"
  on public.project_members for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.projects p
      where p.id = project_id
        and p.created_by = auth.uid()
        and p.org_id = public.current_org_id()
    )
  );
