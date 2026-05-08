-- projects_insert の WITH CHECK は auth_has_primary_membership_for_org(org_id) を要求する。
-- 旧 projects_default_org は「current_org_id が取れた場合」に memberships を補完せず、
-- データ不整合（primary 無し・欠損）や on conflict do nothing だけの経路で INSERT が弾かれることがある。
-- クライアントが org_id を送らない通常経路では、確定した org に対して必ず membership を upsert する。

create or replace function public.projects_default_org()
returns trigger as $$
declare
  v_org uuid;
  v_client_set_org boolean;
begin
  v_client_set_org := (new.org_id is not null);

  v_org := new.org_id;
  if v_org is null then
    v_org := public.current_org_id();
  end if;
  if v_org is null then
    v_org := public.ensure_default_org();
  end if;

  -- クライアント指定 org の場合はメンバーシップを勝手に作らない（RLS で不正 org を弾く）
  if not v_client_set_org then
    insert into public.memberships (org_id, user_id, is_primary)
    values (v_org, auth.uid(), true)
    on conflict (org_id, user_id) do update set is_primary = true;
  end if;

  new.org_id := v_org;
  return new;
end;
$$ language plpgsql security definer set search_path = public;
