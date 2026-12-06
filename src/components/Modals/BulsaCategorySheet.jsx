import React from 'react'
import { createPortal } from 'react-dom'
import { Check, X } from 'lucide-react'
import { playMoktakSound } from '../../lib/moktakAudio'

const BULSA_CATEGORY_GROUPS = [
  {
    title: '🪷 1. 대웅전 상시 기도 및 공덕 불사 (6종)',
    badge: '상시 기도',
    items: [
      { value: '공양미·초 시주', label: '① 공양미 · 초 시주', price: '맞춤상담' },
      { value: '1년 가족 인등', label: '② 1년 가족 인등', price: '맞춤상담' },
      { value: '100일 특별기도', label: '③ 100일 특별기도', price: '맞춤상담' },
      { value: '49재 봉행', label: '④ 49재 봉행', price: '맞춤상담' },
      { value: '조상 천도재', label: '⑤ 조상 천도재', price: '맞춤상담' },
      { value: '사찰 기일제사', label: '⑥ 사찰 기일제사', price: '맞춤상담' },
      { value: '기타 특별기도 상담', label: '⑦ 기타 특별기도 및 맞춤 불사 상담', price: '맞춤상담' },
    ],
  },
  {
    title: '🏛️ 2. 영구 위패 봉안 불사',
    badge: '영구 봉안',
    items: [
      { value: '생전예수재(황금위패)', label: '① 생전예수재 황금빛 위패 (살아계신 분)', price: '맞춤상담' },
      { value: '조상영구위패(흑색)', label: '② 조상 영가 품격 흑색 영구위패', price: '맞춤상담' },
    ],
  },
  {
    title: '🌈 3. 무지개다리 반려동물 천도 · 추모 위패',
    badge: '반려동물 기도',
    items: [
      { value: '반려동물 49재·천도재', label: '① 반려동물 49재 · 천도재', price: '맞춤상담' },
      { value: '반려동물 영구 추모 위패', label: '② 반려동물 영구 추모 위패', price: '맞춤상담' },
      { value: '반려동물 무병장수 기도·인등', label: '③ 반려동물 무병장수 기도 · 인등', price: '맞춤상담' },
    ],
  },
]

export default function BulsaCategorySheet({
  isOpen,
  wishCategory,
  onSelectCategory,
  onClose,
}) {
  if (!isOpen) return null

  return createPortal(
    <div
      className="fixed inset-0 z-[70] bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full sm:max-w-lg bg-[#FAF8F5] text-[#1B1815] rounded-t-3xl sm:rounded-3xl shadow-2xl border-t-2 sm:border-2 border-[#D4AF37] max-h-[85vh] sm:max-h-[80vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
        {/* 모바일 상단 바 핸들 */}
        <div className="w-12 h-1 bg-[#DDD4C4] rounded-full mx-auto mt-2.5 mb-1 sm:hidden shrink-0" />

        {/* 헤더 */}
        <div className="bg-[#1B1815] text-[#FAF8F5] px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between border-b-2 border-[#D4AF37] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#F5D061] to-[#C59B27] text-[#1B1815] flex items-center justify-center font-bold text-sm shadow shrink-0">
              🪷
            </div>
            <div>
              <h3 className="font-serif-kr text-base font-bold text-[#F5D061]">
                기도 · 위패 · 불사 종목 선택
              </h3>
              <p className="text-[11px] text-[#D6CEC2]">
                동참하실 종목을 터치하여 선택해 주세요
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#FAF8F5] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 종목 리스트 (스크롤) */}
        <div className="p-3.5 sm:p-5 overflow-y-auto space-y-4">
          {BULSA_CATEGORY_GROUPS.map((group, gIdx) => (
            <div key={gIdx} className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <span className="font-serif-kr font-bold text-xs text-[#8A6510]">
                  {group.title}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FAF0D5] text-[#8A6510] border border-[#E5D399]">
                  {group.badge}
                </span>
              </div>

              <div className="space-y-1.5">
                {group.items.map((item) => {
                  const isSelected = wishCategory === item.value
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        playMoktakSound()
                        onSelectCategory(item.value)
                        onClose()
                      }}
                      className={`w-full p-3 rounded-2xl text-left flex items-center justify-between transition cursor-pointer border ${
                        isSelected
                          ? 'bg-[#FAF3DF] border-2 border-[#C59B27] text-[#8A6510] shadow-xs'
                          : 'bg-white hover:bg-[#F8F4EC] border-[#E8DEC8] text-[#231F1C]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 pr-2">
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                          isSelected
                            ? 'border-[#C59B27] bg-[#C59B27] text-white'
                            : 'border-[#DDD4C4] bg-stone-50'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className={`text-xs sm:text-[13px] truncate ${isSelected ? 'font-bold' : 'font-medium'}`}>
                          {item.label}
                        </span>
                      </div>
                      <span className={`text-[11px] font-mono shrink-0 px-2 py-0.5 rounded-md ${
                        isSelected
                          ? 'bg-[#8A6510] text-[#FAF8F5] font-bold'
                          : 'bg-[#F3EFE6] text-[#7A6B56] font-semibold'
                      }`}>
                        {item.price}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {/* 하단 닫기 */}
        <div className="p-3 bg-white border-t border-[#EAE2D3] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-[#555] font-bold text-xs transition cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
