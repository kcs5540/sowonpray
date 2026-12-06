import React from 'react'
import { Share2, X } from 'lucide-react'

export default function MeritCertModal({
  isOpen,
  onClose,
  meritCertRef,
  meritCertType,
  currentUser,
  lanternData,
  userLanternStats,
  currentSutra,
  onShareLantern,
  showToast,
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto animate-fadeIn">
      <div className="w-full max-w-[390px] sm:max-w-[420px] max-h-[96dvh] overflow-y-auto bg-gradient-to-b from-[#251F19] via-[#1B1713] to-[#120F0D] text-white rounded-3xl p-3 sm:p-5 border-2 border-[#D4AF37] shadow-[0_0_35px_rgba(212,175,55,0.35)] relative my-auto">
        {/* 상단 장식 빛무리 */}
        <div className="absolute -top-12 -left-12 w-36 h-36 bg-[#F5D061]/15 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-36 h-36 bg-[#D4AF37]/15 rounded-full blur-2xl pointer-events-none" />

        {/* 닫기 버튼 */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-[#E5DCD0] flex items-center justify-center transition active:scale-90 z-10"
          aria-label="닫기"
        >
          <X className="w-4 h-4" />
        </button>

        {/* 공덕장 내부 본문 카드 (전통 한지 & 황금 테두리) */}
        <div
          ref={meritCertRef}
          className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-b from-[#FFFDF9] via-[#FAF6EE] to-[#F5EEDB] text-[#241F1A] border-2 border-[#C59B27] relative shadow-md"
          style={{
            boxShadow: '0 4px 20px rgba(197, 155, 39, 0.15)',
          }}
        >
          {/* 내부 전통 괘선 (이중 금선 프레임) */}
          <div className="border border-[#D4AF37]/60 rounded-xl p-3 sm:p-4 bg-white/40">
            {/* 상단 사찰 표기 */}
            <div className="flex items-center justify-center gap-2">
              <span className="h-[1px] w-8 bg-gradient-to-r from-transparent to-[#C59B27]" />
              <span className="text-[10.5px] text-[#8C6D1F] font-serif-kr tracking-[0.2em] font-extrabold">
                卍 제주 소원사 卍
              </span>
              <span className="h-[1px] w-8 bg-gradient-to-l from-transparent to-[#C59B27]" />
            </div>

            {/* 공덕장 대명칭 */}
            <h3 className="font-serif-kr text-[21px] sm:text-[23px] font-black text-[#523505] text-center tracking-[0.14em] mt-1.5 drop-shadow-sm">
              {meritCertType === 'lantern' ? '소원등 정진 공덕장' : '사경 회향 공덕장'}
            </h3>

            <div className="my-2.5 border-t border-[#C59B27]/40 border-dashed" />

            {/* 수여 대상 정보 */}
            <div className="space-y-1 text-xs sm:text-[13px] text-[#3A3228] font-serif-kr">
              <div className="flex items-center justify-between">
                <span className="text-[#8C6D1F] font-extrabold text-[12px]">정진 불자</span>
                <span className="font-black text-[#1C1814] text-[13.5px]">
                  {currentUser?.name || lanternData?.believer_name || '소원사 정진 불자'}
                  {currentUser?.dharma_name ? ` (${currentUser.dharma_name})` : ''} 합장
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8C6D1F] font-extrabold text-[12px]">
                  {meritCertType === 'lantern' ? '정진 공덕' : '회향 경전'}
                </span>
                <span className="font-extrabold text-[#6B4E08] text-[13px]">
                  {meritCertType === 'lantern'
                    ? (userLanternStats.totalCount > 0
                        ? `소원등 총 ${userLanternStats.totalCount}회 점등 (${userLanternStats.streak}일 연속)`
                        : '소원등 미점등 (첫 소원등을 켜보세요)')
                    : (currentSutra?.title || '반야심경')}
                </span>
              </div>
            </div>

            {/* 중앙 본문 박스 (사경 구절 또는 소원등 발원문) */}
            <div className="mt-3 p-3 rounded-xl bg-[#F8F3E8] border border-[#D5C59B] text-center shadow-[inset_0_1px_3px_rgba(197,155,39,0.06)]">
              {meritCertType === 'lantern' ? (
                userLanternStats.totalCount > 0 ? (
                  <div>
                    <span className="inline-block text-[11px] font-extrabold text-[#8A6510] bg-[#FAF3DF] px-2.5 py-0.5 rounded-md border border-[#E5D399] mb-1">
                      발원 분야: {userLanternStats.latestCategory || '대웅전 소원등'}
                    </span>
                    <p className="font-serif-kr text-[14.5px] sm:text-[15.5px] font-black text-[#1F1912] leading-relaxed break-keep mt-0.5">
                      “{userLanternStats.latestWishText || '지극정성으로 온 가족의 무병장수와 만복·소원성취를 발원합니다.'}”
                    </p>
                  </div>
                ) : (
                  <div className="py-2">
                    <span className="inline-block text-[11px] font-extrabold text-[#8A6510] bg-[#FAF3DF] px-2.5 py-0.5 rounded-md border border-[#E5D399] mb-1">
                      대웅전 소원등
                    </span>
                    <p className="font-serif-kr text-[13.5px] font-bold text-[#5C452D] leading-relaxed break-keep mt-1">
                      부처님 전에 정성껏 소원등을 밝히시면<br />매일 사시예불 축원과 함께 정진 공덕장이 수여됩니다.
                    </p>
                  </div>
                )
              ) : (
                <div>
                  <p className="font-serif-kr text-[16px] sm:text-[17px] font-black text-[#1A1208] leading-relaxed tracking-normal whitespace-pre-line">
                    {(() => {
                      const raw = currentSutra?.text?.trim() || ''
                      if (raw === '색즉시공 공즉시색 수상행식 역부여시') return '“색즉시공 공즉시색\n수상행식 역부여시”'
                      if (raw === '옴 마니 반메 훔 옴 마니 반메 훔') return '“옴 마니 반메 훔\n옴 마니 반메 훔”'
                      if (raw === '수리수리 마하수리 수수리 사바하') return '“수리수리 마하수리\n수수리 사바하”'
                      if (raw === '범소유상 개시허망 약견제상비상 즉견여래') return '“범소유상 개시허망\n약견제상비상 즉견여래”'
                      if (raw.length > 15 && raw.includes(' ')) {
                        const words = raw.split(' ')
                        const mid = Math.ceil(words.length / 2)
                        return `“${words.slice(0, mid).join(' ')}\n${words.slice(mid).join(' ')}”`
                      }
                      return `“${raw}”`
                    })()}
                  </p>
                  {currentSutra?.meaning && (
                    <div className="text-[12px] sm:text-[12.5px] text-[#5C452D] font-serif-kr mt-2 pt-2 border-t border-[#D5C59B]/60 leading-relaxed break-keep font-medium">
                      {currentSutra.meaning}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 하단 일자 및 주지 직인 서명 (표창장 정통 2단 레이아웃: 1행 날짜 / 2행 주지 서명 & 합장 직인) */}
            <div className="mt-3.5 pt-2 border-t border-[#C59B27]/40 text-center font-serif-kr space-y-1 w-full">
              {/* 1행: 날짜 단독 한 줄 */}
              <div className="text-[11.5px] sm:text-xs text-[#736352] font-medium tracking-wide">
                {new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })}
              </div>

              {/* 2행: 제주 소원사 주지 합장 & 합장(🙏) 직인 배지 */}
              <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
                <span className="font-black text-[#4F3906] text-[13px] sm:text-[14px] tracking-wide">
                  제주 소원사 주지 합장
                </span>
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-[3px] bg-[#AB2317] text-white text-[11px] font-black border border-[#7D150C] shadow-sm select-none shrink-0" title="합장 직인">
                  🙏
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 💌 가족·도반에게 카카오톡 복 나누기 (80만 바이럴 루프 핵심 버튼) */}
        <div className="mt-3 space-y-2">
          <button
            type="button"
            onClick={() => {
              onShareLantern(currentUser?.name || lanternData?.believer_name, {
                type: meritCertType,
                category: lanternData?.wish_category,
                wishText: lanternData?.wish_text,
                streak: userLanternStats?.streak,
                totalCount: userLanternStats?.totalCount,
                sutraTitle: currentSutra?.title,
                sutraText: currentSutra?.text,
              })
              showToast(meritCertType === 'sutra' ? '💌 가족·도반에게 사경 회향 지혜 카드가 공유되었습니다.' : '💌 가족·도반에게 소원등 복(福) 나눔 카드가 공유되었습니다.')
            }}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#FEE500] via-[#FDD835] to-[#FBC02D] hover:brightness-105 active:scale-95 text-[#3C1E1E] font-black text-[13.5px] sm:text-sm shadow-[0_4px_16px_rgba(253,216,53,0.4)] flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-[#3C1E1E] shrink-0" />
            <span>가족·도반에게 복(福) 나누기 (카톡)</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white/80 hover:text-white font-medium text-xs transition active:scale-95 border border-white/10"
          >
            합장하며 닫기 (나무아미타불)
          </button>
        </div>
      </div>
    </div>
  )
}
