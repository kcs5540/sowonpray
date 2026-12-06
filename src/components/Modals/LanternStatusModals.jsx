import React from 'react'
import { Flame, X } from 'lucide-react'

export function HoehangModal({
  data,
  hoehangDismissedRef,
  formatLocalDateKey,
  onClose,
}) {
  if (!data) return null

  const dismissHoehang = () => {
    hoehangDismissedRef.current = true
    const now = new Date()
    const todayKey = formatLocalDateKey(now)
    const seenKey = `sowonsa_hoehang_seen_${todayKey}`
    try {
      localStorage.setItem(seenKey, 'true')
      sessionStorage.setItem(seenKey, 'true')
    } catch (e) {}
    try {
      const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
      document.cookie = `${seenKey}=true; expires=${endOfDay.toUTCString()}; path=/; SameSite=Lax`
    } catch (e) {}
    try {
      const raw = localStorage.getItem('sowonsa_7day_lantern')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed.sasi_date_key === todayKey) {
          parsed.hoehang_seen = true
          localStorage.setItem('sowonsa_7day_lantern', JSON.stringify(parsed))
        }
      }
    } catch (e) {}
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismissHoehang()
      }}
    >
      <div className="w-full max-w-[385px] max-h-[85dvh] overflow-y-auto bg-[#1F1B17] text-white rounded-3xl p-5 sm:p-6 border-2 border-[#F5D061] text-center space-y-3 shadow-2xl animate-in zoom-in-95 duration-150 relative my-auto">
        <button
          type="button"
          onClick={dismissHoehang}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF8F5] transition cursor-pointer"
          title="닫기"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-13 h-13 rounded-full bg-gradient-to-b from-[#FFE27A] to-[#D48817] border-2 border-[#FFF3B8] mx-auto flex items-center justify-center shadow-[0_0_25px_rgba(245,208,97,0.6)] text-2xl">
          🪷
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-xs font-extrabold text-emerald-300">
          <span>✨ 오늘 오전 10시 사시예불 원만회향</span>
        </div>

        <h3 className="font-serif-kr text-lg sm:text-xl font-bold text-[#F5D061] leading-snug">
          소원등 축원이 원만히 회향되었습니다
        </h3>

        <p className="text-xs text-[#E2DAD0] leading-relaxed break-keep px-1">
          <strong className="text-[#FAF8F5]">{data.believer_name}</strong> 불자님께서 부처님 전에 밝혀주신 간절한 발원이 대웅전 사시예불에서 주지스님의 정성스러운 축원 속에 원만히 회향되었습니다.
        </p>

        {/* 회향 상세 확인 카드 */}
        <div className="p-3.5 rounded-2xl bg-[#2A231B] border border-[#C59B27]/60 text-left shadow-md space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#C59B27] text-[#1B1815]">
              축원 회향 내역
            </span>
            <span className="text-[11px] font-bold text-[#F5D061]">
              {data.wish_category || '대웅전 소원등'}
            </span>
          </div>
          <div className="flex items-start justify-between gap-2 text-[11.5px] pt-0.5">
            <span className="text-[#A89D8E] shrink-0">축원 불자</span>
            <span className="font-bold text-[#FAF8F5] text-right break-keep">
              {data.believer_name}
              {data.believer_phone ? ` · ${data.believer_phone}` : ''}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] pt-0.5">
            <span className="text-[#A89D8E] shrink-0">축원 일시</span>
            <span className="font-bold text-emerald-300 text-right">
              오늘 오전 10:00 사시예불
            </span>
          </div>
          {data.wish_text && (
            <div className="pt-1 border-t border-white/5">
              <div className="text-[10.5px] text-[#A89D8E] mb-0.5">발원 내용</div>
              <div className="text-[11px] text-[#E8DFD1] leading-relaxed break-keep line-clamp-2">
                “{data.wish_text}”
              </div>
            </div>
          )}
        </div>

        <div className="p-2 rounded-xl bg-white/5 border border-white/10 text-[11px] text-[#D4AF37]">
          🙏 부처님의 대자대비하신 가피가 온 가족과 늘 함께하시기를 축원합니다.
        </div>

        {/* 합장하며 확인 (닫기) */}
        <button
          type="button"
          onClick={dismissHoehang}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5D061] to-[#AA7C11] hover:brightness-110 text-[#1B1815] font-black text-sm active:scale-95 transition cursor-pointer shadow-md"
        >
          합장하며 확인 (닫기)
        </button>
      </div>
    </div>
  )
}

export function AlreadyLitModal({
  data,
  getSasiDisplayInfo,
  userLanternStats,
  onClose,
  onGoToLantern,
}) {
  if (!data) return null

  const sasiInfo = getSasiDisplayInfo(data.sasi_date_key)
  // 아래 점등 내역에 대상이 명시되어 있으므로 상단 안내문에서는 (대상: ...)을 제거하여 단 1줄로 정갈하게 표시
  const cleanBelieverName = (data.believer_name || '')
    .replace(/\s*\((?:기원)?대상\s*:[^)]*\)/gi, '')
    .trim()

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-[385px] max-h-[84dvh] overflow-y-auto bg-[#1F1B17] text-white rounded-3xl p-5 sm:p-6 border-2 border-[#F5D061] text-center space-y-3 shadow-2xl animate-in zoom-in-95 duration-150 relative my-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF8F5] transition cursor-pointer"
          title="닫기"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-12 h-12 rounded-full bg-gradient-to-b from-[#FFE27A] to-[#D48817] border-2 border-[#FFF3B8] mx-auto flex items-center justify-center shadow-[0_0_20px_rgba(245,208,97,0.5)]">
          <Flame className="w-6 h-6 text-[#1B1815] fill-[#1B1815]" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-xs font-extrabold text-emerald-300">
          <span>✨ 🪔 누적 {data.total_count || userLanternStats.totalCount}회 · 🔥 {data.streak || userLanternStats.streak}일 연속 정진 중</span>
        </div>

        <h3 className="font-serif-kr text-lg sm:text-xl font-bold text-[#F5D061] leading-snug">
          현재 소원등이 점등 중입니다
        </h3>

        <div className="text-xs text-[#E2DAD0] leading-snug space-y-1 break-keep px-1">
          <p>
            <strong className="text-[#FAF8F5]">{cleanBelieverName}</strong> 불자님 소원등 점등 중,
          </p>
          <p>
            <strong className="text-[#F5D061]">{sasiInfo.shortLabel}</strong>에 정성껏 축원 올립니다.
          </p>
          <p className="text-[11px] text-[#A89D8E]">
            (오전 11시 회향 후 다시 밝히실 수 있습니다.)
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-[#2A231B] border border-[#C59B27]/60 text-left shadow-md space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#C59B27] text-[#1B1815]">
              현재 점등 내역
            </span>
            <span className="text-[11px] font-bold text-[#F5D061]">
              {data.wish_category}
            </span>
          </div>
          <div className="flex items-start justify-between gap-2 text-[11.5px] pt-0.5">
            <span className="text-[#A89D8E] shrink-0">점등 불자</span>
            <span className="font-bold text-[#FAF8F5] text-right break-keep">
              {data.believer_name}
              {data.believer_phone ? ` · ${data.believer_phone}` : ''}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] pt-0.5">
            <span className="text-[#A89D8E] shrink-0">축원 일정</span>
            <span className="font-bold text-emerald-300 text-right">
              {sasiInfo.detailLabel}
            </span>
          </div>
          <div className="pt-1 border-t border-white/5">
            <div className="text-[10.5px] text-[#A89D8E] mb-0.5">발원 내용</div>
            <div className="text-[11px] text-[#E8DFD1] leading-relaxed break-keep whitespace-pre-wrap">
              “{data.wish_text}”
            </div>
          </div>
        </div>

        {/* 합장하며 확인 (닫기 및 상단 소원등 화면으로 부드럽게 이동) */}
        <button
          type="button"
          onClick={onGoToLantern}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5D061] to-[#AA7C11] hover:brightness-110 text-[#1B1815] font-black text-sm active:scale-95 transition cursor-pointer shadow-md flex items-center justify-center gap-1.5"
        >
          <Flame className="w-4 h-4 fill-current shrink-0" />
          <span>합장하며 내 소원등 보러가기</span>
        </button>
      </div>
    </div>
  )
}
