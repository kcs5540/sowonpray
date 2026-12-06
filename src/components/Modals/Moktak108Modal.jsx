import React from 'react'
import { Flame, Pause, Play, RefreshCw, Share2, X } from 'lucide-react'

export default function Moktak108Modal({
  isOpen,
  onClose,
  is108Completed,
  setIs108Completed,
  moktak108Count,
  moktakRipples,
  moktakFloatingTexts,
  isMoktakAnimating,
  isAutoMoktakOn,
  setIsAutoMoktakOn,
  onTap,
  onReset,
  onShare108Merit,
  onGoToLantern,
  currentUser,
  showToast,
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-gradient-to-b from-[#211A13] via-[#17120C] to-[#0E0B08] text-white rounded-3xl p-5 border border-[#C59B27]/50 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden relative">
        {/* 상단 헤더 */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[#2A1D13] border border-[#C59B27]/40 flex items-center justify-center shadow-md p-1.5 shrink-0">
              <img src="/images/moktak_realistic.png" alt="목탁" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif-kr font-bold text-base sm:text-lg text-[#F5D061] leading-tight truncate">
                제주 소원사 108 목탁멍
              </h3>
              <p className="text-[11px] text-[#A89D8E] font-medium tracking-tight mt-0.5 truncate">
                말없이 고요하게 손끝으로 비우는 번뇌
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onReset}
              className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-[#D6CEC2] hover:text-[#F5D061] transition"
              title="처음부터 다시 정진 (초기화)"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-[#D6CEC2] hover:text-white transition"
              title="닫기"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!is108Completed ? (
          <>
            {/* 진행 상황 및 108 염주 게이지 */}
            <div className="bg-[#1C150F]/80 rounded-2xl p-3.5 border border-[#C59B27]/25 space-y-2 shadow-inner">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#FFE58A]">
                <span>📿</span>
                <span>백팔번뇌(百八煩惱) 소멸 정진</span>
              </div>

              {/* 진행바 + 우측 1줄 타수 카운트 */}
              <div className="flex items-center gap-2.5">
                {/* 프로그레스 바 */}
                <div className="flex-1 h-2.5 rounded-full bg-black/40 overflow-hidden relative border border-white/5">
                  <div
                    className="h-full bg-gradient-to-r from-[#C59B27] via-[#F5D061] to-[#FFE58A] transition-all duration-150 rounded-full shadow-[0_0_8px_rgba(245,208,97,0.5)]"
                    style={{ width: `${Math.min(100, (moktak108Count / 108) * 100)}%` }}
                  />
                </div>

                {/* 우측 1줄 타수 표시 (줄바꿈 방지) */}
                <div className="shrink-0 font-mono text-xs sm:text-sm font-bold text-[#F5D061] whitespace-nowrap">
                  <span>{moktak108Count}</span>
                  <span className="text-white/40 text-[11px] ml-1">/ 108타</span>
                </div>
              </div>
            </div>

            {/* 중앙 인터랙티브 목탁 무대 (심야 대웅전 촛불 감성) */}
            <div className="py-5 sm:py-6 flex flex-col items-center justify-center relative select-none">
              {/* 은은한 촛불 앰비언스 후광 */}
              <div className="absolute w-60 h-60 rounded-full bg-amber-600/10 blur-3xl pointer-events-none" />

              {/* 타격 시 퍼지는 연꽃 파동 리플 */}
              {moktakRipples.map((r) => (
                <div
                  key={r.id}
                  className="absolute w-52 h-52 sm:w-60 sm:h-60 rounded-full border border-[#F5D061]/40 animate-ping pointer-events-none"
                />
              ))}

              {/* 떠오르는 축원 단어 (목탁 위에서 피어나는 향기처럼 부드럽게 상승) */}
              {moktakFloatingTexts.map((f) => (
                <div
                  key={f.id}
                  className="absolute -top-1 sm:top-0 z-20 text-xs sm:text-sm font-extrabold text-[#FFE58A] drop-shadow-md pointer-events-none whitespace-nowrap bg-[#23170E]/95 px-3.5 py-1 rounded-full border border-[#C59B27]/60 shadow-[0_4px_16px_rgba(0,0,0,0.6)] animate-in fade-in slide-in-from-bottom-2 duration-200"
                >
                  {f.text}
                </div>
              ))}

              {/* 대형 인터랙티브 목탁 버튼 (대웅전 촛불 조명 밸런스) */}
              <button
                type="button"
                onClick={onTap}
                className={`relative w-52 h-52 sm:w-60 sm:h-60 rounded-full bg-gradient-to-b from-[#2E1E12] via-[#1A110A] to-[#0D0805] border-2 border-[#C59B27]/70 shadow-[0_8px_32px_rgba(0,0,0,0.8),inset_0_2px_12px_rgba(245,208,97,0.15)] flex flex-col items-center justify-center cursor-pointer transition-all duration-75 select-none active:scale-95 group overflow-hidden ${
                  isMoktakAnimating ? 'scale-90 rotate-[-4deg]' : 'hover:scale-[1.01]'
                }`}
              >
                {/* 은은한 촛불 온기 림라이트 */}
                <div className="absolute inset-4 rounded-full bg-gradient-to-t from-transparent via-amber-700/10 to-amber-500/15 blur-md pointer-events-none" />

                <img
                  src="/images/moktak_realistic.png"
                  alt="목탁"
                  className="w-32 h-32 sm:w-36 sm:h-36 object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.9)] filter brightness-100 contrast-[1.05] group-hover:scale-105 transition-transform pointer-events-none relative z-10"
                />
                <div className="mt-1 px-3 py-0.5 rounded-full bg-[#3D2614]/85 border border-[#C59B27]/50 shadow-sm relative z-10">
                  <span className="text-[11px] sm:text-xs font-bold text-[#FCE6A6] tracking-wider font-serif-kr drop-shadow-sm">
                    터치하여 탁!
                  </span>
                </div>
              </button>
              <p className="text-[11.5px] text-[#A89D8E] mt-3 font-medium text-center break-keep">
                화면을 터치할 때마다 실물 대웅전 목탁 소리와 손맛 진동이 울립니다
              </p>
            </div>

            {/* 하단 자동 모드 & 안내 바 */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setIsAutoMoktakOn((prev) => !prev)}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 border shadow-sm whitespace-nowrap ${
                  isAutoMoktakOn
                    ? 'bg-amber-500 text-[#1B1815] border-amber-400 font-extrabold animate-pulse'
                    : 'bg-[#2A1D13] text-[#F5D061] border-[#C59B27]/40 hover:bg-[#382618]'
                }`}
                title="2.4초 간격으로 목탁을 자동 타종합니다"
              >
                {isAutoMoktakOn ? (
                  <>
                    <Pause className="w-3.5 h-3.5 shrink-0" />
                    <span>자동 멍 정지</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 shrink-0 fill-current" />
                    <span>자동 멍때리기</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (moktak108Count >= 108) {
                    setIs108Completed(true)
                  } else {
                    showToast(`🔔 108타 완주 시 대웅전 정진 회향장이 열립니다 (현재 ${moktak108Count}/108타)`)
                  }
                }}
                className={`px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 transition active:scale-95 whitespace-nowrap ${
                  moktak108Count >= 108
                    ? 'bg-gradient-to-r from-[#F5D061] to-[#D4AF37] text-black border-amber-300 font-bold shadow-md animate-bounce'
                    : 'bg-white/5 hover:bg-white/10 border-white/10 text-[#C59B27]'
                }`}
                title="108타 완주 시 회향 축원장 확인"
              >
                <span>🔔</span>
                <span>108타 회향 축원</span>
              </button>
            </div>
          </>
        ) : (
          /* 108 완주 회향 축원 카드 */
          <div className="py-4 space-y-4 text-center animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#E25C2B] to-[#F5D061] text-[#1B1815] flex items-center justify-center text-3xl mx-auto shadow-[0_0_25px_rgba(245,208,97,0.5)]">
              🪷
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold text-[#F5D061] tracking-widest uppercase">
                Merit Completion
              </span>
              <h3 className="font-serif-kr text-xl font-bold text-white">
                제주 소원사 108 목탁 정진 회향
              </h3>
              <p className="text-xs text-[#D6CEC2] max-w-xs mx-auto break-keep pt-1">
                신도님께서 정성으로 올리신 108번의 청정 목탁 타종으로 백팔번뇌가 맑게 씻겨나갔습니다.
              </p>
            </div>

            {/* 회향 공덕 증표 박스 */}
            <div className="bg-gradient-to-b from-white/10 to-white/5 rounded-2xl p-4 border border-[#C59B27]/40 text-left space-y-2 text-xs">
              <div className="flex justify-between items-center text-[#FFE58A] font-bold pb-2 border-b border-white/10">
                <span>📜 대웅전 회향 공덕원부</span>
                <span>{new Date().toISOString().slice(0, 10).replace(/-/g, '.')}</span>
              </div>
              <div className="space-y-1 text-[#E0D5C3] text-[11.5px]">
                <div>• 발원자: <strong className="text-white">{currentUser?.name || '소원사 인연 불자님'}</strong></div>
                <div>• 정진 내용: 108 목탁 타종 및 백팔번뇌 소멸</div>
                <div>• 공덕 배정: <span className="text-[#4ADE80] font-bold">내일 오전 10시 사시예불 축원 명부 합장</span></div>
              </div>
            </div>

            {/* 신행 복덕 보시금 적립 축하 배너 */}
            <div className="bg-gradient-to-r from-amber-500/20 via-amber-400/25 to-amber-500/20 border border-[#F5D061]/50 rounded-2xl p-3.5 text-center space-y-1 shadow-sm">
              <div className="text-[11px] text-[#E0D5C3] font-medium">108 목탁 정진 회향 특별 복덕</div>
              <div className="text-sm sm:text-base font-extrabold text-[#FFE58A] flex items-center justify-center gap-1.5">
                <span>💰 신행 복덕</span>
                <span className="font-mono text-emerald-300 font-black text-base sm:text-lg">+500 공덕</span>
                <span>실시간 적립 완료</span>
              </div>
              <p className="text-[10.5px] text-[#A89D8E]">
                [내정보 ➔ 나의 신행 복덕 공덕금]에서 언제든 확인 및 사용하실 수 있습니다.
              </p>
            </div>

            {/* 버튼 모음 */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={onShare108Merit}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#F5D061] to-[#D4AF37] text-[#1B1815] font-extrabold text-xs shadow-md hover:brightness-105 active:scale-[0.99] transition flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>카카오톡 / 지인에게 회향 공덕 나누기</span>
              </button>

              <button
                type="button"
                onClick={onGoToLantern}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs border border-white/20 transition flex items-center justify-center gap-1.5"
              >
                <Flame className="w-4 h-4 text-[#F5D061] shrink-0" />
                <span>소원등 켜고 사시예불 축원 올리기</span>
              </button>

              <button
                type="button"
                onClick={onReset}
                className="w-full py-2 text-xs text-[#A89D8E] hover:text-[#F5D061] transition"
              >
                처음부터 다시 정진하기
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
