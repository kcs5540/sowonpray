import React from 'react'
import { Calendar, CheckCircle2, Clock, Flame, Phone } from 'lucide-react'
import { PRAYER_CATEGORY_TEMPLATES } from '../../data/templeData'
import { computeZodiacAndGanji } from '../../lib/supabase'

export default function MemberRowCard({
  member: m,
  pInfo,
  isSelected,
  onSelectBeliever,
  onOpenLanternModal,
  onTogglePaymentStatus,
}) {
  const zInfo = computeZodiacAndGanji(m.birth_year || (m.birth_date ? m.birth_date.slice(0, 4) : ''))
  const seju = m.family_members?.find((f) => f.relation?.includes('세주'))

  return (
    <div
      onClick={() => onSelectBeliever(m.code)}
      className={`p-4 sm:p-5 rounded-2xl transition cursor-pointer ${
        isSelected
          ? 'bg-[#FFFDF7] border-2 border-[#C59B27] shadow-md ring-2 ring-[#C59B27]/25'
          : 'bg-white border border-[#EAE2D3] hover:border-[#C59B27] hover:shadow-sm'
      }`}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3.5 items-center">
        {/* ==================== 1열: 신도 기본 인적 & 연락처 (lg:col-span-2) ==================== */}
        <div className="lg:col-span-2 space-y-1.5 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold text-base text-[#1B1815]">
              {m.name} {m.dharma_name ? `(${m.dharma_name})` : ''}
            </span>
            {zInfo.ganji && (
              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-serif-kr font-bold text-[10.5px]">
                {m.birth_year || (m.birth_date ? m.birth_date.slice(0, 4) : '')}년 ({zInfo.ganji} {zInfo.animal}띠)
              </span>
            )}
          </div>

          {/* 전화번호 & 거주지 주소 */}
          <div className="text-xs text-[#555555] space-y-0.5 pt-0.5">
            <div className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#8A6510] shrink-0" />
              <span className="font-mono font-bold text-[#1B1815]">{m.phone}</span>
              {m.tel && <span className="font-mono text-[#888888]">({m.tel})</span>}
            </div>
            <div className="text-[11.5px] text-[#777777] truncate" title={m.address}>
              🏠 {m.address || '제주특별자치도 제주시'}
            </div>
          </div>
        </div>

        {/* ==================== 2열: 🪔 대웅전 점등 상태 (독립 열 - 수직 일직선 정렬!) (lg:col-span-2) ==================== */}
        <div className="lg:col-span-2 space-y-1.5 lg:border-l lg:border-[#F0EAE1] lg:pl-3.5 min-w-0">
          <span className="lg:hidden text-[10.5px] font-bold text-[#8C8071] block">대웅전 점등 상태:</span>
          {pInfo.isLanternActive ? (
            <div className="space-y-1">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-50 via-amber-100 to-amber-200/90 text-amber-950 border border-amber-300 font-black text-xs shadow-xs cursor-pointer hover:brightness-95 transition"
                onClick={() =>
                  onOpenLanternModal(m, {
                    type: pInfo.longestActiveLantern?.id || 'indeung_1yr',
                    category: '가족건강',
                    wish: PRAYER_CATEGORY_TEMPLATES['가족건강'] || '',
                    paid: true,
                  })
                }
                title={`[대웅전 3대 점등 현황]\n1. 1일등: ${pInfo.lanterns[0].active ? '🔥 점등' : '⚪ 소등'}\n2. 100일등: ${pInfo.lanterns[1].active ? `🔥 점등 (D-${pInfo.lanterns[1].daysLeft})` : '⚪ 소등'}\n3. 1년등: ${pInfo.lanterns[2].active ? `🔥 점등 (D-${pInfo.lanterns[2].daysLeft})` : '⚪ 소등'}\n(클릭 시 등 연장/점등창 열기)`}
              >
                {/* 등 표시 3개 자리: 켜진 등 위치에 불꽃(🔥) 점등, 꺼진 위치에 회색 점(⚪) */}
                <span className="flex items-center gap-1.5 mr-0.5" title="대웅전 점등 슬롯: 1일등 | 100일등 | 1년등">
                  {(pInfo.lanterns || []).map((lt) =>
                    lt.active ? (
                      <span key={lt.id} className="relative flex items-center justify-center w-3 h-3" title={`${lt.fullName}: 실시간 점등중`}>
                        <Flame className="w-3.5 h-3.5 text-amber-600 fill-amber-500 animate-pulse drop-shadow-xs" />
                      </span>
                    ) : (
                      <span
                        key={lt.id}
                        className="w-2 h-2 rounded-full bg-stone-300 ring-1 ring-stone-300/80 shrink-0"
                        title={`${lt.fullName}: 소등`}
                      />
                    )
                  )}
                </span>

                <span>
                  {pInfo.longestActiveLantern?.id === 'lantern_1d'
                    ? '1일등 (점등)'
                    : `${pInfo.longestActiveLantern?.label} (D-${pInfo.longestActiveLantern?.daysLeft})`}
                </span>
              </span>
              <span className="text-[10px] text-amber-800 font-medium block">
                대웅전 실시간 축원 봉안
              </span>
            </div>
          ) : (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() =>
                  onOpenLanternModal(m, {
                    type: 'lantern_1d',
                    category: '가족건강',
                    wish: PRAYER_CATEGORY_TEMPLATES['가족건강'] || '',
                    paid: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-100 hover:bg-amber-50 text-stone-500 hover:text-amber-800 border border-stone-200 hover:border-amber-300 transition text-[11px] font-medium shadow-xs"
                title="3대 점등 미점등 상태 (클릭 시 소원등 즉시 켜기)"
              >
                <span className="flex items-center gap-1.5 mr-0.5">
                  <span className="w-2 h-2 rounded-full bg-stone-300" />
                  <span className="w-2 h-2 rounded-full bg-stone-300" />
                  <span className="w-2 h-2 rounded-full bg-stone-300" />
                </span>
                <span>⚪ 소등 (등 미점등)</span>
              </button>
              <span className="text-[10px] text-stone-400 block">
                부처님 전 점등 대기
              </span>
            </div>
          )}
        </div>

        {/* ==================== 3열: 🪷 부처님 전 축원 발원문 & 기원분야 (lg:col-span-2) ==================== */}
        <div className="lg:col-span-2 space-y-1.5 lg:border-l lg:border-[#F0EAE1] lg:pl-3.5 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="lg:hidden text-[10.5px] font-bold text-[#8C8071]">부처님 전 축원 발원:</span>
            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-bold shrink-0">
              {pInfo.wishCategory}
            </span>
          </div>

          {/* 실제 축원 발원문 카드 (클릭 시 점등/발원문 편집 모달 연결) */}
          <div
            className="p-2 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] text-xs group hover:border-[#C59B27] hover:bg-[#FFFDF9] transition cursor-pointer"
            title={`[부처님 전 축원 발원문]\n기원분야: ${pInfo.wishCategory}\n내용: ${pInfo.wishText}\n(클릭 시 발원문 편집 및 점등)`}
            onClick={() =>
              onOpenLanternModal(m, {
                type: pInfo.longestActiveLantern?.id || 'indeung_1yr',
                category: pInfo.wishCategory || '가족건강',
                wish: pInfo.wishText,
                paid: pInfo.paymentStatus === 'settled',
              })
            }
          >
            <p className="text-[11px] text-[#3A332C] font-serif-kr line-clamp-2 leading-relaxed italic break-keep">
              "{pInfo.wishText}"
            </p>
          </div>

          {/* 가족 등록 정보가 있는 경우 보조 칩 표기 (있을 때만 표시) */}
          {m.family_members && m.family_members.length > 0 && (
            <div
              className="flex items-center gap-1 text-[10px] text-[#777777] truncate pt-0.5"
              title={`가족 명단: ${m.family_members.map((f) => `${f.name}(${f.relation})`).join(', ')}${seju ? ` | 세주: ${seju.name}` : ''}`}
            >
              <span className="px-1.5 py-0.2 rounded bg-stone-100 text-stone-600 font-medium shrink-0">
                가족 {m.family_members.length}인{seju ? ` (${seju.name})` : ''}
              </span>
              <span className="truncate">
                {m.family_members.map((f) => f.name).join(', ')}
              </span>
            </div>
          )}
        </div>

        {/* ==================== 4열: 2번(기도·불사 접수) 왼쪽에, 1번(접수/입금날짜) 오른쪽에 나란히! (lg:col-span-4) ==================== */}
        <div className="lg:col-span-4 lg:border-l lg:border-[#F0EAE1] lg:pl-3.5 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-start gap-3">
            {/* 2번: 🪔 기도·불사 접수 현황 */}
            <div className="space-y-1 min-w-0 shrink-0">
              <span className="lg:hidden text-[10.5px] font-bold text-[#8C8071] block">기도·불사 접수 현황:</span>
              <div className="flex items-center gap-1.5">
                <span className={`px-2 py-0.5 rounded text-[10.5px] font-bold border ${pInfo.prayerBadgeColor}`}>
                  {pInfo.prayerTypeBadge}
                </span>
                <span className="text-[10.5px] text-[#8C8071]">공덕 {Number(m.merit_count || 0).toLocaleString()}</span>
              </div>
              <strong className="text-xs text-[#1B1815] block truncate font-serif-kr" title={pInfo.prayerTitle}>
                {pInfo.prayerTitle}
              </strong>
              {pInfo.prayerTypeBadge === '미접수' ? (
                <button
                  type="button"
                  onClick={() =>
                    onOpenLanternModal(m, {
                      type: 'lantern_1d',
                      category: '가족건강',
                      wish: PRAYER_CATEGORY_TEMPLATES['가족건강'] || '',
                      paid: true,
                    })
                  }
                  className="mt-0.5 text-[10.5px] font-bold text-amber-700 hover:text-amber-900 flex items-center gap-1 hover:underline"
                >
                  <Flame className="w-3 h-3 text-amber-600" />
                  <span>+ 소원등 켜기 접수</span>
                </button>
              ) : (
                <span className="text-[10px] text-[#8C8071] block mt-0.5">
                  매일 사시예불 축원 연동중
                </span>
              )}
            </div>

            {/* 1번: 📅 접수날짜 & 💳 입금날짜 분리 표기 (2번 오른쪽에 바로 붙여서 빈공간 축소!) */}
            <div className="p-2 px-2.5 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] space-y-1 text-xs shrink-0 min-w-[150px]">
              <div className="flex items-center justify-between text-[11px] gap-2">
                <span className="text-[#777777] flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-[#8A6510]" />
                  <span>접수날짜:</span>
                </span>
                <strong className="font-mono text-[#1B1815]">{pInfo.appliedDate}</strong>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-0.5 border-t border-[#F0EAE1] gap-2">
                <span className="text-[#777777] flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#8A6510]" />
                  <span>입금날짜:</span>
                </span>
                <strong className={`font-mono ${pInfo.paymentStatus === 'settled' ? 'text-emerald-700' : 'text-amber-700 font-bold'}`}>
                  {pInfo.paidDate}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* ==================== 5열: 💰 보시금·입금처리 & 종무소 액션 (간략 2줄 구성!) (lg:col-span-2) ==================== */}
        <div className="lg:col-span-2 space-y-1.5 lg:border-l lg:border-[#F0EAE1] lg:pl-3.5 min-w-0">
          {/* 1줄: 보시금 입금 상태 배지 & 금액 & 원터치 토글 버튼 */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              {pInfo.paymentAmount === 0 ? (
                <span className="px-1.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-950 border border-emerald-300 font-black text-[10.5px] flex items-center gap-0.5 shrink-0">
                  <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                  <span>무료</span>
                </span>
              ) : pInfo.paymentStatus === 'settled' ? (
                <span className="px-1.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold text-[10.5px] flex items-center gap-0.5 shrink-0">
                  <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                  <span>완납</span>
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[10.5px] flex items-center gap-0.5 shrink-0">
                  <Clock className="w-3 h-3 text-amber-700 shrink-0" />
                  <span>대기</span>
                </span>
              )}
              <span className="font-mono font-bold text-xs text-[#1B1815] truncate">
                {pInfo.paymentAmount === 0 ? '0원' : `${pInfo.paymentAmount.toLocaleString()}원`}
              </span>
            </div>

            {pInfo.paymentAmount > 0 && (
              <button
                type="button"
                onClick={() => onTogglePaymentStatus(m.code)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition border shrink-0 ${
                  pInfo.paymentStatus === 'settled'
                    ? 'bg-[#FAF8F5] hover:bg-[#F2ECE1] text-[#777777] border-[#DDD4C4]'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-800 shadow-xs'
                }`}
                title={pInfo.paymentStatus === 'settled' ? '입금 대기 상태로 변경' : '입금 완납 확인 처리'}
              >
                {pInfo.paymentStatus === 'settled' ? '대기로' : '완납확인✓'}
              </button>
            )}
          </div>

          <div className="pt-1 border-t border-[#F0EAE1] flex items-center justify-between text-[11px]">
            <span className="text-[10px] text-[#A09383]">클릭 시 선택</span>
            <span className="text-[10px] font-bold text-[#8A6510] bg-[#FAF3DF] px-2 py-0.5 rounded-md border border-[#E8D4A2]">
              상단 툴바 대상
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
