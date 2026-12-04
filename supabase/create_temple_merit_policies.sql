-- =====================================================================
-- 🏛️ SaaS 멀티테넌트 사찰별 공덕 단가·한도 정책 테이블 & grant_merit 연동 SQL
-- Supabase 대시보드 > SQL Editor 에 전체를 붙여넣고 [Run] 한 번만 실행하세요.
-- 여러 번 실행해도 안전합니다 (idempotent).
--
-- 기능:
-- 1. 사찰별(temple_id) 5대 신행 공덕 단가 및 1일 한도 관리
-- 2. effective_from(적용 시작시점) 기반 즉시 적용 / 예약 적용 / 변경 이력 보존
-- 3. updated_at(최종 수정시점), note(변경 사유), usage_notice(사찰별 사용처 안내) 지원
-- 4. grant_merit() RPC가 정책 테이블을 실시간 조회하여 적립 (향후 SQL 함수 수정 불필요)
-- =====================================================================

-- 1) 사찰별 공덕 정책 테이블 생성
create table if not exists public.temple_merit_policies (
  id                     bigserial primary key,
  temple_id              text        not null default 'sowonsa',
  lantern_points         integer     not null default 300,
  sanctuary_points       integer     not null default 300,
  sutra_points           integer     not null default 300,
  inyeon_giver_points    integer     not null default 1000,
  inyeon_receiver_points integer     not null default 1000,
  inyeon_daily_max_count integer     not null default 10,
  usage_notice           text        not null default '',
  effective_from         timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  note                   text        not null default ''
);

-- 사찰별 동일 적용시점 중복 방지 및 최신 정책 조회 인덱스
create unique index if not exists temple_merit_policies_temple_effective_uq
  on public.temple_merit_policies (temple_id, effective_from);

create index if not exists temple_merit_policies_lookup_idx
  on public.temple_merit_policies (temple_id, effective_from desc);

-- RLS 활성화 (누구나 사찰 정책 조회 가능, 쓰기는 service_role / 관리자)
alter table public.temple_merit_policies enable row level security;

drop policy if exists "Allow public read temple_merit_policies" on public.temple_merit_policies;
create policy "Allow public read temple_merit_policies"
  on public.temple_merit_policies
  for select
  using (true);

-- 2) 제주 소원사('sowonsa') 초기 정책 등록 (이미 있으면 건너뜀)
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
select
  'sowonsa',
  300,
  300,
  300,
  1000,
  1000,
  10,
  '제주 소원사 종무소에서 100일 특별기도, 생전예수재, 조상영구위패 불사 참여에 정성껏 차감하여 사용하실 수 있습니다.',
  now(),
  now(),
  '초기 SaaS 정책 (소원등·참배·사경 300 / 인연전달·신규가입 1,000)'
where not exists (
  select 1 from public.temple_merit_policies where temple_id = 'sowonsa'
);

-- 3) grant_merit RPC 업그레이드: 하드코딩 제거 → 정책 테이블에서 effective_from <= now() 최신 1건 조회
create or replace function public.grant_merit(
  p_code      text,
  p_activity  text,
  p_ref       text default '',
  p_temple_id text default 'sowonsa'
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_points            integer;
  v_id                bigint;
  v_today             date := (now() at time zone 'Asia/Seoul')::date;
  v_giver_today_count integer;
  v_balance           integer;
  v_temple            text := coalesce(nullif(p_temple_id, ''), 'sowonsa');
  v_policy            record;
  v_max_giver_count   integer := 10;
begin
  -- 해당 사찰의 회원 여부 확인
  if not exists (select 1 from public.members where code = p_code and (temple_id = v_temple or temple_id is null)) then
    return jsonb_build_object('earned', 0, 'reason', 'no_member');
  end if;

  -- 현재 시각(now()) 기준 유효한 해당 사찰의 최신 정책 조회 (없으면 기본값 fallback)
  select
    lantern_points,
    sanctuary_points,
    sutra_points,
    inyeon_giver_points,
    inyeon_receiver_points,
    inyeon_daily_max_count
  into v_policy
  from public.temple_merit_policies
  where temple_id = v_temple
    and effective_from <= now()
  order by effective_from desc
  limit 1;

  v_max_giver_count := coalesce(v_policy.inyeon_daily_max_count, 10);

  v_points := case p_activity
    when 'lantern'         then coalesce(v_policy.lantern_points, 300)
    when 'sanctuary'       then coalesce(v_policy.sanctuary_points, 300)
    when 'sutra'           then coalesce(v_policy.sutra_points, 300)
    when 'inyeon_giver'    then coalesce(v_policy.inyeon_giver_points, 1000)
    when 'inyeon_receiver' then coalesce(v_policy.inyeon_receiver_points, 1000)
    else null end;

  if v_points is null then
    return jsonb_build_object('earned', 0, 'reason', 'unknown_activity');
  end if;

  -- 사찰별 인연 전달 하루 최대 횟수 한도 (기본 10회)
  if p_activity = 'inyeon_giver' then
    select count(*) into v_giver_today_count
      from public.merit_ledger
     where temple_id = v_temple and member_code = p_code and activity = 'inyeon_giver' and ledger_date = v_today;
    if v_giver_today_count >= v_max_giver_count then
      return jsonb_build_object('earned', 0, 'reason', 'daily_cap');
    end if;
  end if;

  insert into public.merit_ledger (temple_id, member_code, activity, points, ledger_date, ref)
  values (v_temple, p_code, p_activity, v_points, v_today, coalesce(p_ref, ''))
  on conflict do nothing
  returning id into v_id;

  if v_id is null then
    select merit_count into v_balance from public.members where code = p_code and (temple_id = v_temple or temple_id is null);
    return jsonb_build_object('earned', 0, 'reason', 'duplicate', 'balance', coalesce(v_balance, 0));
  end if;

  select merit_count into v_balance from public.members where code = p_code and (temple_id = v_temple or temple_id is null);
  return jsonb_build_object(
    'earned', v_points,
    'balance', coalesce(v_balance, 0),
    'temple_id', v_temple,
    'ledger_id', v_id
  );
end;
$$;
