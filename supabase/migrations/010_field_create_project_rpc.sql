-- 現場ユーザーの「新規案件」が RLS で失敗する対策:
-- 1) authenticated からの直接 INSERT は環境によって WITH CHECK / memberships 周りで弾かれることがあるため、
--    SECURITY DEFINER の RPC で org 解決・memberships 確保・projects 挿入を一括で行う。
-- 2) project_members の自己追加ポリシーは projects を EXISTS で読むが、
--    projects_select が can_access_project のみのため、メンバー追加前は現場が自分の案件を読めず常に偽になる。
--    definer 関数で created_by / org メンバーシップを検証する。

create or replace function public.field_user_own_created_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.projects p
    where p.id = p_project_id
      and p.created_by = auth.uid()
      and public.auth_has_primary_membership_for_org(p.org_id)
  );
$$;

drop policy if exists "project_members_insert_self_created_project" on public.project_members;
create policy "project_members_insert_self_created_project"
  on public.project_members for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.field_user_own_created_project(project_id)
  );

-- 現場アプリからの新規案件作成（name / site_address のみ渡す。org・created_by はサーバ側）
create or replace function public.create_field_project(
  p_name text,
  p_site_address text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_org uuid;
  v_id uuid;
  v_site text;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  if not exists (select 1 from public.profiles where id = v_uid) then
    raise exception 'profile missing for user';
  end if;

  v_org := public.current_org_id();
  if v_org is null then
    v_org := public.ensure_default_org();
  end if;

  insert into public.memberships (org_id, user_id, is_primary)
  values (v_org, v_uid, true)
  on conflict (org_id, user_id) do update set is_primary = true;

  v_site := nullif(trim(coalesce(p_site_address, '')), '');

  insert into public.projects (name, site_address, created_by, org_id)
  values (trim(p_name), v_site, v_uid, v_org)
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.create_field_project(text, text) to authenticated;
grant execute on function public.field_user_own_created_project(uuid) to authenticated;
