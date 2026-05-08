-- =============================================================================
-- 管理者コンソール用: ロール更新 / 組織メンバー一覧のRLS補強 + 新規ユーザー既定ロール
-- =============================================================================

-- 1) 新規ユーザーの profiles.role を既定で field_supervisor にする
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    'field_supervisor'
  );
  return new;
end;
$$ language plpgsql security definer set search_path = public;

-- 2) memberships: 事務/管理者は自組織のmembership一覧を参照できる（管理画面用）
-- （current_org_id は SECURITY DEFINER のため memberships ポリシーと再帰しない）
drop policy if exists "memberships_select_org_office_admin" on public.memberships;
create policy "memberships_select_org_office_admin"
  on public.memberships for select to authenticated
  using (
    public.is_office_or_admin()
    and org_id = public.current_org_id()
  );

-- 3) profiles: 管理者は同一orgのユーザーの role を更新できる
drop policy if exists "admin_update_profiles_in_org" on public.profiles;
create policy "admin_update_profiles_in_org"
  on public.profiles for update to authenticated
  using (
    public.current_profile_role() = 'admin'
    and exists (
      select 1
      from public.memberships m_self
      join public.memberships m_target on m_target.org_id = m_self.org_id
      where m_self.user_id = auth.uid()
        and m_self.is_primary = true
        and m_target.user_id = public.profiles.id
    )
  )
  with check (
    public.current_profile_role() = 'admin'
    and exists (
      select 1
      from public.memberships m_self
      join public.memberships m_target on m_target.org_id = m_self.org_id
      where m_self.user_id = auth.uid()
        and m_self.is_primary = true
        and m_target.user_id = public.profiles.id
    )
  );

