import React from 'react'
import { Megaphone, X } from 'lucide-react'
import { playMoktakSound } from '../../lib/moktakAudio'

export function NoticeDetailModal({ isOpen, notice, onClose }) {
  if (!isOpen || !notice) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-fadeIn">
      <div className="w-full max-w-[440px] max-h-[90vh] bg-[#FAF6EE] text-[#241E17] rounded-3xl shadow-2xl border-2 border-[#D4AF37] flex flex-col overflow-hidden relative">
        {/* 모달 상단 헤더 */}
        <div className="bg-gradient-to-r from-[#241E17] via-[#2E2419] to-[#241E17] text-white px-5 py-3.5 flex items-center justify-between border-b border-[#C59B27]/40 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#F5D061] animate-ping shrink-0" />
            <span className="font-serif-kr text-xs font-bold text-[#F5D061] tracking-wider whitespace-nowrap">
              제주 소원사 도량 소식
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition"
            title="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 본문 스크롤 영역 */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {/* 카테고리 배지 + 날짜 */}
          <div className="flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full bg-[#EFE3C3] text-[#7A5B0B] border border-[#D5C59B] text-xs font-bold">
              {notice.badge || notice.category}
            </span>
            <span className="text-xs text-[#8A7D6B] font-mono">
              {notice.date}
            </span>
          </div>

          {/* 공지 제목 */}
          <h2 className="font-serif-kr text-lg sm:text-xl font-extrabold text-[#1F1912] leading-snug break-keep">
            {notice.title}
          </h2>

          {/* 요약 박스 (있을 시) */}
          {notice.summary && (
            <div className="p-3.5 rounded-2xl bg-[#F0EAE1] border border-[#DDD3C1] text-xs text-[#574C3D] leading-relaxed break-keep font-medium">
              💡 {notice.summary}
            </div>
          )}

          {/* 본문 내용 (한지 느낌의 여백과 줄글) */}
          <div className="text-xs sm:text-sm text-[#383026] leading-relaxed space-y-2.5 whitespace-pre-line break-keep font-sans">
            {notice.content}
          </div>
        </div>

        {/* 모달 하단 액션 버튼 바 */}
        <div className="p-4 bg-[#F2ECE1] border-t border-[#DDD3C1] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#2A231D] to-[#1E1813] hover:from-[#383028] hover:to-[#2A231D] text-[#F5D061] border border-[#C59B27]/40 font-bold text-xs shadow-md transition active:scale-95 cursor-pointer flex items-center justify-center gap-1"
          >
            <span>확인 및 닫기</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export function NoticeListModal({ isOpen, notices, onClose, onSelectNotice }) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-fadeIn">
      <div className="w-full max-w-[440px] max-h-[85vh] bg-[#FAF6EE] text-[#241E17] rounded-3xl shadow-2xl border-2 border-[#D4AF37] flex flex-col overflow-hidden relative">
        {/* 상단 헤더 */}
        <div className="bg-gradient-to-r from-[#241E17] via-[#2E2419] to-[#241E17] text-white px-5 py-3.5 flex items-center justify-between border-b border-[#C59B27]/40 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Megaphone className="w-4 h-4 text-[#F5D061] shrink-0" />
            <span className="font-serif-kr text-sm font-bold text-[#F5D061]">
              제주 소원사 도량 소식 목록
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition"
            title="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 공지 목록 */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 divide-y divide-[#E6DEC8]">
          {notices.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                playMoktakSound()
                onSelectNotice(n)
              }}
              className="pt-2.5 first:pt-0 cursor-pointer group"
            >
              <div className="p-3 rounded-2xl bg-white hover:bg-[#FFF9EE] border border-[#DDD3C1] transition shadow-sm">
                <div className="flex items-center justify-between gap-1.5 mb-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-[#FAF3DF] text-[#7A5B0B] border border-[#E5D399] text-[10.5px] font-bold">
                    {n.badge || n.category}
                  </span>
                  <span className="text-[10.5px] text-[#8A7D6B] font-mono">
                    {n.date}
                  </span>
                </div>
                <h3 className="font-serif-kr text-xs sm:text-sm font-bold text-[#231F1C] group-hover:text-[#9A7418] transition line-clamp-2">
                  {n.title}
                </h3>
                {n.summary && (
                  <p className="text-[11px] text-[#6E655C] mt-1 line-clamp-2 leading-relaxed">
                    {n.summary}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* 하단 닫기 */}
        <div className="p-3 bg-[#F2ECE1] border-t border-[#DDD3C1] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-white hover:bg-[#FAF8F5] text-[#5C5042] border border-[#DDD3C1] font-bold text-xs transition"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  )
}
