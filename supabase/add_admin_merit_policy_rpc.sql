-- =====================================================================
-- 🔐 관리자 전용 사찰 공덕 정책 저장 & 예약 삭제 RPC SQL
-- Supabase 대시보드 > SQL Editor 에 붙여넣고 [Run] 한 번만 실행하세요.
-- (사전에 create_temple_merit_policies.sql 이 실행되어 있어야 합니다.)
-- =====================================================================

-- 1) 관리자 권한 검증 후 정책 추가/수정 (즉시 적용 또는 예약 적용)
create or replace function public.upsert_temple_merit_policy(
  p_admin_code             text,
  p_temple_id              text        default 'sowonsa',
  p_lantern_points         integer     default 300,
  p_sanctuary_points       integer     default 300,
  p_sutra_points           integer     default 300,
  p_inyeon_giver_points    integer     default 1000,
  p_inyeon_receiver_points integer     default 1000,
  p_inyeon_daily_max_count integer     default 10,
  p_usage_notice           text        default '',
  p_effective_from         timestamptz default now(),
  p_note                   text        default ''
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_temple    text := coalesce(nullif(p_temple_id, ''), 'sowonsa');
  v_effective timestamptz := coalesce(p_effective_from, now());
  v_id        bigint;
begin
  -- 최고관리자(master) 또는 사찰관리자(temple_admin) 권한 확인
  if not exists (
    select 1 from public.members
     where code = p_admin_code
       and (temple_id = v_temple or temple_id is null)
       and (role in ('master', 'temple_admin') or code = '33065540')
  ) then
    return jsonb_build_object('ok', false, 'reason', 'unauthorized');
  end if;

  insert into public.temple_merit_policies (
    temple_id,
    lantern_points,
    sanctuary_points,
    sutra_points,
    inyeon_giver_points,
    inyeon_receiver_points,
    inyeon_daily_max_count,
    usage_notice,
    effective_from,
    updated_at,
    note
  )
  values (
    v_temple,
    greatest(0, coalesce(p_lantern_points, 300)),
    greatest(0, coalesce(p_sanctuary_points, 300)),
    greatest(0, coalesce(p_sutra_points, 300)),
    greatest(0, coalesce(p_inyeon_giver_points, 1000)),
    greatest(0, coalesce(p_inyeon_receiver_points, 1000)),
    greatest(1, coalesce(p_inyeon_daily_max_count, 10)),
    coalesce(p_usage_notice, ''),
    v_effective,
    now(),
    coalesce(p_note, '')
  )
  on conflict (temple_id, effective_from)
  do update set
    lantern_points         = excluded.lantern_points,
    sanctuary_points       = excluded.sanctuary_points,
    sutra_points           = excluded.sutra_points,
    inyeon_giver_points    = excluded.inyeon_giver_points,
    inyeon_receiver_points = excluded.inyeon_receiver_points,
    inyeon_daily_max_count = excluded.inyeon_daily_max_count,
    usage_notice           = excluded.usage_notice,
    updated_at             = now(),
    note                   = excluded.note
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id, 'effective_from', v_effective);
end;
$$;

-- 2) 아직 시작되지 않은 미래 예약 정책만 취소(삭제) 허용 (과거/현재 이력 보호)
create or replace function public.delete_scheduled_merit_policy(
  p_id         bigint,
  p_admin_code text,
  p_temple_id  text default 'sowonsa'
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_temple text := coalesce(nullif(p_temple_id, ''), 'sowonsa');
  v_deleted integer := 0;
begin
  if not exists (
    select 1 from public.members
     where code = p_admin_code
       and (temple_id = v_temple or temple_id is null)
       and (role in ('master', 'temple_admin') or code = '33065540')
  ) then
    return jsonb_build_object('ok', false, 'reason', 'unauthorized');
  end if;

  delete from public.temple_merit_policies
   where id = p_id
     and temple_id = v_temple
     and effective_from > now();

  get diagnostics v_deleted = row_count;
  if v_deleted = 0 then
    return jsonb_build_object('ok', false, 'reason', 'cannot_delete_active_or_missing');
  end if;

  return jsonb_build_object('ok', true);
end;
$$;
