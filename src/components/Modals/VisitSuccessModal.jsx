import React from 'react'
import { Phone, Share2, X } from 'lucide-react'

export default function VisitSuccessModal({
  isOpen,
  pendingVisitDraftRef,
  wishName,
  wishPhone,
  visitDate,
  visitTime,
  visitHeadcount,
  visitPurpose,
  visitMemo,
  currentUser,
  referralCode,
  onCancel,
  onConfirm,
  showToast,
}) {
  if (!isOpen) return null

  const draft = pendingVisitDraftRef.current || {}
  const vName = draft.visitorName || wishName.trim()
  const vPhone = draft.visitorPhone || wishPhone.trim()
  const vDate = draft.visitDate || visitDate
  const vTime = draft.visitTime || visitTime
  const vCount = draft.exactHeadcount || Math.max(1, Number(visitHeadcount) || 1)
  const vPurpose = draft.visitPurpose || visitPurpose
  const vMemo =
    draft.memo ||
    visitMemo.trim() ||
    `방문 인원 총 ${vCount}명 도량 참배 및 따뜻한 차담 예약입니다.`

  const visitShareMsg = `🍵 [제주 소원사 사찰 방문 · 차담 예약]\n${vName} 불자님 외 총 ${vCount}명 사찰 방문 예약이 접수되었습니다.\n\n• 방문 일시: ${vDate} ${vTime}\n• 방문 인원: 총 ${vCount}명 (${vPurpose})\n• 요청 메모: "${vMemo}"\n• 종무소 문의: 064-805-2007 / 010-4912-1083`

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
          🍵
        </div>

        <h3 className="font-serif-kr text-lg sm:text-xl font-bold text-[#F5D061] leading-snug px-4">
          제주 소원사 사찰 방문 · 차담 예약 확인
        </h3>

        <div className="inline-flex items-center gap-1.5 px-3 py-0.5 sm:py-1 rounded-full bg-[#F5D061]/15 border border-[#F5D061]/50 text-[11px] sm:text-xs font-bold text-[#F5D061]">
          <span>🍵 {vDate} · {vTime.split(' ')[0]} 방문 (총 {vCount}명)</span>
        </div>

        <p className="text-[11.5px] sm:text-xs text-[#E2DAD0] leading-snug break-keep px-1">
          도량에 오시는 날 따뜻한 차와 정성스러운 사찰 공양({vCount}인분)을 대접해 드릴 수 있도록 공양간과 종무소에 예약을 전달합니다.
        </p>

        {/* 예약 확인 내역 카드 */}
        <div className="p-3 rounded-2xl bg-[#2A231B] border border-[#C59B27]/60 text-left shadow-md space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5 flex-wrap">
            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#C59B27] text-[#1B1815] shrink-0">
              예약 확인 내역
            </span>
            <span className="text-[11px] font-bold text-[#F5D061] text-right break-keep">
              총 {vCount}명 · {vPurpose}
            </span>
          </div>
          <div className="flex items-start justify-between gap-2 text-[11.5px] pt-0.5">
            <span className="text-[#A89D8E] shrink-0">방문 일시</span>
            <span className="font-bold text-emerald-300 text-right break-keep">
              {vDate} · {vTime}
            </span>
          </div>
          <div className="flex items-start justify-between gap-2 text-[11.5px] pt-0.5">
            <span className="text-[#A89D8E] shrink-0">예약 불자</span>
            <span className="font-bold text-[#FAF8F5] text-right break-keep">
              {vName} · {vPhone}
            </span>
          </div>
          <div className="pt-1 border-t border-white/5">
            <div className="text-[10.5px] text-[#A89D8E] mb-0.5">요청 메모</div>
            <div className="text-[11px] text-[#E8DFD1] leading-relaxed break-keep whitespace-pre-wrap">
              “{vMemo}”
            </div>
          </div>
        </div>

        {/* 1) 카카오톡 공유 버튼 (동행 가족·지인 또는 종무소 공유) */}
        <button
          type="button"
          onClick={() => {
            onConfirm(false)
            const kakaoKey = import.meta.env.VITE_KAKAO_JS_KEY || '6e9a618a3862f884e3eece4bb6550922'
            const code = currentUser?.code || referralCode || '33065540'
            const origin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'https://sowonpray.vercel.app'
            const shareUrl = `${origin}/?ref=${code}`
            const altarImageUrl = 'https://sowonpray.vercel.app/images/sowonsa_altar_card.jpg?v=3'

            if (typeof window !== 'undefined' && window.Kakao) {
              try {
                if (!window.Kakao.isInitialized()) {
                  window.Kakao.init(kakaoKey)
                }
                if (window.Kakao.isInitialized() && window.Kakao.Share) {
                  const shortPurpose = vTime.includes('점심')
                    ? `점심공양 (${vCount}인분)`
                    : vTime.includes('스님')
                    ? '스님 차담·상담'
                    : vTime.includes('오후 04')
                    ? '오후 기도·참배'
                    : '참배·차담'
                  window.Kakao.Share.sendDefault({
                    objectType: 'feed',
                    content: {
                      title: `🍵 [제주 소원사] 방문·공양 예약 (${vDate})`,
                      description: `요청사항: "${vMemo}"`,
                      imageUrl: altarImageUrl,
                      imageWidth: 1024,
                      imageHeight: 693,
                      link: {
                        mobileWebUrl: shareUrl,
                        webUrl: shareUrl,
                      },
                    },
                    itemContent: {
                      profileText: '제주 소원사 도량방문 예약확인증',
                      titleImageText: `총 ${vCount}명 방문 예약`,
                      titleImageCategory: `${vDate} · ${vTime.split(' ')[0]}`,
                      items: [
                        { item: '예약불자', itemOp: vName },
                        { item: '연락처', itemOp: vPhone },
                        { item: '방문일시', itemOp: `${vDate} ${vTime.split(' ')[0]}` },
                        { item: '방문목적', itemOp: `총 ${vCount}명 · ${shortPurpose}` },
                        { item: '종무소', itemOp: '010-4912-1083' },
                      ],
                    },
                    buttons: [
                      {
                        title: '🪷 소원사 모바일 법당 보기',
                        link: {
                          mobileWebUrl: shareUrl,
                          webUrl: shareUrl,
                        },
                      },
                    ],
                  })
                  return
                }
              } catch (err) {
                console.warn('Kakao visit share fallback error:', err)
              }
            }

            const fullText = `${visitShareMsg}\n\n👉 제주 소원사 모바일 법당:\n${shareUrl}`
            if (navigator.share) {
              navigator.share({
                title: '제주 소원사 방문 · 사찰 공양 예약',
                text: fullText,
              }).catch(() => {})
            } else if (navigator.clipboard) {
              navigator.clipboard.writeText(fullText)
              showToast('📋 방문 예약 내역이 복사되었습니다! 카카오톡에 붙여넣어 공유하세요.')
            }
          }}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FEE500] to-[#FADA0A] text-[#3C1E1E] font-black text-xs shadow flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
        >
          <Share2 className="w-4 h-4 text-[#3C1E1E] shrink-0" />
          <span>가족·지인에게 방문 예약 알리기 (카톡 공유)</span>
        </button>

        {/* 2) 종무소(010-4912-1083)로 휴대폰 문자(SMS) 즉시 보내기 버튼 (유료 API 없이도 100% 무료 직통 발송) */}
        <button
          type="button"
          onClick={() => {
            onConfirm(false)
            const smsBody = `[제주 소원사 방문·공양 예약]\n• 예약자: ${vName} (${vPhone})\n• 방문일시: ${vDate} ${vTime}\n• 방문인원: 총 ${vCount}명 (${vPurpose})\n• 요청사항: ${vMemo}`
            const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent || '')
            const sep = isIOS ? '&' : '?'
            window.location.href = `sms:010-4912-1083${sep}body=${encodeURIComponent(smsBody)}`
          }}
          className="w-full py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/50 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
        >
          <Phone className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          <span>📩 종무소(010-4912-1083)로 예약 문자 바로 보내기</span>
        </button>

        {/* 하단 예약 취소 및 합장 확인 2단 버튼 */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-red-500/20 text-[#D6CEC2] hover:text-red-300 border border-white/10 font-bold text-xs transition cursor-pointer"
            title="방금 입력한 방문 예약을 취소합니다"
          >
            예약 취소
          </button>
          <button
            type="button"
            onClick={() => onConfirm(true)}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#1B1815] via-[#2A231C] to-[#1B1815] hover:brightness-110 text-[#F5D061] border border-[#C59B27] font-bold text-xs transition cursor-pointer shadow-md"
          >
            합장하며 예약 확인
          </button>
        </div>
      </div>
    </div>
  )
}
