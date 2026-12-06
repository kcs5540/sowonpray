import React from 'react'

// 하단 네비게이션용 제주 소원사 공식 황금 연꽃 심볼
export function LotusNavIcon({ className = 'w-5 h-5' }) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="currentColor">
      <path d="M20 5C20 5 15 14.5 15 21C15 23.8 17.2 26 20 26C22.8 26 25 23.8 25 21C25 14.5 20 5 20 5Z" opacity="0.95" />
      <path d="M14 12C14 12 7.5 18.5 7.5 23C7.5 26.2 10.2 28 13.2 28C16.2 28 17.8 25.5 17.8 24C17.8 18.5 14 12 14 12Z" opacity="0.82" />
      <path d="M26 12C26 12 32.5 18.5 32.5 23C32.5 26.2 29.8 28 26.8 28C23.8 28 22.2 25.5 22.2 24C22.2 18.5 26 12 26 12Z" opacity="0.82" />
      <path d="M6.5 22.5C6.5 22.5 2.5 26 2.5 29C2.5 31.2 4.5 33 7.8 33C11.8 33 14.8 29.8 14.8 28C14.8 25.2 6.5 22.5 6.5 22.5Z" opacity="0.65" />
      <path d="M33.5 22.5C33.5 22.5 37.5 26 37.5 29C37.5 31.2 35.5 33 32.2 33C28.2 33 25.2 29.8 25.2 28C25.2 25.2 33.5 22.5 33.5 22.5Z" opacity="0.65" />
      <path d="M11.5 32C15.2 34.8 24.8 34.8 28.5 32C26.5 34.8 23.5 35.8 20 35.8C16.5 35.8 13.5 34.8 11.5 32Z" />
    </svg>
  )
}

// 하단 네비게이션용 제주 소원사 대웅전 전각 심볼 (전통 사찰 기와 처마 곡선 + 법당 기둥 + 기단)
export function SanctuaryNavIcon({ className = 'w-5 h-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9.5C6.5 8 9.5 7 12 7C14.5 7 17.5 8 21 9.5" />
      <path d="M12 3.8V7" />
      <path d="M5 9.5L6.5 13H17.5L19 9.5" />
      <path d="M7.5 13V19" />
      <path d="M16.5 13V19" />
      <path d="M12 13V19" />
      <path d="M3 19H21" />
      <path d="M5 21H19" />
    </svg>
  )
}
