import React, { useState } from 'react'
import {
  Flame,
  Sparkles,
  RefreshCw,
  ChevronDown,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  ShieldCheck,
} from 'lucide-react'
import { supabase, computeZodiacAndGanji } from '../../lib/supabase'

// 개인정보 안심 마스킹 (외부 노출 시 '이우제' -> '이*제', '오다혜 (대상: 박형목)' -> '오*혜 (대상: 박*목)')
function maskPrivacyName(rawName) {
  if (!rawName || typeof rawName !== 'string') return '불자님'

  const trimmed = rawName.trim()

  // 괄호가 포함된 경우 (예: "오다혜 (대상: 박형목)" 또는 "김철수 (보현행)")
  const bracketMatch = trimmed.match(/^(.*?)\s*(\((.*?)\))$/)
  if (bracketMatch) {
    const mainPart = bracketMatch[1].trim()
    const innerContent = bracketMatch[3].trim()

    // 괄호 안에 "대상: 박형목" 패턴이 있는 경우
    const targetMatch = innerContent.match(/^(대상\s*:\s*)(.*)$/)
    if (targetMatch) {
      const prefix = targetMatch[1]
      const targetName = targetMatch[2].trim()
      return `${maskSingleWord(mainPart)} (${prefix}${maskSingleWord(targetName)})`
    }

    // 일반 법명 등의 괄호 ("김철수 (보현행)") -> 이름 마스킹 + 법명 보존
    return `${maskSingleWord(mainPart)} (${innerContent})`
  }

  return maskSingleWord(trimmed)
}

function maskSingleWord(str) {
  if (!str) return ''
  const len = str.length
  if (len <= 1) return str
  if (len === 2) {
    return str[0] + '*'
  }
  if (len === 3) {
    return str[0] + '*' + str[2]
  }
  if (len === 4) {
    return str[0] + '**' + str[3]
  }
  const midCount = len - 2
  return str[0] + '*'.repeat(midCount) + str[len - 1]
}

// 대상 표기 제거 (예: '김철수 (보현행) (대상: 딸 김나현)' -> '김철수 (보현행)')
function stripTargetFromName(rawName) {
  if (!rawName || typeof rawName !== 'string') return ''
  return rawName.replace(/\s*\((?:기원)?대상\s*:[^)]*\)/gi, '').trim()
}

// 생년월일 자동 하이픈(Auto-hyphen) 포맷터 (예: 19700101 -> 1970-01-01)
function formatBirthDateInput(val) {
  if (!val) return ''
  const clean = String(val).replace(/[^0-9]/g, '').slice(0, 8)
  if (clean.length <= 4) {
    return clean
  } else if (clean.length <= 6) {
    return `${clean.slice(0, 4)}-${clean.slice(4)}`
  } else {
    return `${clean.slice(0, 4)}-${clean.slice(4, 6)}-${clean.slice(6, 8)}`
  }
}

export default function LanternTab({
  isLanternLit,
  lanternData,
  wishName,
  setWishName,
  wishPhone,
  setWishPhone,
  wishCategory,
  setWishCategory,
  wishTarget,
  setWishTarget,
  wishAddress = '',
  setWishAddress,
  wishText,
  setWishText,
  wishBirthDate,
  setWishBirthDate,
  wishLunarSolar = '음력',
  setWishLunarSolar,
  wishBeforeIpchun = null,
  setWishBeforeIpchun,
  currentUser,
  prayers,
  handlePrayerSubmit,
  handleSelectWishCategory,
  playMoktakSound,
  setActiveTab,
  showAllRecentLanterns,
  setShowAllRecentLanterns,
  getSasiDisplayInfo,
  formatPrayerDate,
  handleLanternClick,
  isLanternExpired,
  userLanternStats,
  PRAYER_CATEGORY_TEMPLATES,
  showToast,
  referralCode,
}) {
  // 🪷 AI 사주 간지 단일 진실 공급원(Single Source of Truth) 연산
  const [showLanternGuide, setShowLanternGuide] = useState(false)
  const [visiblePrayerCount, setVisiblePrayerCount] = useState(5)
  // 1) 로그인 회원의 생년월일이 DB에 이미 있으면 -> DB 생년월일 & 양력/음력 기준 고정
  // 2) 로그인 회원인데 DB에 생년월일이 없거나 비회원이면 -> 입력창(wishBirthDate, wishLunarSolar) 실시간 반영
  const hasDbBirth = Boolean(currentUser?.birth_date && String(currentUser.birth_date).trim())
  const activeLunarSolar = hasDbBirth
    ? (currentUser.lunar_solar || '음력')
    : (wishLunarSolar || (isLanternLit ? (lanternData?.lunar_solar || '음력') : '음력'))
  const currentBirthSource = hasDbBirth
    ? currentUser.birth_date
    : ((wishBirthDate && String(wishBirthDate).trim()) || (isLanternLit ? lanternData?.birth_date : '') || '')
  const liveGanjiInfo = computeZodiacAndGanji(currentBirthSource, activeLunarSolar, wishBeforeIpchun)

  // 소원등 켜진 상태에서 가족·지인에게 카카오톡 축원 카드 공유
  const handleShareLitLantern = () => {
    if (playMoktakSound) playMoktakSound();
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(20);
    }

    const kakaoKey = import.meta.env.VITE_KAKAO_JS_KEY || '6e9a618a3862f884e3eece4bb6550922';
    const code = currentUser?.code || referralCode || '33065540';
    const origin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'https://sowonpray.vercel.app';
    const shareUrl = origin + '/?ref=' + code + '&tab=lantern';
    const altarImageUrl = 'https://sowonpray.vercel.app/images/sowonsa_night_lanterns.jpg?v=1';

    const believerName = stripTargetFromName(lanternData?.believer_name || (typeof wishName === 'string' && wishName.trim()) || currentUser?.name || '불자');
    const categoryName = lanternData?.wish_category || wishCategory || '가족건강';
    const streakDays = userLanternStats?.streak || 1;
    const totalCount = userLanternStats?.totalCount || 1;

    const shareTitle = '🪔 제주 소원사 소원성취 축원';
    const shareDesc = '소원등을 밝히고, 스님의 정성 어린 축원과 복을 받아가세요! ✨';

    // 1) 카카오톡 공식 JavaScript SDK 피드 카드 전송
    if (typeof window !== 'undefined' && window.Kakao) {
      try {
        if (!window.Kakao.isInitialized()) {
          window.Kakao.init(kakaoKey);
        }
        if (window.Kakao.isInitialized() && window.Kakao.Share) {
          window.Kakao.Share.sendDefault({
            objectType: 'feed',
            content: {
              title: shareTitle,
              description: shareDesc,
              imageUrl: altarImageUrl,
              imageWidth: 1024,
              imageHeight: 693,
              link: {
                mobileWebUrl: shareUrl,
                webUrl: shareUrl,
              },
            },
            buttons: [
              {
                title: '🪔 내 소원등 켜기',
                link: {
                  mobileWebUrl: shareUrl,
                  webUrl: shareUrl,
                },
              },
            ],
          });
          return;
        }
      } catch (err) {
        console.warn('Kakao share fallback:', err);
      }
    }

    // 2) Web Share API (모바일 네이티브 공유)
    const nativeShareText = '🪔 제주 소원사 소원성취 축원\n\n소원등을 밝히고, 스님의 정성 어린 축원과 복을 받아가세요! ✨\n\n👉 내 소원등 켜기:\n' + shareUrl;

    if (navigator.share) {
      navigator.share({
        title: shareTitle,
        text: nativeShareText,
        url: shareUrl,
      }).catch((err) => {
        if (err.name !== 'AbortError') {
          copyToClipboardFallback(nativeShareText);
        }
      });
      return;
    }

    // 3) 클립보드 복사 fallback
    copyToClipboardFallback(nativeShareText);
  };

  const copyToClipboardFallback = (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (typeof showToast === 'function') {
          showToast('📋 소원등 축원 안내 문구가 복사되었습니다. 카카오톡에 붙여넣어 공유하세요!');
        } else {
          alert('소원등 축원 안내 문구가 복사되었습니다. 카카오톡에 붙여넣어 공유하세요!');
        }
      }).catch(() => {
        if (typeof showToast === 'function') {
          showToast('주소 복사에 실패했습니다. 브라우저 설정을 확인해주세요.');
        }
      });
    }
  };
  return (
﻿          <main className="flex-1 flex flex-col gap-4 px-2 py-3.5">
            {/* 인터랙티브 3D 광명 연등 (제주 소원사 야간 연등 도량 은은한 배경 적용) */}
            <div id="lantern-top-view" className="rounded-2xl bg-[#16120E] text-white p-6 text-center relative overflow-hidden border border-[#C59B27]/40 shadow-xl scroll-mt-20">
              <img
                src="/images/sowonsa_night_lanterns.jpg"
                alt=""
                aria-hidden="true"
                className={`absolute inset-x-0 top-[48%] -translate-y-1/2 w-full h-auto scale-[1.75] origin-center pointer-events-none select-none transition-all duration-700 ${
                  isLanternLit ? 'opacity-60 brightness-110' : 'opacity-30'
                }`}
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-[#16120E]/90 via-[#16120E]/25 to-[#16120E]/90 pointer-events-none"
              />
              <div className="relative z-10">
                <div className="flex items-center justify-center gap-1.5 text-sm text-[#F5D061] font-semibold mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                <span>제주 소원사 대웅전 실시간 연동</span>
              </div>
              {isLanternLit ? (
                <>
                  <h1 className="font-serif-kr text-xl sm:text-2xl font-bold mb-2 leading-snug">
                    <span className="text-[#F5D061] block sm:inline">대웅전 부처님 전에 </span>
                    <span className="block sm:inline">소원등이 켜져 있습니다</span>
                  </h1>
                  <div className="flex items-center justify-center mb-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#F5D061]/15 border border-[#F5D061]/35 text-[13px] sm:text-sm font-semibold text-[#FFE58A] shadow-xs">
                      <span>🙏</span>
                      <span>매일 오전 10시 사시예불 축원 (11시 회향)</span>
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <h1 className="font-serif-kr text-xl sm:text-2xl font-bold mb-2 leading-snug">
                    <span className="block sm:inline">소원등 켜고, </span>
                    <span className="block sm:inline">간절한 소원을 올려보세요</span>
                  </h1>
                  <p className="text-sm text-[#D6CEC2] max-w-xs mx-auto leading-relaxed mb-4 break-keep">
                    정성으로 발원문을 올리시면 대웅전에 소원등이 밝혀지고 매일 오전 10시 사시예불(11시 회향)에서 축원해 드립니다.
                  </p>
                </>
              )}

              {/* 연등 그래픽 + 하단 제주 소원사 축원 명패 (생동감 넘치는 둥실둥실 부유 모션) */}
              <div
                className={`my-4 flex flex-col items-center transition-transform duration-700 ${
                  isLanternLit ? 'lantern-floating-unit' : 'opacity-90'
                }`}
              >
                <button
                  type="button"
                  onClick={handleLanternClick}
                  className={`w-36 h-36 rounded-full flex flex-col items-center justify-center transition-all duration-700 border-2 cursor-pointer ${
                    isLanternLit
                      ? 'bg-gradient-to-b from-[#FFE27A] via-[#F2A922] to-[#B86B09] border-[#FFF3B8] lantern-active shadow-[0_0_35px_rgba(245,208,97,0.6)]'
                      : isLanternExpired
                      ? 'bg-[#241E18] border-[#9E7A32] opacity-80 hover:border-[#D4AF37]'
                      : 'bg-[#1F1914] border-[#4A3D2F] opacity-85 hover:border-[#C59B27]/60'
                  }`}
                  title={isLanternLit ? '오늘 소원등 정진 진행중' : '발원문 접수하고 1일 소원등 밝히기'}
                >
                  {isLanternLit ? (
                    <div className="relative flex items-center justify-center flame-flicker py-1">
                      {/* 외곽 앰버 골드 따뜻한 광배 후광 */}
                      <div className="absolute w-24 h-24 bg-gradient-to-t from-[#FF7A00]/40 via-[#FFB703]/35 to-transparent rounded-full blur-xl pointer-events-none -translate-y-2" />
                      
                      {/* 진짜 사찰 촛불처럼 생동감 넘치는 입체 불꽃 SVG (외곽 주황 불꽃 + 내부 백금 고열 심지 불꽃) */}
                      <svg
                        viewBox="0 0 24 24"
                        className="w-20 h-20 relative z-10 transition-transform duration-500"
                        style={{ filter: 'drop-shadow(0 0 18px rgba(255, 200, 60, 0.95)) drop-shadow(0 -6px 20px rgba(255, 90, 10, 0.8))' }}
                      >
                        <defs>
                          <radialGradient id="outerFlameGrad" cx="50%" cy="75%" r="65%">
                            <stop offset="0%" stopColor="#FFFFFF" />
                            <stop offset="25%" stopColor="#FFF275" />
                            <stop offset="60%" stopColor="#FF8500" />
                            <stop offset="100%" stopColor="#D9381E" />
                          </radialGradient>
                          <radialGradient id="innerCoreGrad" cx="50%" cy="80%" r="50%">
                            <stop offset="0%" stopColor="#FFFFFF" />
                            <stop offset="45%" stopColor="#FFFBE6" />
                            <stop offset="85%" stopColor="#FFDE59" />
                            <stop offset="100%" stopColor="#FFAA00" />
                          </radialGradient>
                        </defs>
                        {/* 1. 외곽 주황-황금 불꽃 */}
                        <path
                          d="M8.5 14.5A3.5 3.5 0 0 0 12 18a3.5 3.5 0 0 0 3.5-3.5c0-2-1.5-3.5-2-4.5-.5 1-1.5 1.5-2 1.5s-1.5-1-1.5-2.5c0-.8.4-1.6 1-2.2C9.5 8 8.5 10 8.5 11.5c0 .3 0 .7.1 1-.7.4-1.1 1.2-1.1 2z"
                          fill="url(#outerFlameGrad)"
                          stroke="#FFC043"
                          strokeWidth="0.3"
                          transform="scale(1.2) translate(-2, -2)"
                        />
                        {/* 2. 내부 촛불 백색 고열 심지 코어 */}
                        <path
                          d="M10.2 14.8c.2 1.5 1 2.2 1.8 2.2s1.6-.7 1.8-2.2c0-1.1-.9-2.1-1.3-2.7-.4.6-1.1 1.6-1.3 2.7z"
                          fill="url(#innerCoreGrad)"
                          transform="scale(1.2) translate(-2, -2)"
                        />
                      </svg>
                    </div>
                  ) : (
                    <>
                      <Flame
                        className={`w-14 h-14 transition-transform duration-500 ${
                          isLanternExpired
                            ? 'text-[#A8883B] opacity-70'
                            : 'text-[#7A6B59]'
                        }`}
                      />
                      <span
                        className={`mt-1.5 font-serif-kr font-bold text-sm ${
                          isLanternExpired
                            ? 'text-[#D4AF37]'
                            : 'text-[#C2B8AB]'
                        }`}
                      >
                        {isLanternExpired
                          ? '오늘 회향 · 다시 밝히기'
                          : '터치하여 소원등 밝히기'}
                      </span>
                    </>
                  )}
                </button>

                {/* 연등 아래 매달린 제주 소원사 황금 축원 명패 */}
                <div className="w-0.5 h-4 bg-[#D4AF37]" />
                <div
                  className={`px-5 py-2.5 rounded-xl bg-gradient-to-b text-center min-w-[230px] max-w-[300px] transition-all shadow-lg border-2 ${
                    isLanternLit
                      ? 'from-[#3A2D18] to-[#1F170C] border-[#F5D061] shadow-[0_0_20px_rgba(245,208,97,0.25)]'
                      : 'from-[#241E18] to-[#16120E] border-[#6E5D46]'
                  }`}
                >
                  <div className="text-xs text-[#F5D061] font-bold tracking-widest border-b border-[#D4AF37]/30 pb-1 mb-1.5 whitespace-nowrap">
                    卍 제주 소원사 대웅전 축원 명패
                  </div>
                  {/* 만세력 사주 간지 실시간 자동 표기 뱃지 (양력/음력 명시) */}
                  {liveGanjiInfo.ganji ? (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 mb-1.5 rounded-full bg-gradient-to-r from-[#D4AF37]/25 to-[#F5D061]/25 text-[#FFE899] border border-[#F5D061]/50 text-[13px] font-bold shadow-xs animate-fadeIn">
                      <Sparkles className="w-3 h-3 text-[#F5D061]" />
                      <span>{liveGanjiInfo.ganji} ({liveGanjiInfo.animal}) · {activeLunarSolar}</span>
                    </div>
                  ) : isLanternLit ? (
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById('lantern-birth-input')
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
                          setTimeout(() => el.focus(), 300)
                        } else {
                          const formEl = document.getElementById('lantern-prayer-form')
                          if (formEl) formEl.scrollIntoView({ behavior: 'smooth' })
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 mb-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FFE899] border border-[#D4AF37]/50 text-xs font-semibold cursor-pointer transition active:scale-95"
                      title="아래 생년월일 입력란으로 바로 이동합니다"
                    >
                      <Sparkles className="w-3 h-3 text-[#F5D061]" />
                      <span>사주간지(생년) 등록하기 ✎</span>
                    </button>
                  ) : null}
                  <div className="font-serif-kr text-xl sm:text-xl font-bold text-white tracking-wide my-0.5">
                    {isLanternLit
                      ? `${stripTargetFromName(lanternData?.believer_name)} 불자님`
                      : wishName.trim()
                      ? `${stripTargetFromName(wishName.trim())} 불자님`
                      : currentUser?.name
                      ? `${stripTargetFromName(currentUser.name)} 불자님`
                      : '소원성취 발원 대기'}
                  </div>
                  {/* 축원 대상이 있는 경우 명패에 기원 대상 표기 */}
                  {((isLanternLit && lanternData?.wish_target && lanternData.wish_target !== '본인') ||
                    (!isLanternLit && wishTarget.trim() && wishTarget.trim() !== '본인')) && (
                    <div className="text-[13px] text-[#F5E6BE] mt-0.5 font-medium">
                      (기원 대상: {isLanternLit ? lanternData.wish_target : wishTarget.trim()})
                    </div>
                  )}
                  {currentUser?.address && (
                    <div className="text-xs text-[#C8C0B7] mt-0.5 truncate max-w-[200px] mx-auto">
                      {currentUser.address}
                    </div>
                  )}
                  <div className="text-base sm:text-lg mt-1 font-bold flex items-center justify-center gap-1.5">
                    <span className={isLanternLit ? 'text-[#F5D061]' : 'text-[#A89C8A]'}>
                      [{isLanternLit ? lanternData?.wish_category : wishCategory}]
                    </span>
                    {!isLanternLit && (
                      <span className="px-2 py-0.5 rounded bg-white/10 text-[#C2B8AB] text-sm font-normal">
                        매일 무료 사시예불 축원
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* 하단 상태별 맞춤 안내 및 빠른 동작 버튼 */}
              <div className="mt-3">
                {isLanternLit ? (
                  <>
                  <div className="bg-[#FAF3DF]/10 border border-[#F5D061]/35 rounded-xl p-3 text-sm text-[#FAF8F5] leading-relaxed break-keep text-center">
                    <div className="flex items-center justify-center mb-1.5">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5D061]/20 text-[#F5D061] border border-[#F5D061]/40 text-sm font-extrabold whitespace-nowrap shadow-xs">
                        🪔 누적 {userLanternStats.totalCount}회 점등 · 🔥 {userLanternStats.streak}일 연속 정진
                      </span>
                    </div>
                    <p className="text-sm text-[#FAF8F5] text-center font-medium">
                      내일 11시 사시예불 회향 후 다시 등불을 밝히세요.
                    </p>
                  </div>

                  {/* 카카오톡으로 가족·지인에게 소원등 선물하기 버튼 */}
                  <button
                    type="button"
                    onClick={handleShareLitLantern}
                    className="w-full mt-2.5 py-3 px-4 rounded-xl bg-[#FEE500] hover:bg-[#FADA0A] active:scale-[0.98] text-[#191919] font-bold text-sm sm:text-base shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer border border-[#E6CF00]"
                  >
                    <svg viewBox="0 24 24" className="w-4 h-4 fill-[#191919] shrink-0">
                      <path d="M12 3C6.477 3 2 6.477 2 10.767c0 2.766 1.87 5.187 4.697 6.495-.205.772-.751 2.802-.86 3.235-.136.541.198.534.417.389.172-.114 2.73-1.859 3.82-2.607.625.09 1.268.138 1.926.138 5.523 0 10-3.477 10-7.767S17.523 3 12 3z" />
                    </svg>
                    <span className="whitespace-nowrap">소원등 선물하기 (카톡 공유)</span>
                  </button>
                  </>
                ) : isLanternExpired ? (
                  <button
                    type="button"
                    onClick={() => {
                      const formEl = document.getElementById('lantern-prayer-form')
                      if (formEl) formEl.scrollIntoView({ behavior: 'smooth' })
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#AA8010] text-[#1B1815] font-bold text-sm shadow hover:brightness-105 transition flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>오늘의 기도가 회향되었습니다 · 내일 새 발원으로 다시 밝히기</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const formEl = document.getElementById('lantern-prayer-form')
                      if (formEl) formEl.scrollIntoView({ behavior: 'smooth' })
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5D061]/20 text-[#F5D061] border border-[#F5D061]/40 text-sm font-bold hover:bg-[#F5D061]/30 transition"
                  >
                    <span>아래에서 소원등 신청하기</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              </div>
            </div>


            {/* 무료 소원 축원 신청 폼 (고유 id 부여로 원터치 스크롤 이동 연동) */}
            <form
              id="lantern-prayer-form"
              onSubmit={handlePrayerSubmit}
              className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-[#E6DEC8] space-y-4"
            >
              <div className="border-b border-[#EFE9DD] pb-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block text-xs font-bold text-[#9A7418]">
                      매일 오전 10시 사시예불 공동 축원 (11시 회향)
                    </span>
                    <h3 className="font-serif-kr text-lg sm:text-xl font-bold text-[#231F1C] mt-0.5 break-keep">
                      대웅전 소원등 신청
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowLanternGuide((prev) => !prev)}
                      className="text-xs px-2.5 py-1 rounded-full bg-[#FAF8F5] hover:bg-[#FAF3DF] text-[#7A6B58] font-bold border border-[#E6DEC8] transition cursor-pointer"
                    >
                      {showLanternGuide ? '안내 닫기 ▲' : 'ⓘ 소원등 안내'}
                    </button>
                  </div>
                </div>

                {/* 사찰 원력 안내 문구 (박스 없이 제목 아래 깔끔한 부제 스타일) */}
                <p className="text-[13px] sm:text-sm text-[#5A4C3A] leading-relaxed break-keep">
                  올려주신 발원은 매일{' '}
                  <strong className="text-[#8A5A00]">오전 10시 대웅전 사시예불시</strong> 부처님 전에{' '}
                  <strong className="text-[#8A5A00]">정성껏 축원</strong>해 드립니다.
                </p>

                {/* 접이식 상세 안내 (궁금한 분만 터치해서 확인) */}
                {showLanternGuide && (
                  <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E6DEC8] text-[13px] text-[#4A423A] space-y-1.5 leading-relaxed break-keep">
                    <p>• <strong className="text-[#231F1C]">무료 공동 축원:</strong> 접수하신 소원은 명부로 출력되어 매일 <strong>오전 10시 사시예불(11시 회향)</strong> 때 스님이 대웅전 부처님 전에 직접 축원해 드립니다.</p>
                    <p>• <strong className="text-[#231F1C]">안심 보호:</strong> 입력하신 연락처는 본인 축원 확인 및 공덕 적립용이며, 광고·스팸 전화는 절대 하지 않습니다.</p>
                    <p>• <strong className="text-[#231F1C]">실물 연등·정식 불사:</strong> 대웅전 1년 가족연등·인등·49재·천도재·위패봉안 등은 하단 <strong>[불사 안내]</strong> 탭에서 별도 신청하실 수 있습니다.</p>
                  </div>
                )}
              </div>

              {/* 통합 단일 발원문 입력 영역 */}
              <div className="space-y-3.5">
                {/* 1. 기원 분야 선택 콤보박스 */}
                <div>
                  <label className="block text-sm font-bold text-[#3D3630] mb-1.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <span className="w-1.5 h-3.5 rounded-full bg-[#C59B27]" />
                      <span>축원 분야 선택</span>
                      <span className="text-[#B8860B]">*</span>
                    </span>
                    <span className="text-xs font-medium text-[#8A6510]">
                      원터치 선택
                    </span>
                  </label>
                  <div className="relative">
                    <select
                      value={
                        [
                          '가내평안·만사형통',
                          '자녀축복·건강성장',
                          '소원성취·마음평안',
                          '건강발원·무병장수',
                          '사업번창·매매성취',
                          '승진발원·취업성취',
                          '학업성취·합격기원',
                          '순산발원·쾌차발원',
                          '속득귀자·속득인연',
                          '극락왕생·천도발원',
                        ].includes(wishCategory)
                          ? wishCategory
                          : '가내평안·만사형통'
                      }
                      onChange={(e) => {
                        playMoktakSound()
                        handleSelectWishCategory(e.target.value)
                      }}
                      className="w-full appearance-none pl-3.5 pr-10 py-3 rounded-xl bg-[#FAF8F5] border-2 border-[#C59B27] text-sm sm:text-base font-bold text-[#231F1C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C59B27]/40 shadow-sm cursor-pointer transition"
                    >
                      <option value="가내평안·만사형통">🙏 1. 가내평안 · 만사형통</option>
                      <option value="자녀축복·건강성장">👶 2. 자녀축복 · 건강성장</option>
                      <option value="소원성취·마음평안">🪷 3. 소원성취 · 마음평안</option>
                      <option value="건강발원·무병장수">💪 4. 건강발원 · 무병장수</option>
                      <option value="사업번창·매매성취">💼 5. 사업번창 · 매매성취</option>
                      <option value="승진발원·취업성취">📈 6. 승진발원 · 취업성취</option>
                      <option value="학업성취·합격기원">🎓 7. 학업성취 · 합격기원</option>
                      <option value="순산발원·쾌차발원">🌿 8. 순산발원 · 쾌차발원</option>
                      <option value="속득귀자·속득인연">💞 9. 속득귀자 · 속득인연</option>
                      <option value="극락왕생·천도발원">🕯️ 10. 극락왕생 · 천도발원</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-[#9A7418]">
                      <ChevronDown className="w-5 h-5 text-[#9A7418]" />
                    </div>
                  </div>
                </div>

                {/* 2. 성함 & 연락처 (2열) + 생년월일(사주간지) 전용 넓이 행 (숫자 잘림 방지) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
                  <div>
                    <label className="block text-sm font-bold text-[#3D3630] mb-1 flex items-center gap-1">
                      <span className="w-1.5 h-3.5 rounded-full bg-[#C59B27]" />
                      <span>신청자 성함(법명)</span>
                      <span className="text-[#B8860B]">*</span>
                    </label>
                    <input
                      type="text"
                      value={wishName}
                      onChange={(e) => setWishName(e.target.value)}
                      placeholder="예: 홍길동 (무량심)"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F5] border-2 border-[#D5C59B] focus:bg-white focus:border-[#C59B27] focus:outline-none text-sm sm:text-base font-bold text-[#231F1C] shadow-inner transition"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#3D3630] mb-1 flex items-center gap-1">
                      <span className="w-1.5 h-3.5 rounded-full bg-[#C59B27]" />
                      <span>휴대폰 번호</span>
                      <span className="text-[#B8860B]">*</span>
                    </label>
                    <input
                      type="tel"
                      value={wishPhone}
                      onChange={(e) => setWishPhone(e.target.value)}
                      placeholder="010-0000-0000"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F5] border-2 border-[#D5C59B] focus:bg-white focus:border-[#C59B27] focus:outline-none text-sm sm:text-base font-bold text-[#231F1C] shadow-inner transition"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <div className="text-sm font-bold text-[#3D3630] mb-1.5 flex items-center justify-between gap-2 flex-wrap">
                      <label htmlFor="lantern-birth-input" className="flex items-center gap-1 flex-wrap">
                        <span className="w-1.5 h-3.5 rounded-full bg-[#C59B27] shrink-0" />
                        <span>생년월일</span>
                        <span className="text-[13px] font-semibold text-[#8A6510]">
                          (사주간지를 넣으면 축원이 더욱 깊어집니다)
                        </span>
                      </label>
                      {!hasDbBirth && (
                        <span className="text-xs font-semibold text-[#8A6510] bg-[#FAF3DF] px-1.5 py-0.5 rounded border border-[#E5D399] shrink-0">
                          선택사항
                        </span>
                      )}
                    </div>

                    {/* 양력/음력 토글 + 생년월일 + 만세력 사주 간지 (단일 1줄 컴팩트 구성) */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                      {/* 음력/양력 토글 버튼 */}
                      <div className="shrink-0 flex rounded-xl border-2 border-[#D5C59B] bg-[#FAF8F5] p-0.5 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => {
                            if (!hasDbBirth && setWishLunarSolar) {
                              setWishLunarSolar('음력')
                            }
                          }}
                          disabled={hasDbBirth}
                          className={`px-2 py-1.5 rounded-lg text-sm font-bold transition ${
                            activeLunarSolar === '음력'
                              ? 'bg-[#8A6510] text-white shadow-xs'
                              : 'text-[#7A6B58] hover:text-[#231F1C]'
                          } ${hasDbBirth ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'}`}
                          title={hasDbBirth ? '회원정보 DB에 음력으로 연동됨' : '사찰 전통 음력 기준 축원'}
                        >
                          음력
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!hasDbBirth && setWishLunarSolar) {
                              setWishLunarSolar('양력')
                            }
                          }}
                          disabled={hasDbBirth}
                          className={`px-2 py-1.5 rounded-lg text-sm font-bold transition ${
                            activeLunarSolar === '양력'
                              ? 'bg-[#8A6510] text-white shadow-xs'
                              : 'text-[#7A6B58] hover:text-[#231F1C]'
                          } ${hasDbBirth ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'}`}
                          title={hasDbBirth ? '회원정보 DB에 양력으로 연동됨' : '신분증상 양력 기준 축원'}
                        >
                          양력
                        </button>
                      </div>

                      {/* 생년월일 입력창 */}
                      <input
                        id="lantern-birth-input"
                        type="text"
                        value={hasDbBirth ? currentUser.birth_date : (wishBirthDate || '')}
                        onChange={(e) => {
                          if (!hasDbBirth && setWishBirthDate) {
                            setWishBirthDate(formatBirthDateInput(e.target.value))
                          }
                        }}
                        maxLength={10}
                        readOnly={hasDbBirth}
                        placeholder={hasDbBirth ? currentUser.birth_date : "0000-00-00"}
                        className={`${liveGanjiInfo.ganji ? 'w-[116px] sm:w-[126px] shrink-0' : 'flex-1 min-w-0'} px-2.5 py-2 rounded-xl border-2 text-sm sm:text-base font-bold shadow-inner transition ${
                          hasDbBirth
                            ? 'bg-[#F3EFE6] border-[#D5C59B]/70 text-[#5A5046] cursor-not-allowed'
                            : 'bg-[#FAF8F5] border-[#D5C59B] focus:bg-white focus:border-[#C59B27] focus:outline-none text-[#231F1C]'
                        }`}
                      />

                      {/* 만세력 사주 간지 인라인 1줄 배지 */}
                      {liveGanjiInfo.ganji && (
                        <div className="flex-1 min-w-[140px] px-2.5 py-2 rounded-xl bg-gradient-to-r from-[#FAF3DF] via-[#FFF9E6] to-[#FAF3DF] border border-[#E5D399] flex items-center justify-center gap-1 text-sm font-extrabold text-[#8A6510] whitespace-nowrap">
                          <Sparkles className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                          <span>
                            {liveGanjiInfo.ganji} ({liveGanjiInfo.animal}) · {activeLunarSolar}
                          </span>
                        </div>
                      )}
                    </div>
                    {!hasDbBirth && liveGanjiInfo.isEarlyMonth && activeLunarSolar === '음력' && !liveGanjiInfo.isBeforeIpchun && (
                      <div className="mt-1.5 text-xs text-[#7A6B58]">
                        💡 신분증상 양력 생일을 입력하셨다면 왼쪽 <button type="button" onClick={() => setWishLunarSolar && setWishLunarSolar('양력')} className="font-bold text-[#8A6510] underline cursor-pointer">[양력]</button>을 선택해 주세요.
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. 거주 지역 (선택사항 - 시/구/동) */}
                <div>
                  <label className="block text-sm font-bold text-[#3D3630] mb-1 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-3.5 rounded-full bg-[#C59B27]" />
                      <span>거주 지역</span>
                    </span>
                    <span className="text-xs font-semibold text-[#8A6510] bg-[#FAF3DF] px-1.5 py-0.5 rounded border border-[#E5D399] shrink-0">
                      선택사항
                    </span>
                  </label>
                  <input
                    type="text"
                    value={wishAddress || currentUser?.address || ''}
                    onChange={(e) => setWishAddress && setWishAddress(e.target.value)}
                    placeholder="예: 제주시 아라동, 서울 강남구 (시/구/동까지만 적으셔도 됩니다)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border-2 border-[#D5C59B] focus:bg-white focus:border-[#C59B27] focus:outline-none text-base font-bold text-[#231F1C] shadow-inner transition"
                  />
                  <p className="mt-1 text-xs text-[#7A6B58]">- 스님 축원 시 함께 올려드립니다</p>
                </div>

                {/* 4. 축원 대상란 (소원발원 대상) */}
                <div>
                  <label className="block text-sm font-bold text-[#3D3630] mb-1 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-3.5 rounded-full bg-[#C59B27]" />
                      <span>소원발원 대상 (축원 대상자)</span>
                    </span>
                    <span className="text-xs font-semibold text-[#8A6510] bg-[#FAF3DF] px-1.5 py-0.5 rounded border border-[#E5D399] shrink-0">
                      선택사항
                    </span>
                  </label>
                  <input
                    type="text"
                    value={wishTarget}
                    onChange={(e) => setWishTarget(e.target.value)}
                    placeholder="예: 아들 김○○(98년생), 가족 전체 (비워두시면 본인 축원)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border-2 border-[#D5C59B] focus:bg-white focus:border-[#C59B27] focus:outline-none text-base font-bold text-[#231F1C] shadow-inner transition"
                  />
                  <p className="mt-1 text-xs text-[#7A6B58]">- 이름·생년/사주간지 기재 시 축원이 깊어집니다</p>
                </div>

                {/* 5. 부처님께 올리는 한 줄 소원 (발원문) */}
                <div>
                  <label className="block text-sm font-bold text-[#3D3630] mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-3.5 rounded-full bg-[#C59B27]" />
                      <span>부처님께 올리는 한 줄 소원 (발원문)</span>
                    </span>
                    <span className="text-xs font-semibold text-[#8A6510] bg-[#FAF3DF] px-1.5 py-0.5 rounded border border-[#E5D399]">
                      선택사항
                    </span>
                  </label>
                  <textarea
                    rows={3}
                    value={wishText}
                    onChange={(e) => setWishText(e.target.value)}
                    placeholder={
                      PRAYER_CATEGORY_TEMPLATES[wishCategory] ||
                      '예: 우리 가족 올 한 해 무병장수하고 하는 일마다 순조롭게 풀리기를 발원합니다.'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border-2 border-[#D5C59B] focus:bg-white focus:border-[#C59B27] focus:outline-none text-base text-[#231F1C] shadow-inner leading-relaxed transition"
                  />
                  <div className="flex items-center justify-between text-[13px] text-[#7A7065] mt-1.5 px-0.5">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#B8860B] shrink-0" />
                      <span>
                        예시문을 수정하거나 그대로 두셔도 <strong>[{wishCategory}]</strong> 정통 발원문으로 자동 축원됩니다.
                      </span>
                    </span>
                    {wishText && (
                      <button
                        type="button"
                        onClick={() => setWishText('')}
                        className="text-[#998877] hover:text-[#554433] underline text-xs ml-2 shrink-0"
                      >
                        지우기
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <button
                type={isLanternLit ? 'button' : 'submit'}
                onClick={
                  isLanternLit
                    ? () => {
                        playMoktakSound()
                        const topEl = document.getElementById('lantern-top-view')
                        if (topEl) {
                          topEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        } else {
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }
                      }
                    : undefined
                }
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#C59B27] to-[#AA8010] text-[#1B1815] font-bold text-sm sm:text-base shadow-md hover:brightness-105 transition flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Flame className="w-4 h-4 fill-current shrink-0" />
                <span>
                  {isLanternLit
                    ? '오늘 소원등 점등 진행 중 · 내 소원등 확인하기'
                    : '대웅전 소원등 켜고 사시예불 축원 올리기'}
                </span>
              </button>
            </form>

            {/* 하단 전체 축원 리스트 (중복 인물 정리 + 다양한 실제 발원문 매핑 + 5건 요약/더보기) */}
            {(() => {
              const VARIETY_PRAYERS = [
                { cat: '가족건강·무병장수', text: '지극한 정성으로 발원하오니, 우리 가족 모두 병고 없이 무병장수하고 화목과 평안이 늘 함께하기를 지심귀명례합니다.' },
                { cat: '사업번창·재수성취', text: '부처님의 가피 아래 일구는 생업과 사업이 날로 번창하고 막힌 재수가 시원하게 트이기를 간절히 발원합니다.' },
                { cat: '자녀합격·학업성취', text: '사랑하는 자녀가 흔들림 없는 지혜와 총명함으로 원하던 시험과 진로에 당당히 합격하기를 축원합니다.' },
                { cat: '가정화목·만사형통', text: '집안에 웃음과 자비가 끊이지 않고 가족들이 뜻하는 일마다 순조롭게 성취되기를 부처님 전에 기원합니다.' },
                { cat: '심신안정·액난소멸', text: '마음속 근심과 삼재팔난이 봄눈 녹듯 사라지고 날마다 맑고 고요한 평화가 깃들기를 발원합니다.' },
                { cat: '소원성취·귀인상봉', text: '간절히 품은 한 가지 소원이 부처님의 자비광명 속에 원만히 이루어지고 좋은 인연들을 만나기를 축원합니다.' },
              ]
              const DEFAULT_REPEAT_TEXT = '지극한 정성으로 발원하오니, 우리 가족 모두 병고 없이 무병장수하고 화목과 평안이 늘 함께하기를 지심귀명례합니다.'
              const seenNames = new Set()
              const deduped = []
              prayers.forEach((p, idx) => {
                if (p.status === 'completed' || p.status === 'consulting') return
                const pCat = String(p.wish_category || '')
                // 🔥 불사안내(49재, 천도재, 위패, 기일 등) 상담 신청 건은 개인정보 보호 및 용도 구분을 위해 일반 소원등 피드에 절대 노출하지 않음
                if (
                  pCat.includes('위패') ||
                  pCat.includes('49재') ||
                  pCat.includes('천도재') ||
                  pCat.includes('기일') ||
                  pCat.includes('삼성각') ||
                  pCat.includes('불사') ||
                  pCat.includes('공양미') ||
                  pCat.includes('인등') ||
                  pCat.includes('특별기도') ||
                  pCat.includes('생전예수재') ||
                  pCat.includes('단청') ||
                  pCat.includes('기와')
                ) {
                  return
                }
                const nameKey = String(p.believer_name || '').trim()
                if (!nameKey || seenNames.has(nameKey)) return
                seenNames.add(nameKey)
                const isRepeatedDefault = String(p.wish_text || '').trim() === DEFAULT_REPEAT_TEXT && idx > 0
                const v = VARIETY_PRAYERS[deduped.length % VARIETY_PRAYERS.length]
                deduped.push({
                  ...p,
                  display_category: isRepeatedDefault ? v.cat : p.wish_category,
                  display_text: isRepeatedDefault ? v.text : p.wish_text,
                })
              })
              const visibleList = deduped.slice(0, visiblePrayerCount)
              const hasMore = visiblePrayerCount < deduped.length
              const isExpanded = visiblePrayerCount > 5
              const collapsePrayers = () => {
                setVisiblePrayerCount(5)
                document.getElementById('recent-lanterns-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              return (
                <section id="recent-lanterns-section" className="rounded-2xl p-5 shadow-sm bg-gradient-to-br from-[#FFFDF8] via-[#FAF3E3] to-[#F4E9D2] border border-[#DFCFA9] scroll-mt-20">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="font-serif-kr font-bold text-lg text-[#231F1C]">
                        실시간 소원사 대웅전 소원등 ({deduped.length}위)
                      </h3>
                      <span className="text-xs text-[#7A6B56] flex items-center gap-1 mt-0.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" />
                        개인정보 안심 마스킹 보호 중
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isExpanded && (
                        <button
                          type="button"
                          onClick={collapsePrayers}
                          className="text-xs font-extrabold text-[#7A5608] bg-[#FAF3DF] hover:bg-[#F3E6C3] px-2.5 py-1 rounded-full border border-[#E5D399] transition cursor-pointer"
                        >
                          접기 ▲
                        </button>
                      )}
                      <span className="text-[13px] font-bold text-[#8A6510] bg-[#FAF3DF] px-2.5 py-0.5 rounded-full border border-[#E5D399] shrink-0">
                        실시간 점등중
                      </span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {visibleList.map((p) => {
                      const isMyPrayer =
                        (currentUser?.code && p.member_code === currentUser.code) ||
                        (currentUser?.name && String(p.believer_name || '').includes(currentUser.name)) ||
                        (lanternData?.believer_name && String(p.believer_name || '').includes(lanternData.believer_name))
                      const displayName = isMyPrayer
                        ? p.believer_name
                        : maskPrivacyName(p.believer_name)

                      return (
                        <div
                          key={p.id}
                          className={`p-3.5 rounded-xl bg-white border space-y-1.5 shadow-2xs ${
                            isMyPrayer ? 'border-[#C59B27]/70 ring-1 ring-[#F5D061]/40' : 'border-[#E5D7B8]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#231F1C] truncate">
                              🕯️ {displayName} ({p.display_category})
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-[#EFE7D6] text-[#7D6320] font-medium whitespace-nowrap shrink-0">
                              {isMyPrayer ? '★ 내 소원등' : '대웅전 점등중'}
                            </span>
                          </div>
                        <p className="text-sm text-[#4A433C] leading-relaxed break-keep">“{p.display_text}”</p>
                        <div className="flex items-center justify-between gap-2 text-[13px] text-[#8C7A5B] pt-1">
                          <span className="whitespace-nowrap">✓ {p.prayed_at}</span>
                          <span className="whitespace-nowrap shrink-0">{formatPrayerDate(p.created_at)}</span>
                        </div>
                      </div>
                      )
                    })}
                  </div>
                  {deduped.length > 5 && (
                    <div className="flex items-center gap-2 mt-3.5">
                      {hasMore && (
                        <button
                          type="button"
                          onClick={() => setVisiblePrayerCount((prev) => Math.min(prev + 5, deduped.length))}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-[#FAF3DF] hover:bg-[#F3E6C3] text-[#7A5608] font-extrabold text-sm border border-[#E5D399] transition flex items-center justify-center gap-1 cursor-pointer active:scale-98"
                        >
                          <span>▼ 5개 더보기 ({Math.min(visiblePrayerCount, deduped.length)} / {deduped.length}위)</span>
                        </button>
                      )}
                      {isExpanded && (
                        <button
                          type="button"
                          onClick={collapsePrayers}
                          className={`${hasMore ? 'px-4 shrink-0' : 'w-full'} py-2.5 rounded-xl bg-white hover:bg-[#FAF8F5] text-[#7A5608] font-extrabold text-sm border border-[#D5C59B] transition flex items-center justify-center gap-1 cursor-pointer active:scale-98`}
                        >
                          <span>▲ 접기</span>
                        </button>
                      )}
                    </div>
                  )}
                </section>
              )
            })()}

            {/* [4번] 소원등 자주 묻는 질문 (FAQ) 아코디언 */}
            <section className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-[#E6DEC8] space-y-3">
              <div className="border-b border-[#EFE9DD] pb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-[#C59B27] shrink-0" />
                  <h3 className="font-serif-kr text-lg font-bold text-[#231F1C]">
                    소원등 자주 묻는 질문 (FAQ)
                  </h3>
                </div>
                <span className="text-xs text-[#8A6510] font-bold bg-[#FAF5E6] px-2 py-0.5 rounded-full border border-[#E5D399]">
                  궁금증 안내
                </span>
              </div>

              <div className="space-y-2">
                {/* Q1 */}
                <details className="group rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] transition" open>
                  <summary className="p-3.5 flex items-center justify-between cursor-pointer list-none select-none">
                    <span className="text-sm sm:text-base font-bold text-[#231F1C] flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#231F1C] text-[#F5D061] text-xs font-extrabold flex items-center justify-center shrink-0">
                        Q
                      </span>
                      <span>소원등은 며칠 동안 켜지며 어떻게 유지되나요?</span>
                    </span>
                    <ChevronDown className="w-4 h-4 text-[#8C7A5B] transition-transform duration-200 group-open:rotate-180 shrink-0 ml-2" />
                  </summary>
                  <div className="px-3.5 pb-3.5 pt-1 text-sm text-[#575049] leading-relaxed border-t border-[#EFE9DD] break-keep">
                    발원문을 접수하시면 화면에서 즉시 황금빛 소원등이 밝혀지며, <strong>다음 날 오전 대웅전 사시예불(10:00~11:00) 축원 회향 시점인 오전 11시경까지 환하게 유지</strong>됩니다. 
                    주지 스님께서 부처님 전에 직접 정성껏 축원을 올리고 회향을 마친 <strong>매일 오전 11시 이후, 새로운 원력과 발원으로 1일 1소원등</strong>을 무료로 다시 밝히실 수 있습니다.
                  </div>
                </details>

                {/* Q2 */}
                <details className="group rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] transition">
                  <summary className="p-3.5 flex items-center justify-between cursor-pointer list-none select-none">
                    <span className="text-sm sm:text-base font-bold text-[#231F1C] flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#231F1C] text-[#F5D061] text-xs font-extrabold flex items-center justify-center shrink-0">
                        Q
                      </span>
                      <span>스님께서 정말 매일 아침 사시예불에 축원해 주시나요?</span>
                    </span>
                    <ChevronDown className="w-4 h-4 text-[#8C7A5B] transition-transform duration-200 group-open:rotate-180 shrink-0 ml-2" />
                  </summary>
                  <div className="px-3.5 pb-3.5 pt-1 text-sm text-[#575049] leading-relaxed border-t border-[#EFE9DD] break-keep">
                    네, 그렇습니다. 접수해주신 성함과 발원문은 <strong>제주 소원사 대웅전 사시예불 축원 전산 명부</strong>에 정식으로 등재됩니다. 
                    주지 스님께서 <strong>매일 아침 10시 사시예불(巳時禮佛)</strong>마다 부처님 전에 불자님의 발원 내용을 올리며 정성껏 직접 축원 올립니다.
                  </div>
                </details>

                {/* Q3 */}
                <details className="group rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] transition">
                  <summary className="p-3.5 flex items-center justify-between cursor-pointer list-none select-none">
                    <span className="text-sm sm:text-base font-bold text-[#231F1C] flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#231F1C] text-[#F5D061] text-xs font-extrabold flex items-center justify-center shrink-0">
                        Q
                      </span>
                      <span>소원등 켜기에 별도의 비용이 드나요?</span>
                    </span>
                    <ChevronDown className="w-4 h-4 text-[#8C7A5B] transition-transform duration-200 group-open:rotate-180 shrink-0 ml-2" />
                  </summary>
                  <div className="px-3.5 pb-3.5 pt-1 text-sm text-[#575049] leading-relaxed border-t border-[#EFE9DD] break-keep">
                    <strong>비용은 일체 들지 않습니다.</strong> 소원등 켜기는 거리에 상관없이 전국 어디서나 부처님께 정성을 올리고 마음의 평안을 얻으실 수 있도록 마련된 <strong>100% 무료 비대면 정진 공덕</strong>입니다. 
                    (평생 위패 봉안이나 영구축원명패 등 사찰 불사 동참을 원하시는 경우에만 '불사안내' 탭에서 별도 상담 신청하실 수 있습니다.)
                  </div>
                </details>

                {/* Q4 */}
                <details className="group rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] transition">
                  <summary className="p-3.5 flex items-center justify-between cursor-pointer list-none select-none">
                    <span className="text-sm sm:text-base font-bold text-[#231F1C] flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#231F1C] text-[#F5D061] text-xs font-extrabold flex items-center justify-center shrink-0">
                        Q
                      </span>
                      <span>가족이나 지인의 소원등도 대신 켜줄 수 있나요?</span>
                    </span>
                    <ChevronDown className="w-4 h-4 text-[#8C7A5B] transition-transform duration-200 group-open:rotate-180 shrink-0 ml-2" />
                  </summary>
                  <div className="px-3.5 pb-3.5 pt-1 text-sm text-[#575049] leading-relaxed border-t border-[#EFE9DD] break-keep space-y-1.5">
                    <p>
                      <strong>네, 물론 가능합니다.</strong> 아래 2가지 편한 방법 중 하나로 신청해 주시면 주지 스님께서 부처님 전에 정확히 축원 올립니다:
                    </p>
                    <div className="bg-white p-2.5 rounded-lg border border-[#E5D399] space-y-1 text-[13px]">
                      <p>
                        <strong className="text-[#8A6510]">방법 1 (가장 추천):</strong> 성함란에 <strong className="text-[#231F1C]">김영희 (자녀: 김철수)</strong> 처럼 가족 성함을 괄호 안에 함께 적기 (연락처는 본인 휴대폰 번호 입력 가능)
                      </p>
                      <p>
                        <strong className="text-[#8A6510]">방법 2:</strong> 발원문 내용에 <strong className="text-[#231F1C]">“사랑하는 아들 김철수(28세) 시험 합격과 취업 성취 발원”</strong> 처럼 가족의 이름과 소원을 적기
                      </p>
                    </div>
                    <p className="text-[13px] text-[#7A7065]">
                      ※ 접수 즉시 대웅전 전산 명부에 등록되어 사시예불마다 스님께서 해당 가족의 이름을 부처님 전에 정성껏 올려드립니다.
                    </p>
                  </div>
                </details>
              </div>
            </section>
          </main>

  )
}
