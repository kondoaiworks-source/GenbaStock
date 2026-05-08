-- =============================================================================
-- マルチテナント準備 + 本番向けRLS（単一→複数社へ拡張可能）
--
-- 要件:
-- - 現場ユーザー: 自分がメンバーの案件のみ閲覧/編集
-- - 事務ユーザー: 自組織の案件は全件閲覧/編集
-- - 管理者: 自組織の全件閲覧/編集（必要なら全組織も可へ拡張）
-- - Storage: photos/drawings/documents は private 前提で RLS 制御
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- organizations / memberships / project_members
-- -----------------------------------------------------------------------------

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  is_primary boolean not null default true,
  created_at timestamptz not null default now(),
  unique (org_id, user_id)
);

create index if not exists memberships_user_idx on public.memberships (user_id);
create index if not exists memberships_org_idx on public.memberships (org_id);

alter table public.projects
  add column if not exists org_id uuid references public.organizations(id) on delete restrict;

create index if not exists projects_org_idx on public.projects (org_id);

create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (project_id, user_id)
);

create index if not exists project_members_project_idx on public.project_members (project_id);
create index if not exists project_members_user_idx on public.project_members (user_id);

-- -----------------------------------------------------------------------------
-- helper functions
-- -----------------------------------------------------------------------------

create or replace function public.current_profile_role()
returns text as $$
  select role from public.profiles where id = auth.uid();
$$ language sql stable;

-- SECURITY DEFINER: ポリシー内で memberships を読むと RLS が再帰するため、参照は定義者権限で行う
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

-- projects の WITH CHECK 内で memberships を invoker で読むと偽になりうるため definer で照会。
-- is_primary はデータ不整合で false の行があり得るため、同一 user の org 一致のみで判定する。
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

create or replace function public.is_office_or_admin()
returns boolean as $$
  select public.current_profile_role() in ('office','admin');
$$ language sql stable;

create or replace function public.can_access_project(p_project_id uuid)
returns boolean as $$
  select
    -- 事務/管理者は自組織の案件は全件
    (
      public.is_office_or_admin()
      and exists (
        select 1 from public.projects p
        where p.id = p_project_id and p.org_id = public.current_org_id()
      )
    )
    -- 現場は project_members にいる案件のみ
    or exists (
      select 1
      from public.project_members pm
      join public.projects p on p.id = pm.project_id
      where pm.project_id = p_project_id
        and pm.user_id = auth.uid()
        and p.org_id = public.current_org_id()
    );
$$ language sql stable;

-- -----------------------------------------------------------------------------
-- default org + auto membership on signup
-- -----------------------------------------------------------------------------

create or replace function public.ensure_default_org()
returns uuid as $$
declare
  v_id uuid;
begin
  select id into v_id
  from public.organizations
  order by created_at asc
  limit 1;

  if v_id is null then
    insert into public.organizations (name)
    values ('Default Organization')
    returning id into v_id;
  end if;

  return v_id;
end;
$$ language plpgsql security definer set search_path = public;

create or replace function public.handle_new_user_membership()
returns trigger as $$
declare
  v_org uuid;
begin
  v_org := public.ensure_default_org();

  insert into public.memberships (org_id, user_id, is_primary)
  values (v_org, new.id, true)
  on conflict (org_id, user_id) do nothing;

  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists on_profiles_created_add_membership on public.profiles;
create trigger on_profiles_created_add_membership
  after insert on public.profiles
  for each row execute function public.handle_new_user_membership();

-- projects insert時に org_id を自動設定（指定が無ければ primary org）。
-- memberships 欠損時は ensure_default_org + membership 挿入（005 と同一ロジックを維持）
create or replace function public.projects_default_org()
returns trigger as $$
declare
  v_org uuid;
begin
  v_org := new.org_id;
  if v_org is null then
    v_org := public.current_org_id();
  end if;
  if v_org is null then
    v_org := public.ensure_default_org();
    insert into public.memberships (org_id, user_id, is_primary)
    values (v_org, auth.uid(), true)
    on conflict (org_id, user_id) do nothing;
  end if;
  new.org_id := v_org;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists projects_default_org_trg on public.projects;
create trigger projects_default_org_trg
  before insert on public.projects
  for each row execute function public.projects_default_org();

-- -----------------------------------------------------------------------------
-- RLS: enable
-- -----------------------------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.project_members enable row level security;
alter table public.projects enable row level security;
alter table public.project_requirements enable row level security;
alter table public.drawings enable row level security;
alter table public.photos enable row level security;
alter table public.generated_documents enable row level security;

-- 既存の「authenticated_all_*」ポリシーは開発用なので削除/置換
drop policy if exists "authenticated_all_projects" on public.projects;
drop policy if exists "authenticated_all_project_requirements" on public.project_requirements;
drop policy if exists "authenticated_all_drawings" on public.drawings;
drop policy if exists "authenticated_all_photos" on public.photos;
drop policy if exists "authenticated_all_generated_documents" on public.generated_documents;

-- profiles
-- 既存の select/update policy は残してよいが、membershipsを導入するため org をまたがない前提で ok

-- organizations: 自分の primary org のみ参照（current_org_id は definer で RLS 再帰なし）
drop policy if exists "org_select_own" on public.organizations;
create policy "org_select_own"
  on public.organizations for select to authenticated
  using (id = public.current_org_id());

-- memberships: 自分の membership のみ参照
drop policy if exists "memberships_select_own" on public.memberships;
create policy "memberships_select_own"
  on public.memberships for select to authenticated
  using (user_id = auth.uid());

-- project_members: 現場は自分の分のみ、事務/管理者は自組織の案件について参照可
drop policy if exists "project_members_select" on public.project_members;
create policy "project_members_select"
  on public.project_members for select to authenticated
  using (
    user_id = auth.uid()
    or (
      public.is_office_or_admin()
      and exists (
        select 1 from public.projects p
        where p.id = project_id and p.org_id = public.current_org_id()
      )
    )
  );

drop policy if exists "project_members_insert_office_admin" on public.project_members;
create policy "project_members_insert_office_admin"
  on public.project_members for insert to authenticated
  with check (
    public.is_office_or_admin()
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.org_id = public.current_org_id()
    )
  );

-- projects
drop policy if exists "projects_select" on public.projects;
create policy "projects_select"
  on public.projects for select to authenticated
  using (public.can_access_project(id));

-- INSERT/UPDATE: org_id は非 null かつ自 primary membership の org と一致（definer で memberships を参照）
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

-- project_requirements / drawings / photos / generated_documents
drop policy if exists "project_requirements_all" on public.project_requirements;
create policy "project_requirements_all"
  on public.project_requirements for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

drop policy if exists "drawings_all" on public.drawings;
create policy "drawings_all"
  on public.drawings for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

drop policy if exists "photos_all" on public.photos;
create policy "photos_all"
  on public.photos for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

drop policy if exists "generated_documents_all" on public.generated_documents;
create policy "generated_documents_all"
  on public.generated_documents for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

-- -----------------------------------------------------------------------------
-- Storage RLS (private bucket想定)
-- 方針: DBの参照を根拠に storage.objects を許可
-- - photos: public.photos に (bucket,path) が登録され、かつ can_access_project(project_id)
-- - drawings: public.drawings に (bucket,path) が登録され、かつ can_access_project(project_id)
-- - documents: public.generated_documents に (bucket,path) が登録され、かつ can_access_project(project_id)
-- -----------------------------------------------------------------------------
-- 注意: ホスト済み Supabase では storage.objects の所有者が postgres ではなく、
-- 「ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY」が 42501 になる。
-- RLS は storage.objects で既定有効のためこの ALTER は不要。
-- https://github.com/orgs/supabase/discussions/36611

drop policy if exists "storage_photos_select" on storage.objects;
drop policy if exists "storage_photos_insert" on storage.objects;
drop policy if exists "storage_photos_delete" on storage.objects;
drop policy if exists "storage_drawings_select" on storage.objects;
drop policy if exists "storage_drawings_insert" on storage.objects;
drop policy if exists "storage_documents_select" on storage.objects;
drop policy if exists "storage_documents_insert" on storage.objects;

create policy "storage_photos_select"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'photos'
    and exists (
      select 1 from public.photos ph
      where ph.storage_bucket = bucket_id
        and ph.storage_path = name
        and public.can_access_project(ph.project_id)
    )
  );

create policy "storage_photos_insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'photos');

create policy "storage_photos_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'photos'
    and public.current_profile_role() in ('office','admin')
  );

create policy "storage_drawings_select"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'drawings'
    and exists (
      select 1 from public.drawings d
      where d.storage_bucket = bucket_id
        and d.storage_path = name
        and public.can_access_project(d.project_id)
    )
  );

create policy "storage_drawings_insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'drawings');

create policy "storage_documents_select"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'documents'
    and exists (
      select 1 from public.generated_documents gd
      where gd.storage_bucket = bucket_id
        and gd.storage_path = name
        and public.can_access_project(gd.project_id)
    )
  );

create policy "storage_documents_insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'documents');

