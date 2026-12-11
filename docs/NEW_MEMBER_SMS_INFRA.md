# 제주 소원사 신규회원 단문(SMS) 알림 및 솔라피 고정 IP 중계 운영 매뉴얼

> **작성 일시**: 2026-12-11 (KST)  
> **목적**: 추후 유지보수, 장애 점검, 전국 사찰(B2B) 확장 및 차기 AI 세션 인수인계를 위해 4개 연동 플랫폼(Supabase · Vercel · 닷홈 · 솔라피)의 세팅 환경을 영구 보존합니다.

---

## 1. 전체 작동 구조 (Architecture)

```text
[신도] 모바일 법당 온라인 신규 가입 (카카오 1초 로그인 / 휴대폰 간편가입 / 소원등 첫 접수)
   ↓
[Supabase DB] members 테이블 INSERT
   ↓ (신도가 창을 닫아도 서버가 100% 감지)
[Supabase Database Webhook] notify_new_member_sms → POST /api/webhook-new-member
   ↓
[Vercel API] api/webhook-new-member.js
   ├─ ① x-webhook-secret 헤더 검증
   ├─ ② 종무소 PC 수동 등록 / 관리자 수동 등록 / 엑셀 일괄 이관 제외
   └─ ③ temples 테이블에서 수신 번호 목록 및 알림 ON/OFF 조회 + 90바이트 이하 단문 조립
   ↓
[닷홈 고정 IP 중계 서버] http://csjeju.dothome.co.kr/solapi-relay.php (고정 IP: 112.175.185.134)
   ↓ (솔라피 SMS 정책상 클라우드 유동 IP 차단 우회)
[솔라피(Solapi)] v4 /messages/v4/send-many → 등록된 수신 번호로 단문 SMS(약 20원/건) 발송
```

---

## 2. 플랫폼별 핵심 세팅 현황

### ① Supabase (`vmaqsnijfiiymhqmmuic`)
* **DB 확장 SQL**: `supabase_upgrade_notify_phones.sql` 적용 완료
  * `temples.new_member_notify_phones` (`TEXT`, 기본값 `'010-4912-1083'`, 쉼표로 복수 번호 저장)
  * `temples.new_member_notify_enabled` (`BOOLEAN`, 기본값 `TRUE`)
* **Database Webhook**: `Integrations → Database Webhooks → Webhooks`
  * **Name**: `notify_new_member_sms`
  * **Table**: `public.members`
  * **Events**: `Insert` 만 체크 (`Update`, `Delete` 해제)
  * **URL**: `https://sowonpray.vercel.app/api/webhook-new-member`
  * **HTTP Headers**: `Content-type: application/json`, `x-webhook-secret` (Vercel `SUPABASE_WEBHOOK_SECRET`과 동일 값)

### ② Vercel (`sowonpray`)
* **관련 서버리스 API**:
  * `api/webhook-new-member.js` — 신규회원 단문 SMS 웹훅 수신·필터링·발송
  * `api/send-sms.js` — 종무소 ERP 단체문자·방문예약·불사접수 일반 SMS 발송 (동일 중계 로직 적용)
* **필수 환경변수 (Settings → Environment Variables / Production)**:
  * `SUPABASE_WEBHOOK_SECRET`: Supabase 웹훅 인증용 비밀키
  * `SOLAPI_SMS_RELAY_URL`: `http://csjeju.dothome.co.kr/solapi-relay.php`
  * `SOLAPI_SMS_RELAY_SECRET`: 닷홈 `solapi-relay.php` 내 `$RELAY_SECRET`과 동일 값
  * `SOLAPI_API_KEY` / `SOLAPI_API_SECRET` / `SOLAPI_SENDER_PHONE` (기존 설정 유지)

### ③ 닷홈 웹호스팅 (고정 IP 중계 서버)
* **계정 / 도메인**: `csjeju` / `csjeju.dothome.co.kr` (무료호스팅, PHP 8.4)
* **고정 IP**: `112.175.185.134`
* **업로드 파일**: `/hosting/csjeju/html/solapi-relay.php` (원본: `scripts/solapi-relay.php`)
* **보안 설정**: 평상시 닷홈 관리자 페이지에서 `FTP 접속설정`은 **`접속제한`** 유지, `해외 IP 차단`은 **`사용 안함`** 유지 (Vercel 해외/미국 리전 호출 허용 목적)
* **⚠️ 정기 점검 주의사항**: 무료호스팅 **만료일(`2027-01-19`) 도래 전** 닷홈 마이페이지에서 무료 연장 버튼 클릭 필수 (만료 시 SMS 중계 중단됨).

### ④ 솔라피 (Solapi)
* **사용 API Key**: `NCSGERFV1UPUG55043M9TK` (알림톡 + 문자 발송 권한 모두 활성화)
* **허용 IP 관리**:
  * `112.175.185.134/32` (`닷홈 중계서버` — 일반 SMS/LMS 발송용)
  * `AWS us-east-1`, `AWS ap-northeast-2` (카카오 알림톡 직접 발송용)
* **발신번호**: `010-3306-5540` (활성화 완료, 2028-11-16 만료)
* **⚠️ 자가 발신 주의**: 발신번호(`010-3306-5540`)와 수신번호(`010-3306-5540`)가 동일하면 통신사·휴대폰 스팸 필터에 의해 스팸함으로 걸러질 수 있음. (타인 번호인 `010-4912-1083` 등에서는 100% 정상 수신 확인 완료)

---

## 3. 관리자 화면 사용법 (수신 번호 추가·삭제)
* **모바일 관제 센터**: 상단 `공덕설정` 탭 → **`신규회원 가입 단문(SMS) 알림 수신 번호`** 카드
* **종무소 PC ERP**: `문자발송` 설정 영역 → 동일 카드 (`src/components/Admin/NewMemberNotifySettingsCard.jsx`)
* 번호 입력 후 **[+ 추가]**, 기존 번호 **[× 삭제]**, 우측 **[알림 ON/OFF]** 클릭 시 Supabase `temples` 테이블에 즉시 반영됩니다.

---

## 4. 장애 발생 시 점검 체크리스트
1. `http://csjeju.dothome.co.kr/solapi-relay.php` 접속 시 `{"ok":true,"service":"solapi-sms-relay",...}`가 뜨는가? (안 뜨면 닷홈 호스팅 만료 여부 확인)
2. Vercel → `Logs` → `Request Logs`에서 `/api/webhook-new-member` 상태 코드 확인 (`401`이면 웹훅 비밀키 불일치, `502`이면 솔라피 잔액·허용 IP·발신번호 확인)
3. 관리자 화면의 `알림 ON` 상태 및 수신 번호 목록 확인
4. 솔라피 잔액(`console.solapi.com`) 확인
