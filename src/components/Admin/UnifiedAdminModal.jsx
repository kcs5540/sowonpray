import React from 'react'
import {
  Users,
  Phone,
  Copy,
  Award,
  ShieldCheck,
  Megaphone,
  ChevronRight,
  Search,
  Coffee,
  Printer,
  QrCode,
  Network,
  Calculator,
  Share2,
  X,
  MessageSquare,
} from 'lucide-react'
import { playSingingBowlSound } from '../../lib/templeAudio'
import OrganizationTreeView from '../OrganizationTreeView'

export default function UnifiedAdminModal({
  isOpen,
  onClose,
  activeAgent,
  activeSasiPrayers,
  adminMemberRoleFilter,
  adminMemberSearchQuery,
  adminNoticeCategory,
  adminNoticeContent,
  adminNoticeCtaLabel,
  adminNoticeTargetTab,
  adminNoticeTitle,
  agents,
  currentUser,
  filteredAffiliatedMembers,
  getRecommenderName,
  handleAddSettlement,
  handleCopyRefLink,
  handleDownloadQr,
  handleToggleQr,
  isMaster,
  isMasterOrTempleAdmin,
  isTempleAdmin,
  members,
  myAffiliatedMembers,
  notices,
  prayers,
  qrDataUrl,
  selectedAgentCode,
  setAdminMemberRoleFilter,
  setAdminMemberSearchQuery,
  setAdminNoticeCategory,
  setAdminNoticeContent,
  setAdminNoticeCtaLabel,
  setAdminNoticeTargetTab,
  setAdminNoticeTitle,
  setBusinessCardTarget,
  setNotices,
  setSelectedAgentCode,
  setSelectedMemberDetail,
  setShowBusinessCardModal,
  setShowMemberPrintModal,
  setShowSasiPrintModal,
  setShowUnifiedAdminModal,
  setSimAmount,
  setSimBelieverName,
  setSimItemType,
  settlements,
  showQrCode,
  showToast,
  simAgentCode,
  simAmount,
  simBelieverName,
  simItemType,
  visits,
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-3 animate-fadeIn">
      <div className="w-full max-w-[480px] h-[94vh] sm:h-[90vh] bg-[#FAF8F5] text-[#231F1C] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-[#C59B27]/40 relative">
        {/* 모달 상단 고정 헤더 */}
        <div className="bg-[#1C1814] text-white px-4 py-3 flex items-center justify-between border-b border-[#C59B27]/30 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#C59B27]/25 border border-[#F5D061]/40 flex items-center justify-center text-[#F5D061] text-xs font-bold shrink-0">
              🏛️
            </div>
            <div className="min-w-0">
              <h3 className="font-serif-kr text-sm font-bold text-[#F5D061] truncate">
                {isMaster
                  ? '제주 소원사 총괄 최고관제 전산'
                  : isTempleAdmin
                  ? '소원사 사찰본부 통합 관제 전산'
                  : currentUser?.role === 'committee_head' || currentUser?.role === 'agent'
                  ? '소원사 포교위원장 전용 전산'
                  : '소원사 포교 파트너 전산'}
              </h3>
              <p className="text-[10.5px] text-[#A89880] truncate">
                {isMaster
                  ? '제주AI파트너 총괄대표 1인 최고 관제'
                  : isTempleAdmin
                  ? '양영문 창건주 회장님 · 사찰본부 관리 관제'
                  : `${currentUser?.name} 포교위원님의 도량 관제`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowUnifiedAdminModal(false)}
            className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-[#FAF8F5] transition shrink-0 flex items-center gap-1 text-xs border border-white/15 font-semibold"
            title="닫기"
          >
            <span>닫기</span>
            <X className="w-4 h-4" />
          </button>
        </div>



        {/* 모달 내부 원페이지 스크롤 컨텐츠 (포교사 -> 포교위원장 -> 사찰본부 -> 총괄 순차 전개) */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth">
          {/* ======================================================== */}
          {/* 1단계: 🌿 1. 포교사 전산 (누구나 접근 가능) */}
          {/* ======================================================== */}
          <div id="sec-common" className="space-y-4 pt-1">
            <div className="flex items-center justify-between pb-1.5 border-b border-[#E6DEC8]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <h3 className="font-serif-kr text-base font-extrabold text-[#1B1815]">
                  🌿 1. 포교사 전산
                </h3>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                공통 전산
              </span>
            </div>

            {/* 파트너 헤더 */}
            <section className="rounded-2xl bg-gradient-to-br from-[#231F1C] to-[#151210] text-white p-4 sm:p-5 border border-[#C59B27]/40 shadow-md space-y-3">
              <div className="space-y-1.5">
                <span className="text-[10.5px] text-[#F5D061] font-semibold flex items-center gap-1">
                  <span>📜</span>
                  <span>포교위원 모바일 파트너 센터</span>
                </span>
                <h3 className="font-serif-kr text-base sm:text-lg font-bold text-white flex items-center gap-1.5 flex-wrap">
                  <span>{activeAgent.name}</span>
                  <span className="text-[#F5D061]">
                    {activeAgent.role === 'temple_admin' ? '신도회장' : activeAgent.role === 'master' ? '총괄위원장' : '포교위원장'}
                  </span>
                  <span className="text-[#D6CEC2] text-xs font-normal">님의 도량</span>
                </h3>
                {isMasterOrTempleAdmin && (
                  <div className="flex justify-end items-center pt-0.5">
                    <select
                      value={selectedAgentCode}
                      onChange={(e) => setSelectedAgentCode(e.target.value)}
                      className="bg-[#2E2822] text-[#F5D061] border border-[#C59B27]/60 rounded-full px-3 py-1 text-xs font-bold focus:outline-none shadow-sm cursor-pointer"
                    >
                      {agents.map((ag) => (
                        <option key={ag.code} value={ag.code} className="bg-[#231F1C] text-[#F5D061]">
                          {ag.name} ({ag.role === 'temple_admin' ? '신도회장' : ag.role === 'master' ? '총괄위원장' : '포교위원장'})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="bg-white/5 border border-white/10 rounded-xl p-2">
                  <div className="text-[10px] text-[#BFB6AA]">산하 인연 신도</div>
                  <div className="text-base font-bold text-[#F5D061] mt-0.5">
                    {myAffiliatedMembers.filter((m) => m.role === 'believer').length}명
                  </div>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-xl p-2">
                  <div className="text-[10px] text-[#BFB6AA]">위패 봉안</div>
                  <div className="text-base font-bold text-white mt-0.5">
                    {myAffiliatedMembers.reduce((sum, m) => sum + (Number(m.wipae_count) || 0), 0)}기
                  </div>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-xl p-2">
                  <div className="text-[10px] text-[#BFB6AA]">포교 요율</div>
                  <div className="text-base font-bold text-emerald-400 mt-0.5">
                    {activeAgent.role === 'master' ? '50%' : '40%'}
                  </div>
                </div>
              </div>
            </section>

            {/* 나만의 전용 포교 링크 & QR 코드 발급 섹션 */}
            <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E6DEC8] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Share2 className="w-4 h-4 text-[#8A6510]" />
                  <h4 className="font-serif-kr font-bold text-sm">나만의 포교 링크 & QR 발급</h4>
                </div>
                <span className="text-[10px] text-[#8A6510] font-bold">코드: {activeAgent.code}</span>
              </div>
              <p className="text-xs text-[#6B5E4C] leading-relaxed">
                전용 링크나 QR코드를 가족과 지인에게 전달하여 소원등 또는 위패를 신청하면 위원님의 인연 신도로 평생 자동 등록됩니다.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={`https://sowonpray.vercel.app/?ref=${activeAgent.code}`}
                  className="flex-1 bg-[#FAF8F5] text-[#231F1C] text-xs px-3 py-2 rounded-xl border border-[#D5C59B] focus:outline-none min-w-0 font-medium"
                />
                <button
                  type="button"
                  onClick={() => handleCopyRefLink(activeAgent.code)}
                  className="p-2.5 rounded-xl bg-[#F5D061] text-[#1B1815] font-extrabold text-xs flex items-center justify-center shrink-0 hover:brightness-105 active:scale-95 transition shadow-sm w-10 h-10"
                  title="전용 링크 복사"
                >
                  <Copy className="w-4 h-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleQr(activeAgent.code)}
                  className={`p-2.5 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 transition border shadow-sm w-10 h-10 ${
                    showQrCode === activeAgent.code
                      ? 'bg-[#1B1815] text-[#F5D061] border-[#1B1815]'
                      : 'bg-white text-[#231F1C] border-[#D5C59B] hover:bg-neutral-50'
                  }`}
                  title="전용 QR코드 보기"
                >
                  <QrCode className="w-4 h-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBusinessCardTarget(activeAgent)
                    setShowBusinessCardModal(true)
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 transition bg-gradient-to-r from-[#1B1815] to-[#2D241C] text-[#F5D061] border border-[#C59B27] shadow-sm hover:brightness-110 cursor-pointer h-10 whitespace-nowrap"
                  title="모바일 전자명함 보기"
                >
                  <span>🪪 명함</span>
                </button>
              </div>

              {showQrCode === activeAgent.code && (
                <div className="mt-2 p-4 rounded-xl bg-[#FAF8F5] border border-[#C59B27]/40 flex flex-col items-center text-center space-y-2.5">
                  <span className="text-[11px] font-bold text-[#8A6510]">
                    {activeAgent.name} 포교위원 전용 QR코드
                  </span>
                  {qrDataUrl && (
                    <div className="p-3 bg-white rounded-2xl border-2 border-[#C59B27] shadow-md inline-block">
                      <img
                        src={qrDataUrl}
                        alt="포교위원 QR코드"
                        className="w-36 h-36 rounded-lg"
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDownloadQr(activeAgent.name, activeAgent.code)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#231F1C] text-[#F5D061] text-xs font-bold shadow hover:bg-[#352F2A] transition"
                  >
                    QR 이미지 저장
                  </button>
                </div>
              )}
            </section>

            {/* 🖨️ 산하 인연 회원명부 A4 인쇄 배너 카드 */}
            <section className="bg-gradient-to-r from-[#241E17] via-[#2F2417] to-[#1C160F] text-white rounded-2xl p-4 border-2 border-[#D4AF37] shadow-lg flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#D4AF37] text-[#1B1815] font-extrabold">
                  산하 관할
                </span>
                <h4 className="font-serif-kr text-base font-bold mt-1 text-[#F5D061] truncate">
                  {activeAgent.name} 산하 회원명부 ({myAffiliatedMembers.length}명)
                </h4>
                <p className="text-[11px] text-[#D6CEC2] mt-0.5">
                  일반신도 {myAffiliatedMembers.filter((m) => m.role === 'believer').length}명 · 위원장 {myAffiliatedMembers.filter((m) => m.role === 'agent' || m.role === 'master').length}명
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMemberPrintModal(true)}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#F5D061] to-[#D4AF37] text-[#1B1815] font-extrabold text-xs shadow hover:brightness-105 active:scale-95 transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Printer className="w-4 h-4" />
                <span>A4 인쇄</span>
              </button>
            </section>

            {/* 📜 실시간 산하 회원 검색 및 관리 카드 */}
            <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E6DEC8] space-y-3">
              <div className="flex items-center justify-between pb-1 border-b border-[#EAE2D3]/60">
                <div className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#8A6510]" />
                  <h4 className="font-serif-kr text-sm font-bold text-[#1B1815]">
                    {activeAgent.name} 산하 회원 명단
                  </h4>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#FAF8F5] text-[#8A6510] font-bold border border-[#EAE2D3]">
                  총 {myAffiliatedMembers.length}명
                </span>
              </div>

              {/* 실시간 검색창 */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#8C8071] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={adminMemberSearchQuery}
                  onChange={(e) => setAdminMemberSearchQuery(e.target.value)}
                  placeholder="성함, 법명, 연락처 검색"
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#FAF8F5] border border-[#D5C59B] text-xs placeholder:text-[#A89D8E] focus:outline-none focus:border-[#C59B27]"
                />
                {adminMemberSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setAdminMemberSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C8071] hover:text-[#1B1815] p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* 등급별 필터 칩 */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 text-[11px]">
                {[
                  { id: 'all', label: `전체 (${myAffiliatedMembers.length})` },
                  { id: 'believer', label: `일반신도 (${myAffiliatedMembers.filter((m) => m.role === 'believer').length})` },
                  { id: 'agent', label: `포교위원장 (${myAffiliatedMembers.filter((m) => m.role === 'agent' || m.role === 'master').length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAdminMemberRoleFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg font-bold shrink-0 transition ${
                      adminMemberRoleFilter === tab.id
                        ? 'bg-[#231F1C] text-[#F5D061] border border-[#C59B27]'
                        : 'bg-[#FAF8F5] text-[#6E6354] border border-[#EAE2D3] hover:bg-[#F2ECE1]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* 실시간 회원 리스트 (클릭 시 상세 모달, 원클릭 전화/문자) */}
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {filteredAffiliatedMembers.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#8C8071] border border-dashed border-[#DDD4C4] rounded-xl">
                    조건에 일치하는 산하 회원이 없습니다.
                  </div>
                ) : (
                  filteredAffiliatedMembers.map((m) => (
                    <div
                      key={m.code}
                      onClick={() => setSelectedMemberDetail(m)}
                      className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] hover:border-[#C59B27] cursor-pointer transition flex items-center justify-between text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-bold text-[#231F1C] flex items-center gap-1.5 flex-wrap">
                          <span>{m.name}</span>
                          {m.dharma_name && (
                             <span className="text-[#8A6510] text-[11px] font-normal">({m.dharma_name})</span>
                          )}
                          <span className={`text-[9.5px] px-1.5 py-0.2 rounded font-semibold ${
                            m.role === 'agent' ? 'bg-amber-100 text-[#8A6510]' :
                            m.role === 'temple_admin' ? 'bg-amber-700 text-white font-bold' :
                            m.role === 'master' ? 'bg-purple-100 text-purple-800 font-black' :
                            'bg-neutral-100 text-neutral-600'
                          }`}>
                            {m.role === 'agent' ? '포교위원장' : m.role === 'temple_admin' ? '신도회장' : m.role === 'master' ? '총괄위원장' : '일반신도'}
                          </span>
                          {prayers.some(
                            (p) =>
                              (p.member_code === m.code || (p.believer_phone && m.phone && p.believer_phone.replace(/[^0-9]/g, '') === m.phone.replace(/[^0-9]/g, ''))) &&
                              new Date(p.created_at).toDateString() === new Date().toDateString()
                          ) && (
                            <span className="text-[9.5px] px-1.5 py-0.2 rounded font-black bg-amber-500/15 text-amber-700 border border-amber-500/30 flex items-center gap-0.5">
                              <span>🪔</span>
                              <span>오늘 점등</span>
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#8C8071] mt-0.5 flex items-center gap-2 truncate">
                          <span>📞 {m.phone || '연락처 미등록'}</span>
                          {m.address && <span className="truncate">· {m.address}</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        {m.phone && (
                          <>
                            <a
                              href={`tel:${m.phone}`}
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition"
                              title="전화걸기"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                            <a
                              href={`sms:${m.phone}`}
                              className="p-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 transition"
                              title="문자보내기"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </a>
                          </>
                        )}
                        <ChevronRight className="w-4 h-4 text-[#A89D8E]" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
            <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E6DEC8] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Coffee className="w-4 h-4 text-[#8A6510]" />
                  <h4 className="font-serif-kr font-bold text-sm">인연 신도 도량 차담 & 공양 예약</h4>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-[#8A6510] font-bold">
                  {visits.length}건 접수
                </span>
              </div>
              <div className="space-y-2">
                {visits.map((res) => (
                  <div key={res.id} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#231F1C]">
                        {res.visitor_name || res.believer_name || '불자'}님
                        <span className="text-[11px] text-[#8C8071] ml-1">({res.headcount || 1}명 방문)</span>
                      </div>
                      <div className="text-[11px] text-[#8A6510] mt-0.5">
                        📅 {res.visit_date} {res.visit_time || ''} · {res.tea_or_meal || '차담 및 사찰공양'}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                      {res.status === 'confirmed' ? '예약 확정' : '접수 완료'}
                    </span>
                  </div>
                ))}
              </div>
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-[#8A6510]">
                🙏 신도님이 도량에 방문하시기 전날 미리 사찰에 알려주시면 따뜻한 차담과 공양을 정성껏 준비합니다.
              </div>
            </section>
          </div>

          {/* ======================================================== */}
          {/* 2단계: 🎖️ 2. 포교위원장 전산 (위원장 이상 접근) */}
          {/* ======================================================== */}
          {(currentUser?.role === 'committee_head' || currentUser?.role === 'agent' || isMasterOrTempleAdmin) && (
            <div id="sec-head" className="space-y-4 pt-6 border-t-2 border-[#D5C59B]/40">
              <div className="flex items-center justify-between pb-1.5 border-b border-[#E6DEC8]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D4AF37]"></span>
                  <h3 className="font-serif-kr text-base font-extrabold text-[#1B1815]">
                    🎖️ 2. 포교위원장 전산
                  </h3>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F5D061]/30 text-[#8A6510] font-bold border border-[#F5D061]/50">
                  포교위원장 전용
                </span>
              </div>

              {/* 포교위원장 수수료 안내 카드 */}
              <section className="rounded-2xl bg-gradient-to-br from-[#1C1814] to-[#2C241C] text-white p-4 sm:p-5 border border-[#C59B27]/50 shadow-md">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#F5D061]/20 text-[#F5D061] border border-[#F5D061]/40 font-bold">
                    🎖️ 포교위원장 전용 관제
                  </span>
                  <Award className="w-4 h-4 text-[#F5D061]" />
                </div>
                <h2 className="font-serif-kr text-base sm:text-lg font-bold">
                  포교위원장 특별 권한 & 오버라이딩 수수료 체계
                </h2>
                <p className="text-xs text-[#D6CEC2] mt-1 leading-relaxed">
                  포교위원장 직추천 시 40%가 정산되며, 산하 포교위원이 신도를 인연 맺을 때마다 10%의 관리 지도비가 위원장님께 지속 정산됩니다.
                </p>
                <div className="grid grid-cols-2 gap-2 mt-3 text-center">
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                    <span className="text-[10px] text-[#C5BBAE] block">직접 추천 포교비</span>
                    <span className="text-base font-black text-[#F5D061]">40%</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                    <span className="text-[10px] text-[#C5BBAE] block">산하 관리 오버라이딩</span>
                    <span className="text-base font-black text-emerald-400">10%</span>
                  </div>
                </div>
              </section>

              {/* 산하 포교위원 명단 및 활동 통계 */}
              <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E6DEC8] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#8A6510]" />
                    <h3 className="font-serif-kr font-bold text-sm">
                      산하 포교위원 명단 및 활동 현황
                    </h3>
                  </div>
                  <span className="text-[10.5px] text-[#8C8071]">
                    산하 위원 {members.filter(m => m.parent_code === activeAgent.code || (activeAgent.code === '33065540' && (m.role === 'committee_member' || m.role === 'agent'))).length}명
                  </span>
                </div>
                <div className="divide-y divide-[#EAE2D3] max-h-60 overflow-y-auto pr-1">
                  {members
                    .filter(m => m.parent_code === activeAgent.code || (activeAgent.code === '33065540' && (m.role === 'committee_member' || m.role === 'agent')))
                    .map((m) => (
                      <div key={m.code} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-[#231F1C]">
                            {m.name}
                            {m.dharma_name && <span className="text-[#8A6510]"> ({m.dharma_name})</span>}
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-[#8A6510] ml-1.5 font-bold">
                              {m.role === 'committee_member' ? '포교위원 (30%)' : '포교위원장 (40%)'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#8C8071] mt-0.5">
                            연락처: {m.phone} · 추천코드: {m.code}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
                            오버라이딩 10% 대상
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </section>

              {/* 지역 포교위원회 인연 조직도 */}
              <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E6DEC8] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Network className="w-4 h-4 text-[#8A6510]" />
                    <h3 className="font-serif-kr font-bold text-sm">
                      지역 포교위원회 인연 조직망
                    </h3>
                  </div>
                  <span className="text-[10px] text-[#8C8071]">위원장 관할 조직</span>
                </div>
                <OrganizationTreeView members={members} rootCode={activeAgent.code} />
              </section>

              {/* 관할 지역 방문객 & 신도 사찰 일정 */}
              <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E6DEC8] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Coffee className="w-4 h-4 text-[#8A6510]" />
                    <h4 className="font-serif-kr font-bold text-sm">관할 신도 도량 참배 & 공양 현황</h4>
                  </div>
                  <span className="text-[10.5px] text-[#8A6510] font-bold">
                    {visits.length}건 접수
                  </span>
                </div>
                <div className="space-y-2">
                  {visits.map((res) => (
                    <div key={res.id} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-[#231F1C]">
                          {res.visitor_name || res.believer_name || '불자'}님
                          <span className="text-[11px] text-[#8C8071] ml-1">({res.headcount || 1}명 방문)</span>
                        </div>
                        <div className="text-[11px] text-[#8A6510] mt-0.5">
                          📅 {res.visit_date} {res.visit_time || ''} · {res.tea_or_meal || '차담 및 사찰공양'}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                        {res.status === 'confirmed' ? '예약 확정' : '접수 완료'}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ======================================================== */}
          {/* 3단계: 🏛️ 3. 사찰전산 (소원사 사찰본부 & 창건주 회장님) */}
          {/* ======================================================== */}
          {isMasterOrTempleAdmin && (
            <div id="sec-temple" className="space-y-4 pt-6 border-t-2 border-[#D5C59B]/40">
              <div className="flex items-center justify-between pb-1.5 border-b border-[#E6DEC8]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-600"></span>
                  <h3 className="font-serif-kr text-base font-extrabold text-[#1B1815] whitespace-nowrap">
                    🏛️ 3. 사찰본부 전산
                  </h3>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-[#8A6510] font-bold border border-amber-300 shrink-0">
                  본부 전용
                </span>
              </div>


              {/* 오늘의 대웅전 사시예불 축원 명부 인쇄 바로가기 카드 */}
              <section className="bg-gradient-to-r from-[#241E17] via-[#2F2417] to-[#1C160F] text-white rounded-2xl p-4 border-2 border-[#D4AF37] shadow-lg flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#D4AF37] text-[#1B1815] font-extrabold">
                    대웅전 불단 축원용
                  </span>
                  <h4 className="font-serif-kr text-sm font-bold mt-1 text-[#F5D061]">
                    사시예불 축원 명부 ({activeSasiPrayers.length}위)
                  </h4>
                  <p className="text-[10.5px] text-[#D6CEC2]">매일 10:00 사시예불 실시간 연동</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSasiPrintModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#F5D061] to-[#D4AF37] text-[#1B1815] font-extrabold text-xs shadow hover:brightness-105 active:scale-95 transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Printer className="w-4 h-4" />
                  <span>A4 인쇄</span>
                </button>
              </section>

              {/* 사찰 본부 축원 명부 미리보기 리스트 */}
              <div className="bg-white rounded-2xl p-4 border border-[#E6DEC8] shadow-sm space-y-2">
                <h4 className="font-serif-kr text-sm font-bold text-[#1B1815] mb-2">
                  당일 사시예불 축원 대상 불자 명단 (7일 유효 신도)
                </h4>
                <div className="divide-y divide-[#EAE2D3] max-h-56 overflow-y-auto pr-1">
                  {activeSasiPrayers.map((p, idx) => (
                    <div key={p.id || idx} className="py-2 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-[#231F1C]">
                          #{idx + 1} {p.believer_name}
                          {p.dharma_name && <span className="text-[#8A6510]"> ({p.dharma_name})</span>}
                        </div>
                        <div className="text-[11px] text-[#8C8071]">
                          발원: {p.wish_type} · 접수: {p.created_at}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10.5px] font-bold border border-emerald-200 shrink-0">
                        정진 진행중
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 사찰 본부 차담 & 식사 공양 총괄 준비 명부 */}
              <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E6DEC8] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Coffee className="w-4 h-4 text-[#8A6510]" />
                    <h4 className="font-serif-kr font-bold text-sm">사찰 본부 차담 & 식사 공양 총괄 명부</h4>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-[#8A6510] font-bold">
                    총 {visits.length}건
                  </span>
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {visits.map((res) => (
                    <div key={res.id} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-[#231F1C]">
                          {res.visitor_name || res.believer_name || '불자'}님
                          <span className="text-[11px] text-[#8C8071] ml-1">({res.headcount || 1}명 방문)</span>
                        </div>
                        <div className="text-[11px] text-[#8A6510] mt-0.5">
                          📅 {res.visit_date} {res.visit_time || ''} · {res.tea_or_meal || '차담 및 사찰공양'}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                        {res.status === 'confirmed' ? '예약 확정' : '접수 완료'}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] text-[11px] text-[#6B5E4C]">
                  ※ 공양주 보살님 및 원주실에서 당일 방문 신도 공양 준비를 위해 실시간 확인하는 명부입니다.
                </div>
              </section>

              {/* 📢 소원사 도량 공지사항 실시간 등록 & 관리 섹션 */}
              <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E6DEC8] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Megaphone className="w-4 h-4 text-[#8A6510]" />
                    <h4 className="font-serif-kr font-bold text-sm text-[#1B1815]">
                      소원사 도량 공지사항 실시간 관리 ({notices.length}건)
                    </h4>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-[#8A6510] font-bold">
                    홈 화면 실시간 연동
                  </span>
                </div>

                <p className="text-[11px] text-[#7A6E5E] leading-relaxed">
                  등록하신 공지사항은 즉시 모바일 법당 홈 화면 상단 롤링 배너에 반영되며, 모든 신도님들의 스마트폰에 실시간 전파됩니다.
                </p>

                {/* 새 공지사항 등록 폼 */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!adminNoticeTitle.trim() || !adminNoticeContent.trim()) {
                      showToast('공지 제목과 상세 내용을 입력해 주세요.')
                      return
                    }
                    const newNotice = {
                      id: 'notice-' + Date.now(),
                      category: adminNoticeCategory,
                      badge: adminNoticeCategory === '법회' ? '특별법회' : adminNoticeCategory === '불사' ? '대작불사' : '도량안내',
                      title: adminNoticeTitle.trim(),
                      date: new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\. /g, '.').replace(/\.$/, ''),
                      summary: adminNoticeContent.trim().slice(0, 70) + (adminNoticeContent.trim().length > 70 ? '...' : ''),
                      content: adminNoticeContent.trim(),
                      targetTab: adminNoticeTargetTab,
                      ctaLabel: adminNoticeCtaLabel || '자세히 보기 ▶',
                      isPinned: false,
                    }
                    setNotices((prev) => [newNotice, ...prev])
                    setAdminNoticeTitle('')
                    setAdminNoticeContent('')
                    playSingingBowlSound()
                    showToast('📢 도량 새 공지사항이 성공적으로 등록되어 홈 화면에 반영되었습니다.')
                  }}
                  className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D3] space-y-2.5 text-xs"
                >
                  <div className="font-bold text-[#8A6510] flex items-center gap-1 text-xs">
                    <span>✏️</span>
                    <span>새 공지사항 작성하기</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10.5px] font-semibold text-[#6E6354] mb-1">
                        공지 분류
                      </label>
                      <select
                        value={adminNoticeCategory}
                        onChange={(e) => {
                          const cat = e.target.value
                          setAdminNoticeCategory(cat)
                          if (cat === '법회') {
                            setAdminNoticeTargetTab('lantern')
                            setAdminNoticeCtaLabel('소원등 켜고 축원 올리기 ▶')
                          } else if (cat === '불사') {
                            setAdminNoticeTargetTab('bulsa')
                            setAdminNoticeCtaLabel('소원 기와 · 위패 불사 보기 ▶')
                          } else {
                            setAdminNoticeTargetTab('bulsa')
                            setAdminNoticeCtaLabel('도량 참배 · 차담 예약하기 ▶')
                          }
                        }}
                        className="w-full p-2 rounded-xl bg-white border border-[#DDD4C4] text-xs font-semibold"
                      >
                        <option value="법회">법회 (초하루/특별법회/기도)</option>
                        <option value="불사">불사 (기와/단청/위패/인등)</option>
                        <option value="안내">안내 (도량참배/차담/종무소)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10.5px] font-semibold text-[#6E6354] mb-1">
                        연결 탭 (클릭 시 이동)
                      </label>
                      <select
                        value={adminNoticeTargetTab}
                        onChange={(e) => setAdminNoticeTargetTab(e.target.value)}
                        className="w-full p-2 rounded-xl bg-white border border-[#DDD4C4] text-xs font-semibold"
                      >
                        <option value="lantern">소원등 켜기 (대웅전 축원)</option>
                        <option value="bulsa">불사 안내 (위패/삼성각/차담)</option>
                        <option value="sutra">한줄 사경 (경전 정진)</option>
                        <option value="home">신행홈 (메인)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-semibold text-[#6E6354] mb-1">
                      공지 제목
                    </label>
                    <input
                      type="text"
                      value={adminNoticeTitle}
                      onChange={(e) => setAdminNoticeTitle(e.target.value)}
                      placeholder="예: 11월 보름 대웅전 특별 축원 안내"
                      required
                      className="w-full p-2 rounded-xl bg-white border border-[#DDD4C4] text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-semibold text-[#6E6354] mb-1">
                      상세 내용 (줄바꿈 가능)
                    </label>
                    <textarea
                      rows={3}
                      value={adminNoticeContent}
                      onChange={(e) => setAdminNoticeContent(e.target.value)}
                      placeholder="불자님들께 전할 도량 공지 내용을 상세히 적어주세요."
                      required
                      className="w-full p-2 rounded-xl bg-white border border-[#DDD4C4] text-xs leading-relaxed"
                    />
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-semibold text-[#6E6354] mb-1">
                      하단 바로가기 버튼 문구
                    </label>
                    <input
                      type="text"
                      value={adminNoticeCtaLabel}
                      onChange={(e) => setAdminNoticeCtaLabel(e.target.value)}
                      placeholder="예: 소원등 켜고 축원 올리기 ▶"
                      className="w-full p-2 rounded-xl bg-white border border-[#DDD4C4] text-xs font-medium"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#C59B27] to-[#AA8010] text-[#1B1815] font-extrabold text-xs shadow hover:brightness-105 active:scale-95 transition"
                  >
                    📢 소원사 공지사항 즉시 등록하기
                  </button>
                </form>

                {/* 등록된 공지사항 목록 및 삭제 제어 */}
                <div className="space-y-2 pt-1">
                  <div className="text-xs font-bold text-[#231F1C]">
                    등록된 공지 목록 (상단 순서대로 롤링 노출)
                  </div>
                  <div className="divide-y divide-[#EAE2D3] max-h-60 overflow-y-auto pr-1">
                    {notices.map((n, idx) => (
                      <div key={n.id || idx} className="py-2.5 flex items-start justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="px-1.5 py-0.2 rounded bg-amber-100 text-[#8A6510] text-[10px] font-bold">
                              {n.category}
                            </span>
                            <span className="text-[10px] text-[#8C8071] font-mono">
                              {n.date}
                            </span>
                          </div>
                          <div className="font-bold text-[#1B1815] truncate">
                            {n.title}
                          </div>
                          <p className="text-[11px] text-[#6E6354] truncate mt-0.5">
                            {n.summary || n.content}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`'${n.title}' 공지를 삭제하시겠습니까?`)) {
                              setNotices((prev) => prev.filter((item) => item.id !== n.id))
                              showToast('공지사항이 삭제되었습니다.')
                            }
                          }}
                          className="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-[10.5px] font-bold shrink-0 transition"
                        >
                          삭제
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ======================================================== */}
          {/* 4단계: 👑 4. 총괄(김철수) 전산 [극비 최고관제] */}
          {/* ======================================================== */}
          {isMaster && (
            <div id="sec-master" className="space-y-4 pt-6 border-t-2 border-[#D4AF37]">
              <div className="flex items-center justify-between pb-1.5 border-b border-[#D4AF37]/50">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F5D061] shadow-[0_0_8px_#F5D061]"></span>
                  <h3 className="font-serif-kr text-base font-extrabold text-[#1B1815] whitespace-nowrap">
                    👑 4. 총괄대표 전산
                  </h3>
                </div>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#1B1815] text-[#F5D061] font-black border border-[#F5D061] shrink-0">
                  총괄 전용
                </span>
              </div>

              {/* 상단 극비 안내 카드 */}
              <section className="rounded-2xl bg-gradient-to-br from-[#1C1814] to-[#2B2015] text-white p-4 sm:p-5 border-2 border-[#D4AF37] shadow-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#D4AF37] text-[#1B1815] font-black">
                    👑 최고 마스터 단독 관제 [극비]
                  </span>
                  <ShieldCheck className="w-5 h-5 text-[#F5D061]" />
                </div>
                <h2 className="font-serif-kr text-base sm:text-lg font-bold text-[#F5D061]">
                  제주AI파트너 총판 50% 사업권 & 총괄 정산 제어
                </h2>
                <p className="text-xs text-[#D6CEC2] leading-relaxed">
                  전국 50% 총판 사업권 및 총괄 10% 극비 마진, 전국 위원회 전체 통제 화면입니다. 사찰 본부 및 타 임직원에게 비공개됩니다.
                </p>
              </section>

              {/* 실입금액 기준 100% 완전 분배 체계 요율표 */}
              <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E6DEC8] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-kr font-bold text-sm">
                    전국 100% 수익 배분 체계 (실입금액 백분율 요율제)
                  </h3>
                  <span className="text-[10px] text-[#8C8071]">정산 자동화</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-[#1F1B17] to-[#2B231A] text-white border border-[#C59B27]/40 space-y-1">
                    <span className="text-[10.5px] text-[#F5D061] font-bold">1. 사찰 본부 & 대웅전 불사금 (50%)</span>
                    <p className="text-[10.5px] text-[#C5BBAE]">
                      입금액의 50%는 사찰 대웅전 불사금 및 사찰 기본 기금으로 사찰 통장에 원천 적립됩니다.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1">
                    <span className="text-[10.5px] text-[#8A6510] font-bold">2. 김철수 총괄대표 판권 (50%)</span>
                    <p className="text-[10.5px] text-[#6E6354]">
                      포교위원 추천 시 총괄 10% 극비 마진이 귀속되며, 전국 50% 총판 관리비로 정산됩니다.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E5D399] space-y-1">
                    <span className="text-[10.5px] text-[#8A6510] font-bold">3. 포교위원장 직추천 (40%)</span>
                    <p className="text-[10.5px] text-[#6E6354]">
                      포교위원장이 직접 신도를 인연 맺을 시 40%가 포교비로 정산됩니다.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E5D399] space-y-1">
                    <span className="text-[10.5px] text-[#8A6510] font-bold">4. 포교위원 직추천 (30%)</span>
                    <p className="text-[10.5px] text-[#6E6354]">
                      포교위원 30% + 직속 포교위원장 10% 오버라이딩 마진이 배분됩니다.
                    </p>
                  </div>
                </div>
              </section>

              {/* 신규 불사 접수 & 실시간 정산 시뮬레이터 */}
              <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E6DEC8] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Calculator className="w-4 h-4 text-[#8A6510]" />
                    <h3 className="font-serif-kr font-bold text-sm">
                      신규 불사 접수 & 실시간 자동 정산 실행
                    </h3>
                  </div>
                </div>
                <form onSubmit={handleAddSettlement} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={simBelieverName}
                      onChange={(e) => setSimBelieverName(e.target.value)}
                      placeholder="신도 성함 (예: 최선자)"
                      required
                      className="p-2 rounded-lg border border-[#D5C59B] bg-white text-xs"
                    />
                    <select
                      value={simItemType}
                      onChange={(e) => {
                        const val = e.target.value
                        setSimItemType(val)
                        if (val.includes('2기')) setSimAmount(4000000)
                        else if (val.includes('단청')) setSimAmount(1000000)
                        else if (val.includes('기와')) setSimAmount(100000)
                        else setSimAmount(2000000)
                      }}
                      className="p-2 rounded-lg border border-[#D5C59B] bg-white text-xs font-semibold"
                    >
                      <option value="생전예수재 황금위패 (1기)">생전예수재 황금위패 1기 (200만)</option>
                      <option value="조상 영가 흑색 영구위패 (1기)">흑색 영구위패 1기 (200만)</option>
                      <option value="조상 영가 부부 영구위패 (2기)">부부 영구위패 2기 (400만)</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={simAmount}
                      onChange={(e) => setSimAmount(Number(e.target.value))}
                      placeholder="입금액(원)"
                      required
                      className="p-2 rounded-lg border border-[#D5C59B] bg-white text-xs font-bold text-[#8A6510]"
                    />
                    <div className="p-2 rounded-lg border border-[#D5C59B] bg-[#F5EEDB] text-xs font-bold text-[#1B1815] flex items-center justify-between">
                      <span className="truncate">{getRecommenderName(simAgentCode)}</span>
                      <span className="text-[9.5px] text-emerald-800 shrink-0 font-bold">🔒 조직도 자동확정</span>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#8A6510] text-[#15120F] font-extrabold text-xs shadow hover:brightness-105 transition"
                  >
                    ⚡ 실시간 자동 정산 실행
                  </button>
                </form>
              </section>

              {/* 최근 위패 봉안 정산 원장 리스트 */}
              <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E6DEC8] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-kr font-bold text-sm">
                    최근 위패 봉안 정산 원장 ({settlements.length}건)
                  </h3>
                  <span className="text-[10px] text-[#8C8071]">실시간 분배 내역</span>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {settlements.slice(0, 10).map((s) => (
                    <div key={s.id} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#231F1C]">
                          {s.believer_name} 신도님 · {s.item_name}
                        </span>
                        <span className="font-extrabold text-[#8A6510]">
                          {s.total_amount?.toLocaleString()}원
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#8C8071] pt-1 border-t border-[#EAE2D3]">
                        <span>사찰 50%: {(s.total_amount * 0.5)?.toLocaleString()}원</span>
                        <span>추천인: {s.agent_1st_name || '소원사 본부'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 전국 소원사 포교위원회 계층 인연 조직도 전체 트리 */}
              <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E6DEC8] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Network className="w-4 h-4 text-[#8A6510]" />
                    <h3 className="font-serif-kr font-bold text-sm">
                      전국 소원사 포교위원회 전체 마스터 조직도
                    </h3>
                  </div>
                  <span className="text-[10px] text-[#8C8071]">전국 전체 트리</span>
                </div>
                <OrganizationTreeView members={members} rootCode={null} />
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
