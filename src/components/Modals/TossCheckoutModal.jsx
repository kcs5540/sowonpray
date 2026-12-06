import React from 'react'
import { X } from 'lucide-react'

export default function TossCheckoutModal({
  isOpen,
  onClose,
  wishCategory,
  wishName,
  customPayAmount,
  tossPayMethod,
  setTossPayMethod,
  tossSelectedEasyPay,
  setTossSelectedEasyPay,
  tossInstallment,
  setTossInstallment,
  tossBank,
  setTossBank,
  tossAgreed,
  setTossAgreed,
  onConfirmPayment,
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-[440px] bg-white text-[#191F28] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col font-sans">
        {/* 상단 토스페이먼츠 헤더 */}
        <div className="px-5 py-4 bg-[#F9FAFB] border-b border-[#E5E8EB] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#3182F6] text-white text-[11px] font-extrabold">toss payments</span>
            <span className="text-xs font-bold text-[#4E5968]">안전결제 (테스트 체험)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#8B95A1] hover:text-[#191F28] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 주문 요약 */}
        <div className="px-5 py-3.5 bg-[#F2F4F6] flex items-center justify-between border-b border-[#E5E8EB]">
          <div className="min-w-0">
            <div className="text-[11px] text-[#6B7684] font-semibold">제주 소원사</div>
            <div className="text-sm font-extrabold text-[#191F28] truncate">
              {wishCategory || '대웅전 1년 인등(가족등)'} ({wishName || '홍길동 불자'})
            </div>
          </div>
          <div className="text-right shrink-0 ml-3">
            <div className="text-base font-black text-[#3182F6] font-mono">
              {Number(customPayAmount || 100000).toLocaleString()}원
            </div>
          </div>
        </div>

        {/* 결제 수단 탭 전환 */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-3 gap-1.5 bg-[#F2F4F6] p-1 rounded-xl text-xs font-bold">
            {['카드', '계좌이체', '가상계좌'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setTossPayMethod(m)}
                className={`py-2 rounded-lg transition cursor-pointer ${
                  tossPayMethod === m ? 'bg-white text-[#191F28] shadow-sm font-extrabold' : 'text-[#6B7684]'
                }`}
              >
                {m === '카드' ? '카드 · 간편결제' : m === '계좌이체' ? '실시간 계좌이체' : '가상계좌(무통장)'}
              </button>
            ))}
          </div>

          {tossPayMethod === '카드' ? (
            <>
              {/* 1) 간편결제 선택 */}
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold text-[#333D4B]">⚡ 원터치 간편결제</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { id: '카카오페이', badge: 'KAKAO', bg: 'bg-[#FEE500] text-[#191919]' },
                    { id: '토스페이', badge: 'toss pay', bg: 'bg-[#0064FF] text-white' },
                    { id: '네이버페이', badge: 'N Pay', bg: 'bg-[#03C75A] text-white' },
                    { id: '삼성페이', badge: 'SAMSUNG Pay', bg: 'bg-[#1428A0] text-white' },
                  ].map((ep) => (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => setTossSelectedEasyPay(ep.id)}
                      className={`p-2.5 rounded-xl border-2 flex items-center justify-between font-bold transition cursor-pointer ${
                        tossSelectedEasyPay === ep.id
                          ? 'border-[#3182F6] bg-[#E8F3FF]/50'
                          : 'border-[#E5E8EB] bg-white hover:bg-gray-50'
                      }`}
                    >
                      <span>{ep.id}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-extrabold ${ep.bg}`}>{ep.badge}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2) 일반 신용·체크카드 선택 */}
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold text-[#333D4B]">💳 일반 신용 · 체크카드</div>
                <div className="grid grid-cols-4 gap-1.5 text-xs">
                  {['NH농협카드', 'KB국민카드', '신한카드', '삼성카드', '현대카드', '롯데카드', '하나카드', '우리·BC카드'].map((card) => (
                    <button
                      key={card}
                      type="button"
                      onClick={() => setTossSelectedEasyPay(card)}
                      className={`py-2.5 px-1 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        tossSelectedEasyPay === card
                          ? 'border-2 border-[#3182F6] bg-[#E8F3FF] text-[#1B64DA] font-extrabold'
                          : 'border-[#E5E8EB] bg-white text-[#4E5968] hover:bg-gray-50'
                      }`}
                    >
                      {card.replace('카드', '')}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3) 할부 개월 선택 (5만원 이상일 때 활성화) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-[#333D4B]">할부 기간 선택</span>
                  <span className="text-[11px] text-[#3182F6] font-bold">5만원 이상 무이자 할부 지원</span>
                </div>
                <select
                  value={tossInstallment}
                  onChange={(e) => setTossInstallment(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[#D1D6DB] text-xs font-bold text-[#191F28] focus:outline-none focus:border-[#3182F6]"
                >
                  <option value="일시불">일시불</option>
                  <option value="2개월 (무이자)">2개월 (무이자)</option>
                  <option value="3개월 (무이자)">3개월 (무이자)</option>
                  <option value="6개월 (무이자)">6개월 (무이자)</option>
                  <option value="12개월 할부">12개월 할부</option>
                </select>
              </div>
            </>
          ) : (
            /* 실시간 계좌이체 / 가상계좌 은행 선택 */
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-[#333D4B]">
                {tossPayMethod === '계좌이체' ? '출금하실 은행을 선택해 주세요' : '입금받으실 가상계좌 은행을 선택해 주세요'}
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {['NH농협은행', 'KB국민은행', '신한은행', '우리은행', '하나은행', 'IBK기업은행', '제주은행', '우체국', '새마을금고'].map((bk) => (
                  <button
                    key={bk}
                    type="button"
                    onClick={() => setTossBank(bk)}
                    className={`py-2.5 px-2 rounded-xl border font-bold transition cursor-pointer ${
                      tossBank === bk
                        ? 'border-2 border-[#3182F6] bg-[#E8F3FF] text-[#1B64DA] font-extrabold'
                        : 'border-[#E5E8EB] bg-white text-[#4E5968]'
                    }`}
                  >
                    {bk}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 약관 동의 */}
          <label className="flex items-center gap-2 pt-2 border-t border-[#E5E8EB] text-xs text-[#4E5968] cursor-pointer">
            <input
              type="checkbox"
              checked={tossAgreed}
              onChange={(e) => setTossAgreed(e.target.checked)}
              className="w-4 h-4 accent-[#3182F6]"
            />
            <span className="font-semibold">[필수] 전자금융거래 이용약관 및 결제 진행 동의</span>
          </label>
        </div>

        {/* 하단 결제 실행 버튼 */}
        <div className="p-4 bg-white border-t border-[#E5E8EB]">
          <button
            type="button"
            disabled={!tossAgreed}
            onClick={onConfirmPayment}
            className="w-full py-3.5 rounded-2xl bg-[#3182F6] hover:bg-[#1B64DA] disabled:bg-gray-300 text-white font-extrabold text-sm shadow-lg transition cursor-pointer"
          >
            {Number(customPayAmount || 100000).toLocaleString()}원 {tossPayMethod === '카드' ? `${tossSelectedEasyPay} (${tossInstallment})` : `${tossBank} ${tossPayMethod}`} 결제하기
          </button>
        </div>
      </div>
    </div>
  )
}
