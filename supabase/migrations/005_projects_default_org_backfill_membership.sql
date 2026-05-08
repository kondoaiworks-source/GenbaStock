-- memberships が無いユーザーでは current_org_id() が null になり、
-- projects_insert の with check (org_id = current_org_id()) が満たされず案件登録が失敗する。
-- （サインアップがトリガー追加より前、手動で profiles のみ作成、など）
-- BEFORE INSERT で既定 org を確保し、欠けていれば membership を補う。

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
