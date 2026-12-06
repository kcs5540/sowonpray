import React from 'react'
import { ChevronRight, Clock, Moon, Pause, Play, ShieldCheck, X } from 'lucide-react'
import { HEALING_AUDIO_TRACKS } from '../../data/templeData'

export default function FullAudioModal({
  isOpen,
  onClose,
  healingAudioTrack,
  isHealingPlaying,
  sleepTimerMinutes,
  sleepTimerSecondsLeft,
  onTogglePlay,
  onSetSleepTimer,
}) {
  if (!isOpen) return null

  const currentTrack = HEALING_AUDIO_TRACKS.find((t) => t.id === healingAudioTrack)

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-300">
      <div className="w-full max-w-md bg-gradient-to-b from-[#2B231B] via-[#1B1611] to-[#120F0C] text-white rounded-t-3xl sm:rounded-3xl p-5 border border-[#C59B27]/40 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        {/* 헤더 */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Moon className="w-5 h-5 text-[#F5D061]" />
            <span className="font-serif-kr font-bold text-base text-[#F5D061]">
              제주 소원사 24시간 법음(法音)관
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#D6CEC2] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* LP/앨범 회전 감성 아트 */}
        <div className="flex flex-col items-center justify-center py-4 text-center">
          <div className={`w-36 h-36 rounded-full bg-gradient-to-tr from-[#3D2F20] via-[#F5D061] to-[#785418] p-1 shadow-2xl ${isHealingPlaying ? 'animate-spin [animation-duration:18s]' : ''}`}>
            <div className="w-full h-full rounded-full bg-[#1A1510] flex flex-col items-center justify-center p-3 border-4 border-[#2E241A]">
              <span className="text-4xl mb-1">{currentTrack?.icon}</span>
              <span className="text-[10px] text-[#F5D061] font-bold">JEJU SOWONSA</span>
            </div>
          </div>

          <h4 className="font-serif-kr text-lg font-bold text-white mt-4">
            {currentTrack?.title}
          </h4>
          <p className="text-xs text-[#D6CEC2] mt-0.5">
            {currentTrack?.subtitle}
          </p>
          <p className="text-[11px] text-[#9E9488] max-w-xs mt-2 px-2 break-keep">
            {currentTrack?.description}
          </p>

          {/* 트랙별 감성 보증 배지 */}
          <div className="flex justify-center mt-3">
            {healingAudioTrack === 'prajna_chanting' || healingAudioTrack === 'sleep_meditation' || healingAudioTrack === 'dhammapada_wisdom' ? (
              <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#F5D061]/20 text-[#FFE58A] border border-[#F5D061]/40 flex items-center gap-1.5 shadow-sm">
                <span>📿</span>
                <span>영인스님 실제 독경 육성 &amp; 대웅전 목탁 원음</span>
              </span>
            ) : healingAudioTrack === 'sowonsa_prajna_meditation' ? (
              <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#F5D061]/20 text-[#FFE58A] border border-[#F5D061]/40 flex items-center gap-1.5 shadow-sm">
                <span>🧘</span>
                <span>제주 소원사 반야심경 대웅전 힐링 명상</span>
              </span>
            ) : healingAudioTrack === 'lotus_destiny' ? (
              <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#F5D061]/20 text-[#FFE58A] border border-[#F5D061]/40 flex items-center gap-1.5 shadow-sm">
                <span>🌸</span>
                <span>제주 소원사 힐링 찬불가 (연꽃 인연)</span>
              </span>
            ) : healingAudioTrack === 'jeju_sowonsa' ? (
              <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#F5D061]/20 text-[#FFE58A] border border-[#F5D061]/40 flex items-center gap-1.5 shadow-sm">
                <span>🍊</span>
                <span>제주 소원사 공식 도량 테마송</span>
              </span>
            ) : healingAudioTrack === 'rhythmic_moktak' ? (
              <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#F5D061]/20 text-[#FFE58A] border border-[#F5D061]/40 flex items-center gap-1.5 shadow-sm">
                <span>🪷</span>
                <span>천년고찰 대웅전 실물 박달나무 목탁 원음 (108배·사경)</span>
              </span>
            ) : (
              <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/10 text-[#E8DFD1] border border-white/20 flex items-center gap-1.5 shadow-sm">
                <span>🍃</span>
                <span>사찰 은방울 풍경소리 &amp; 맑은 자연 앰비언스 ASMR</span>
              </span>
            )}
          </div>
        </div>

        {/* 트랙 퀵 변경 가로 스크롤 */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1">
          {HEALING_AUDIO_TRACKS.map((t) => {
            const isCur = healingAudioTrack === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onTogglePlay(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition shrink-0 flex items-center gap-1.5 ${
                  isCur
                    ? 'bg-[#F5D061] text-[#1B1815] border-[#F5D061]'
                    : 'bg-white/5 text-[#C2B8AB] border-white/10 hover:bg-white/10'
                }`}
              >
                <span>{t.icon}</span>
                <span>{t.title.split(' ')[0]}</span>
              </button>
            )
          })}
        </div>

        {/* 메인 컨트롤러 */}
        <div className="flex items-center justify-center gap-4 py-2">
          <button
            type="button"
            onClick={() => {
              const idx = HEALING_AUDIO_TRACKS.findIndex((t) => t.id === healingAudioTrack)
              const prevIdx = (idx - 1 + HEALING_AUDIO_TRACKS.length) % HEALING_AUDIO_TRACKS.length
              onTogglePlay(HEALING_AUDIO_TRACKS[prevIdx].id)
            }}
            className="p-3 text-[#D6CEC2] hover:text-white active:scale-95 transition"
            title="이전 곡"
          >
            <ChevronRight className="w-6 h-6 rotate-180" />
          </button>

          <button
            type="button"
            onClick={() => onTogglePlay()}
            className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#F5D061] to-[#D4AF37] text-[#1B1815] flex items-center justify-center shadow-[0_0_25px_rgba(245,208,97,0.5)] active:scale-95 transition"
            title="재생 / 일시정지"
          >
            {isHealingPlaying ? (
              <Pause className="w-8 h-8 fill-current" />
            ) : (
              <Play className="w-8 h-8 fill-current ml-1" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              const idx = HEALING_AUDIO_TRACKS.findIndex((t) => t.id === healingAudioTrack)
              const nextIdx = (idx + 1) % HEALING_AUDIO_TRACKS.length
              onTogglePlay(HEALING_AUDIO_TRACKS[nextIdx].id)
            }}
            className="p-3 text-[#D6CEC2] hover:text-white active:scale-95 transition"
            title="다음 곡"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        {/* 수면 타이머 설정 패널 */}
        <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#E8DFD1]">
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#F5D061]" />
              <span>취침 수면 타이머</span>
            </span>
            <span className="text-[#F5D061] text-[11px]">
              {sleepTimerSecondsLeft > 0
                ? `${Math.floor(sleepTimerSecondsLeft / 60)}분 ${sleepTimerSecondsLeft % 60}초 남음`
                : '연속 재생 중'}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { m: 15, label: '15분' },
              { m: 30, label: '30분' },
              { m: 60, label: '1시간' },
              { m: null, label: '연속' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onSetSleepTimer(item.m)}
                className={`py-2 rounded-xl text-xs font-bold border transition ${
                  (item.m === null && !sleepTimerMinutes) || sleepTimerMinutes === item.m
                    ? 'bg-[#F5D061] text-[#1B1815] border-[#F5D061]'
                    : 'bg-white/5 text-[#D6CEC2] border-white/10 hover:bg-white/10'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* 스튜디오 마스터 음원 출처 및 안심 보증 안내 */}
        <div className="p-3 rounded-2xl bg-white/5 border border-white/10 text-center space-y-1">
          <div className="flex items-center justify-center gap-1.5 text-xs text-[#4ADE80] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>영인스님 독경 &amp; 대웅전 실물 목탁 · BBS 불교방송 마스터링본</span>
          </div>
          <p className="text-[10px] text-[#A89880] leading-tight">
            {currentTrack?.attribution}
          </p>
        </div>

        {/* 안내 문구 */}
        <p className="text-[11px] text-[#8C8275] text-center leading-relaxed">
          ※ 스마트폰 화면을 끄거나 다른 앱을 보셔도 끊김 없이 편안하게 재생됩니다.
        </p>
      </div>
    </div>
  )
}
