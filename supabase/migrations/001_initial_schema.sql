-- =============================================================================
-- フェンス施工 写真台帳アプリ — 初期スキーマ（Supabase / PostgreSQL）
-- 実行: Supabase SQL エディタ、または `supabase db push` 等
-- =============================================================================

-- 拡張（UUID 生成）
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 列挙型（SQL Editor で途中まで流したあと再実行する場合があるため冪等）
-- -----------------------------------------------------------------------------

do $$ begin
  create type public.project_status as enum (
    'draft',
    'in_progress',
    'completed',
    'archived'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.photo_category as enum (
    'pre_construction', -- 施工前
    'excavation',       -- 掘削
    'foundation',       -- 基礎
    'column_install',   -- 柱建込
    'completion'        -- 完成
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.generated_document_type as enum (
    'photo_ledger',        -- 写真台帳
    'completion_report'     -- 完成報告書
  );
exception
  when duplicate_object then null;
end $$;

-- -----------------------------------------------------------------------------
-- profiles（Auth と 1:1。表示名・ロール）
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text check (role in ('field_supervisor', 'office', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- projects（案件）
-- -----------------------------------------------------------------------------

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  site_address text,
  status public.project_status not null default 'draft',
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_status_idx on public.projects (status);
create index if not exists projects_created_at_idx on public.projects (created_at desc);

-- -----------------------------------------------------------------------------
-- project_requirements（案件ごと必須カテゴリ・最小枚数）
-- -----------------------------------------------------------------------------

create table if not exists public.project_requirements (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  category public.photo_category not null,
  min_count int not null default 1 check (min_count >= 0),
  created_at timestamptz not null default now(),
  unique (project_id, category)
);

create index if not exists project_requirements_project_idx on public.project_requirements (project_id);

-- -----------------------------------------------------------------------------
-- drawings（図面ファイル Storage パス）
-- -----------------------------------------------------------------------------

create table if not exists public.drawings (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  storage_bucket text not null default 'drawings',
  storage_path text not null,
  file_name text,
  content_type text,
  file_size bigint,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists drawings_project_idx on public.drawings (project_id);

-- -----------------------------------------------------------------------------
-- photos（現場写真メタデータ + AI 分類・OCR）
-- -----------------------------------------------------------------------------

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  storage_bucket text not null default 'photos',
  storage_path text not null,
  thumbnail_path text,

  category public.photo_category,
  category_confidence numeric(5, 4), -- 0〜1
  category_overridden boolean not null default false,

  ocr_date text,
  ocr_project_name text,
  ocr_work_type text,
  raw_vision_response jsonb,

  taken_at timestamptz,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists photos_project_idx on public.photos (project_id);
create index if not exists photos_category_idx on public.photos (category);

-- -----------------------------------------------------------------------------
-- generated_documents（生成済み PDF 等）
-- -----------------------------------------------------------------------------

create table if not exists public.generated_documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  doc_type public.generated_document_type not null,
  storage_bucket text not null default 'documents',
  storage_path text not null,
  file_name text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists generated_documents_project_idx on public.generated_documents (project_id);

-- -----------------------------------------------------------------------------
-- updated_at トリガ
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists photos_set_updated_at on public.photos;
create trigger photos_set_updated_at
  before update on public.photos
  for each row execute function public.set_updated_at();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Row Level Security（方針のみ: 認証ユーザーが自組織／自案件のみ — 本番で organization_id 等と合わせて強化）
-- ここでは authenticated のみアクセス可とする雛形。ポリシーは要件に合わせて調整。
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_requirements enable row level security;
alter table public.drawings enable row level security;
alter table public.photos enable row level security;
alter table public.generated_documents enable row level security;

-- 例: ログインユーザーは全テーブル select/insert を許可（開発用。本番では絞る）
drop policy if exists "authenticated_select_profiles" on public.profiles;
create policy "authenticated_select_profiles"
  on public.profiles for select to authenticated using (true);

drop policy if exists "authenticated_update_own_profile" on public.profiles;
create policy "authenticated_update_own_profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "authenticated_all_projects" on public.projects;
create policy "authenticated_all_projects"
  on public.projects for all to authenticated using (true) with check (true);

drop policy if exists "authenticated_all_project_requirements" on public.project_requirements;
create policy "authenticated_all_project_requirements"
  on public.project_requirements for all to authenticated using (true) with check (true);

drop policy if exists "authenticated_all_drawings" on public.drawings;
create policy "authenticated_all_drawings"
  on public.drawings for all to authenticated using (true) with check (true);

drop policy if exists "authenticated_all_photos" on public.photos;
create policy "authenticated_all_photos"
  on public.photos for all to authenticated using (true) with check (true);

drop policy if exists "authenticated_all_generated_documents" on public.generated_documents;
create policy "authenticated_all_generated_documents"
  on public.generated_documents for all to authenticated using (true) with check (true);

-- -----------------------------------------------------------------------------
-- 新規ユーザー登録時に profiles を自動作成
-- -----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
