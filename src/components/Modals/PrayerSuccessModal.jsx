import React from 'react'
import { Flame, X } from 'lucide-react'
import { PRAYER_CATEGORY_TEMPLATES } from '../../data/templeData'

export default function PrayerSuccessModal({
  isOpen,
  wishCategory,
  wishText,
  wishName,
  wishTarget,
  wishPhone,
  computeSasiSchedule,
  getSasiDisplayInfo,
  onCancel,
  onConfirm,
}) {
  if (!isOpen) return null

  const isWipaeCat = (wishCategory || '').includes('위패') || (wishCategory || '').includes('생전예수재')
  const isSamseongCat =
    (wishCategory || '').includes('삼성각') ||
    (wishCategory || '').includes('기와') ||
    (wishCategory || '').includes('단청') ||
    (wishCategory || '').includes('명패')
  const isIndeungCat = (wishCategory || '').includes('인등')
  const is100dCat = (wishCategory || '').includes('100일')
  const is49jaeCat =
    (wishCategory || '').includes('49재') ||
    (wishCategory || '').includes('천도재') ||
    (wishCategory || '').includes('기일')
  const isRiceCat = (wishCategory || '').includes('공양미')

  const nowSchedule = computeSasiSchedule(Date.now())
  const nowSasiInfo = getSasiDisplayInfo(nowSchedule.sasiDateKey)

  const is49jaeOnly = (wishCategory || '').includes('49재')
  const isChondoOnly = (wishCategory || '').includes('천도재')
  const isGiilOnly = (wishCategory || '').includes('기일')

  const title = isWipaeCat
    ? '🏛️ 영구 위패 봉안 불사 접수 확인'
    : isSamseongCat
    ? '🏔️ 삼성각 성전 건립 대작불사 접수 확인'
    : isIndeungCat
    ? '🪔 대웅전 1년 가족 인등 접수 확인'
    : is100dCat
    ? '🪷 100일 특별기도 접수 확인'
    : is49jaeOnly
    ? '🕊️ 영가 극락왕생 49재 접수 확인'
    : isChondoOnly
    ? '🪷 선망 조상 천도재 접수 확인'
    : isGiilOnly
    ? '🕯️ 사찰 기일제사 봉행 접수 확인'
    : isRiceCat
    ? '🪷 공양미 · 초 시주 접수 확인'
    : '대웅전 소원등 점등 확인'

  const badge = isWipaeCat
    ? '🏛️ 영구 봉안 대원력 (사시예불 영구 축원)'
    : isSamseongCat
    ? '🏔️ 칠성·산신·독성 성전 건립 무량공덕'
    : isIndeungCat
    ? '🪔 365일 대웅전 무량광명 가족등'
    : is100dCat
    ? '🪷 100일 지극정성 소원성취 특별기도'
    : is49jaeOnly
    ? '🕊️ 사후 49일 극락왕생 정통 천도'
    : isChondoOnly
    ? '🪷 선망 조상 해원 및 우환 소멸'
    : isGiilOnly
    ? '🕯️ 대웅전 정갈한 기제사 봉행'
    : isRiceCat
    ? '🪷 부처님 전 공양 공덕 및 복덕구족'
    : `🪔 대웅전 1일 소원등 (${nowSasiInfo.shortLabel} 축원)`

  const previewWishText =
    (wishText || '').trim() ||
    PRAYER_CATEGORY_TEMPLATES[wishCategory] ||
    '우리 가족 올 한 해 무병장수하고 하는 일마다 순조롭게 풀리기를 발원합니다.'

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel()
      }}
    >
      <div className="w-full max-w-[385px] max-h-[84dvh] sm:max-h-[90vh] overflow-y-auto bg-[#1F1B17] text-white rounded-3xl p-4 sm:p-6 border border-[#F5D061] text-center space-y-2.5 sm:space-y-3 shadow-2xl animate-in zoom-in-95 duration-150 relative my-auto">
        {/* 상단 우측 X 닫기/취소 버튼 */}
        <button
          type="button"
          onClick={onCancel}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF8F5] transition cursor-pointer z-10"
          title="닫기"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-[#F5D061]/20 border border-[#F5D061] mx-auto flex items-center justify-center text-xl sm:text-2xl">
          {isWipaeCat ? '🏛️' : isSamseongCat ? '🏔️' : isIndeungCat ? '🪔' : (is100dCat || is49jaeCat || isRiceCat) ? '🪷' : <Flame className="w-6 h-6 sm:w-7 sm:h-7 text-[#F5D061] fill-[#F5D061]" />}
        </div>

        <h3 className="font-serif-kr text-lg sm:text-xl font-bold text-[#F5D061] leading-snug px-4">
          {title}
        </h3>

        {/* 뱃지 */}
        <div className="inline-flex items-center gap-1.5 px-3 py-0.5 sm:py-1 rounded-full bg-[#F5D061]/15 border border-[#F5D061]/50 text-[11px] sm:text-xs font-bold text-[#F5D061]">
          <span>{badge}</span>
        </div>

        <div className="text-xs text-[#E2DAD0] leading-snug space-y-1 break-keep px-1">
          {isIndeungCat ? (
            <>
              <p>부처님 전에 <strong className="text-[#F5D061]">365일 가족 인등</strong>이 밝혀지며,</p>
              <p>매일 오전 10시 사시예불에 온 가족을 정성껏 축원합니다.</p>
            </>
          ) : is100dCat ? (
            <>
              <p>대웅전 <strong className="text-[#F5D061]">100일 특별 정진 기도</strong>가 입재되며,</p>
              <p>100일 동안 매일 사시예불에 간절한 소원을 축원 올립니다.</p>
            </>
          ) : is49jaeOnly ? (
            <>
              <p>영가 극락왕생 <strong className="text-[#F5D061]">49재 봉행</strong>이 정식 접수되었으며,</p>
              <p>주지스님께서 유족께 전화로 상세 일정을 상담 안내해 드립니다.</p>
            </>
          ) : isChondoOnly ? (
            <>
              <p>선망 조상 <strong className="text-[#F5D061]">천도재 봉행</strong>이 정식 접수되었으며,</p>
              <p>종무소에서 전화로 일정 및 준비 절차를 상담 안내해 드립니다.</p>
            </>
          ) : isGiilOnly ? (
            <>
              <p>사찰 <strong className="text-[#F5D061]">기일제사 봉행</strong>이 정식 접수되었으며,</p>
              <p>고인의 기일에 맞춰 정갈한 제사 봉행을 상담 안내해 드립니다.</p>
            </>
          ) : isRiceCat ? (
            <>
              <p>부처님 전에 <strong className="text-[#F5D061]">공양미와 황초</strong>가 정결히 공양되며,</p>
              <p>{nowSasiInfo.shortLabel}에 공덕을 정성껏 축원 올립니다.</p>
            </>
          ) : isWipaeCat ? (
            <>
              <p>소원사 법당에 정결하게 위패가 봉안되며,</p>
              <p><strong className="text-[#F5D061]">매일 사시예불</strong>에 영가 극락왕생을 영구히 축원합니다.</p>
            </>
          ) : isSamseongCat ? (
            <>
              <p>삼성각 성전 건립 대작불사 동참이 접수되었으며,</p>
              <p><strong className="text-[#F5D061]">매일 사시예불</strong>에 성인의 가피를 축원 올립니다.</p>
            </>
          ) : (
            <>
              <p>소원등을 밝히시면 대웅전에 즉시 점등되며,</p>
              <p>
                <strong className="text-[#F5D061]">{nowSasiInfo.shortLabel}</strong>에 정성껏 축원 올립니다.
              </p>
            </>
          )}
        </div>

        {/* 중간 확인 카드: [내가 입력한 접수 확인 내역] 전문을 말줄임표(...) 없이 전부 표시 */}
        <div className="p-3 rounded-2xl bg-[#2A231B] border border-[#C59B27]/60 text-left shadow-md space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5 flex-wrap">
            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#C59B27] text-[#1B1815] shrink-0">
              접수 확인 내역
            </span>
            <span className="text-[11px] font-bold text-[#F5D061] text-right break-keep">
              {wishCategory || '대웅전 소원등'}
            </span>
          </div>
          <div className="flex items-start justify-between gap-2 text-[11.5px] pt-0.5">
            <span className="text-[#A89D8E] shrink-0">신청 불자</span>
            <span className="font-bold text-[#FAF8F5] text-right break-keep">
              {wishName.trim()}{wishTarget && wishTarget !== '본인' ? ` (${wishTarget.trim()})` : ''} · {wishPhone.trim()}
            </span>
          </div>
          <div className="pt-1 border-t border-white/5">
            <div className="text-[10.5px] text-[#A89D8E] mb-0.5">발원 내용</div>
            <div className="text-[11px] text-[#E8DFD1] leading-relaxed break-keep whitespace-pre-wrap">
              “{previewWishText}”
            </div>
          </div>
        </div>

        {/* 하단 2단 버튼: 좌(접수 취소) / 우(합장하며 확인) */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="w-full py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#D6CEC2] border border-white/15 font-bold text-xs sm:text-sm active:scale-95 transition cursor-pointer flex items-center justify-center"
            title="접수를 취소하고 소원등 양식으로 돌아갑니다"
          >
            접수 취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5D061] to-[#AA7C11] hover:brightness-110 text-[#1B1815] font-black text-xs sm:text-sm active:scale-95 transition cursor-pointer shadow-md flex items-center justify-center gap-1.5"
          >
            <Flame className="w-4 h-4 fill-current shrink-0" />
            <span>합장하며 확인</span>
          </button>
        </div>

        {/* 💬 제주 소원사 공식 카카오 비즈니스 채널 추가 연동 */}
        <a
          href="https://pf.kakao.com/_dNdmX/friend"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-2.5 px-3 rounded-xl bg-[#FEE500] hover:brightness-95 text-[#191919] font-extrabold text-[11.5px] flex items-center justify-center gap-1.5 transition shadow-sm"
        >
          <span>💬</span>
          <span>제주 소원사 공식 카톡 채널 추가 · 법회 알림 받기</span>
        </a>
      </div>
    </div>
  )
}
