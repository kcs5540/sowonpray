import React from 'react'
import {
  Flame,
  Users,
  Settings,
  Copy,
  CheckCircle2,
  Award,
  Heart,
  ShieldCheck,
  Search,
  PlusCircle,
  UserPlus,
  Clock,
  Printer,
  X,
  Check,
  Trash2,
  Upload,
} from 'lucide-react'
import { computeZodiacAndGanji } from '../../lib/supabase'
import OrganizationTreeView from '../OrganizationTreeView'

export default function AdminTab({
  activeSasiPrayers,
  adminKPIs,
  adminMemberRoleFilter,
  adminMemberSearchQuery,
  adminMemberSort,
  adminMemberViewMode,
  adminNewDharma,
  adminNewName,
  adminNewParent,
  adminNewPhone,
  adminNewRole,
  adminRegMode,
  agents,
  currentUser,
  excelParsedRows,
  excelPasteText,
  filteredAdminMembers,
  filteredSettlements,
  getMemberPrayerAndPaymentInfo,
  getRecommenderName,
  handleAddFamilyRow,
  handleAddSettlement,
  handleAdminAddMember,
  handleBatchImportExcel,
  handleCopySettlementsReport,
  handleParseExcel,
  handleRegisterFamilyMember,
  handleRemoveFamilyRow,
  handleToggleSettlementStatus,
  handleUpdateFamilyRow,
  isExcelUploading,
  isLanternActive,
  isTempleAdmin,
  members,
  regBelieverAddress,
  regBelieverDharma,
  regBelieverName,
  regBelieverParent,
  regBelieverPhone,
  regFamilyList,
  regPrayerType,
  regWishText,
  sasiPrayedCheckedIds,
  setActiveTab,
  setAdminMemberRoleFilter,
  setAdminMemberSearchQuery,
  setAdminMemberSort,
  setAdminMemberViewMode,
  setAdminNewDharma,
  setAdminNewName,
  setAdminNewParent,
  setAdminNewPhone,
  setAdminNewRole,
  setAdminRegMode,
  setExcelPasteText,
  setMembers,
  setRegBelieverAddress,
  setRegBelieverDharma,
  setRegBelieverName,
  setRegBelieverParent,
  setRegBelieverPhone,
  setRegPrayerType,
  setRegWishText,
  setSelectedMemberDetail,
  setSettlementAgentFilter,
  setSettlementStatusFilter,
  setShowSasiPrintModal,
  setSimAmount,
  setSimBelieverName,
  setSimItemType,
  settlementAgentFilter,
  settlementStatusFilter,
  settlements,
  showToast,
  simAgentCode,
  simAmount,
  simBelieverName,
  simItemType,
  templeFund,
  totalAdmins,
  totalAgents,
  totalBelievers,
  totalMembers,
  totalPrayersCount,
  totalSettlementAmount,
}) {
  return (
    <main className="flex-1 flex flex-col gap-4 px-2 py-3.5">
      {/* 상단: 내정보 창으로 돌아가기 바 */}
      <div className="flex items-center justify-between pb-0.5">
        <button
          type="button"
          onClick={() => {
            setActiveTab('profile')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          className="text-xs font-bold text-[#8A6510] hover:text-[#C59B27] flex items-center gap-1.5 transition py-1 px-2 rounded-lg bg-[#FAF8F5] border border-[#DDD4C4]"
        >
          <span>← [내정보] 창으로 돌아가기</span>
        </button>
        <span className="text-[11px] text-[#A69B8D] font-medium">
          {isTempleAdmin ? '사찰 최고대표 관제' : '총괄 마스터 전용'}
        </span>
      </div>

      <section className="rounded-2xl bg-gradient-to-br from-[#1C1814] to-[#2C241C] text-white p-5 border border-[#C59B27]/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#F5D061]/20 text-[#F5D061] border border-[#F5D061]/40 font-bold">
            {isTempleAdmin
              ? '소원사 본부 최고대표 관제 · 양영문 창건주 회장 전산'
              : 'MASTER ADMIN · 총괄 포교본부 전산 (제주AI파트너)'}
          </span>
          <Settings className="w-4 h-4 text-[#F5D061]" />
        </div>

        {/* 단독 사찰 격리 체계 배지 (대표님 불변 원칙 1번 준수) */}
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-gradient-to-r from-emerald-950/70 via-[#1F291E] to-[#1C1814] border border-emerald-500/40 text-[11px] text-emerald-300">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="font-bold truncate">제주 소원사 본부 전산 격리 가동중</span>
            <span className="text-[10px] text-emerald-400/80 hidden sm:inline">(사찰 독립성 100% · 타 사찰 노출 차단)</span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-900/60 text-emerald-200 border border-emerald-600/40 font-mono font-bold shrink-0">
            temple_id: sowonsa
          </span>
        </div>

        <h2 className="font-serif-kr text-xl font-bold">
          {isTempleAdmin
            ? '소원사 사찰 본부 & 전국 위원회 총괄 정산 관제 센터'
            : '총괄 판권(50%) & 전국 위원회 정산 관제 센터'}
        </h2>
        <p className="text-xs text-[#D6CEC2] leading-relaxed">
          {isTempleAdmin
            ? '소원사 창건주 겸 신도회장(사찰 최고 대표책임자) 양영문 회장님의 사찰 본부 총괄 관제 센터입니다.'
            : '김철수 총괄 대표님의 50% 판권 기준, 사찰 불사금(50%) 및 포교위원장(40%) · 포교위원(30%) 판권 마진을 통합 관제합니다.'}
        </p>
        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-[#F5D061] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 shrink-0 text-[#F5D061]" />
          <span>
            <strong>[사찰 최고 보안 보장]</strong> 사찰 최고 대표책임자(창건주 회장님) 및 총괄 사업단만 열람 가능하며, 하위 포교위원에게는 일절 노출되지 않습니다.
          </span>
        </div>
      </section>

      {/* 실시간 통합 KPI 관제 대시보드 4종 카드 */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="p-3 rounded-xl bg-white border border-[#E6DEC8] shadow-sm">
          <div className="text-[10.5px] text-[#8C8071] font-semibold flex items-center justify-between">
            <span>총 등록 회원</span>
            <Users className="w-3.5 h-3.5 text-[#9A7418]" />
          </div>
          <div className="text-lg font-black text-[#1B1815] mt-1">
            {adminKPIs.totalMembers.toLocaleString()}<span className="text-xs font-normal text-[#8C8071] ml-0.5">명</span>
          </div>
          <div className="text-[10px] text-[#7A6E5E] mt-0.5 truncate">
            신도 {adminKPIs.totalBelievers} · 위원 {adminKPIs.totalAgents} · 본부 {adminKPIs.totalAdmins}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white border border-[#E6DEC8] shadow-sm">
          <div className="text-[10.5px] text-[#8C8071] font-semibold flex items-center justify-between">
            <span>사시예불 축원</span>
            <Flame className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-lg font-black text-amber-800 mt-1">
            {adminKPIs.totalPrayersCount}<span className="text-xs font-normal text-[#8C8071] ml-0.5">위</span>
          </div>
          <div className="text-[10px] text-emerald-700 font-bold mt-0.5 truncate">
            D-7 정진 · {sasiPrayedCheckedIds.size}위 회향완료
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white border border-[#E6DEC8] shadow-sm">
          <div className="text-[10.5px] text-[#8C8071] font-semibold flex items-center justify-between">
            <span>누적 불사 접수금</span>
            <Award className="w-3.5 h-3.5 text-[#C59B27]" />
          </div>
          <div className="text-lg font-black text-[#1B1815] mt-1 truncate">
            {(adminKPIs.totalSettlementAmount / 10000).toLocaleString()}<span className="text-xs font-normal text-[#8C8071] ml-0.5">만원</span>
          </div>
          <div className="text-[10px] text-[#7A6E5E] mt-0.5 truncate">
            총 {settlements.length}건 봉안 접수
          </div>
        </div>

        <div className="p-3 rounded-xl bg-gradient-to-br from-[#FFF9E6] to-[#FFF3CC] border border-[#E5D399] shadow-sm">
          <div className="text-[10.5px] text-[#8A6510] font-bold flex items-center justify-between">
            <span>소원사 사찰 귀속</span>
            <span className="text-xs font-bold text-[#8A6510]">卍</span>
          </div>
          <div className="text-lg font-black text-[#9A7418] mt-1 truncate">
            {(adminKPIs.templeFund / 10000).toLocaleString()}<span className="text-xs font-normal text-[#8A6510] ml-0.5">만원</span>
          </div>
          <div className="text-[10px] text-[#8A6510] font-semibold mt-0.5 truncate">
            실입금액 50% 사찰 계좌
          </div>
        </div>
      </section>

      {/* 오늘의 대웅전 사시예불 축원 명부 (7일 유효 신도 전용) 인쇄 관제 */}
      <section className="bg-gradient-to-r from-[#241E17] via-[#2F2417] to-[#1C160F] text-white rounded-2xl p-4 sm:p-5 border-2 border-[#D4AF37] shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-[#D4AF37] text-[#1B1815] text-[10.5px] font-extrabold whitespace-nowrap">
              대웅전 불단 축원용
            </span>
            <span className="text-xs text-[#F5D061] font-bold whitespace-nowrap">
              매일 오전 10:00 사시예불 실시간 연동
            </span>
          </div>
          <h3 className="font-serif-kr text-base sm:text-lg font-bold text-white break-keep">
            오늘의 사시예불 축원 명부 ({activeSasiPrayers.length}위 진행중)
          </h3>
          <p className="text-xs text-[#D6CEC2] mt-0.5 leading-relaxed break-keep">
            접수 후 7일 이내 정진 불자만 자동 추출됩니다. (금일 축원 체크: <strong>{sasiPrayedCheckedIds.size}위</strong>)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowSasiPrintModal(true)}
          className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#F5D061] to-[#D4AF37] text-[#1B1815] font-extrabold text-xs shadow-md hover:brightness-105 active:scale-95 transition flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>사시예불 명부 열기 & A4 인쇄</span>
        </button>
      </section>

      {/* 1. 신규 포교위원 / 회원 등록 및 10만 신도 고속 검색 관리 */}
      <section className="bg-white rounded-2xl p-5 shadow-sm border border-[#E6DEC8] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif-kr font-bold text-base">
              1. 통합 회원 & 포교위원회 DB 관리 ({members.length}명)
            </h3>
            <p className="text-[11px] text-[#8C8071] mt-0.5">
              10만 신도 대비 1초 실시간 검색 및 등급 관리
            </p>
          </div>
          <span className="text-xs text-[#9A7418] font-bold bg-[#FAF8F5] px-2.5 py-1 rounded-lg border border-[#E5DEC9]">
            포교위원 {agents.length}명 · 신도 {members.length - agents.length}명
          </span>
        </div>

        {/* 등록 방식 선택 탭: 1. 종무소 신도 & 가족사주 등록 | 2. 포교위원 등록 | 3. 기존 전산 엑셀 일괄 이관 */}
        <div className="flex items-center gap-1.5 p-1 bg-[#231F1C] rounded-xl border border-[#C59B27]/40 text-xs">
          <button
            type="button"
            onClick={() => setAdminRegMode('family')}
            className={`flex-1 py-2 px-2 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
              adminRegMode === 'family'
                ? 'bg-[#F5D061] text-[#1B1815] shadow'
                : 'text-[#D6CEC2] hover:text-white'
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-amber-700" />
            <span>🏮 종무소 신도 & 가족사주 등록 (현장/전화)</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminRegMode('quick')}
            className={`py-2 px-3 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
              adminRegMode === 'quick'
                ? 'bg-[#F5D061] text-[#1B1815] shadow'
                : 'text-[#D6CEC2] hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>⚡ 포교위원 등록</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminRegMode('excel')}
            className={`py-2 px-3 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
              adminRegMode === 'excel'
                ? 'bg-[#F5D061] text-[#1B1815] shadow'
                : 'text-[#D6CEC2] hover:text-white'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>📂 엑셀 일괄 이관</span>
          </button>
        </div>

        {/* 1) 종무소 현장/전화 접수용: 신도 및 가족 사주 전문 등록 폼 */}
        {adminRegMode === 'family' && (
          <form
            onSubmit={handleRegisterFamilyMember}
            className="p-4 rounded-xl bg-gradient-to-br from-[#FAF8F5] to-[#F5EFE6] border-2 border-[#D5C59B] space-y-3.5 shadow-sm"
          >
            <div className="flex items-center justify-between pb-1 border-b border-[#E6DEC8]">
              <div className="text-xs font-bold text-[#231F1C] flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-[#8A6510]" />
                <span>소원사 종무소 신도 & 가족 신적부(교적부) 등록</span>
              </div>
              <span className="text-[10.5px] text-[#8A6510] font-semibold">
                생년월일 입력 시 띠·간지 100% 자동 산출
              </span>
            </div>

            {/* 대표 신도 기본 인적사항 */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-[#6B5E4F]">1. 대표 신도 인적사항</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={regBelieverName}
                  onChange={(e) => setRegBelieverName(e.target.value)}
                  placeholder="대표 신도 성함 (예: 이정숙)"
                  required
                  className="px-3 py-2 rounded-lg bg-white border border-[#DDD4C4] text-xs font-bold"
                />
                <input
                  type="text"
                  value={regBelieverDharma}
                  onChange={(e) => setRegBelieverDharma(e.target.value)}
                  placeholder="법명 (예: 무량화)"
                  className="px-3 py-2 rounded-lg bg-white border border-[#DDD4C4] text-xs"
                />
                <input
                  type="tel"
                  value={regBelieverPhone}
                  onChange={(e) => setRegBelieverPhone(e.target.value)}
                  placeholder="휴대폰 번호 (예: 010-8234-1088)"
                  required
                  className="px-3 py-2 rounded-lg bg-white border border-[#DDD4C4] text-xs font-mono"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                <input
                  type="text"
                  value={regBelieverAddress}
                  onChange={(e) => setRegBelieverAddress(e.target.value)}
                  placeholder="거주지 주소 (예: 제주특별자치도 제주시 애월읍 애월로 12)"
                  className="px-3 py-2 rounded-lg bg-white border border-[#DDD4C4] text-xs"
                />
                <select
                  value={regBelieverParent}
                  onChange={(e) => setRegBelieverParent(e.target.value)}
                  className="px-2 py-2 rounded-lg bg-white border border-[#DDD4C4] text-xs font-semibold text-[#8A6510]"
                >
                  <option value="55570267">🏛️ 1. 본사 귀속: 양영문 창건주 회장 (55570267 · 사찰본부 직속)</option>
                  <option value="33065540">👑 2. 귀속: 김철수 총괄대표 (33065540 · 전국포교본부 / 자연유입)</option>
                  {agents
                    .filter((a) => a.code !== '55570267' && a.code !== '33065540')
                    .map((a) => (
                      <option key={a.code} value={a.code}>
                        귀속: {a.name} ({a.role === 'agent' ? '위원장' : '위원'})
                      </option>
                    ))}
                </select>
              </div>
            </div>

            {/* 가족 사주 및 간지 일괄 등록 표 */}
            <div className="space-y-2 pt-1 border-t border-[#E6DEC8]">
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-bold text-[#6B5E4F] flex items-center gap-1.5">
                  <span>2. 가족 사주 명단 (세주/배우자/자녀)</span>
                  <span className="text-[10px] text-[#8C8071]">
                    *축원 시 세주(가장)부터 자동 낭독됩니다.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAddFamilyRow}
                  className="px-2 py-1 rounded-lg bg-[#231F1C] text-[#F5D061] text-[10.5px] font-bold hover:bg-[#302A25] transition flex items-center gap-1"
                >
                  <PlusCircle className="w-3 h-3" />
                  <span>+ 가족 추가</span>
                </button>
              </div>

              <div className="space-y-1.5">
                {regFamilyList.map((f, idx) => {
                  const { ganji, animal } = computeZodiacAndGanji(f.birth_year || f.birth_date)
                  return (
                    <div
                      key={f.id || idx}
                      className="p-2 rounded-lg bg-white border border-[#DDD3C1] flex items-center gap-2 flex-wrap text-xs"
                    >
                      <select
                        value={f.relation}
                        onChange={(e) => handleUpdateFamilyRow(f.id, 'relation', e.target.value)}
                        className="px-2 py-1.5 rounded bg-[#FAF8F5] border border-[#DDD4C4] text-[11px] font-bold text-[#8A6510] shrink-0"
                      >
                        <option value="세주(가장)">세주(가장)</option>
                        <option value="배우자">배우자</option>
                        <option value="장남">장남</option>
                        <option value="차남">차남</option>
                        <option value="장녀">장녀</option>
                        <option value="차녀">차녀</option>
                        <option value="부">부(아버지)</option>
                        <option value="모">모(어머니)</option>
                        <option value="자녀">자녀</option>
                        <option value="가족">기타가족</option>
                      </select>

                      <input
                        type="text"
                        value={f.name}
                        onChange={(e) => handleUpdateFamilyRow(f.id, 'name', e.target.value)}
                        placeholder="성함"
                        className="w-24 px-2 py-1.5 rounded bg-white border border-[#DDD4C4] text-xs font-semibold"
                      />

                      <input
                        type="text"
                        value={f.dharma_name}
                        onChange={(e) => handleUpdateFamilyRow(f.id, 'dharma_name', e.target.value)}
                        placeholder="법명(선택)"
                        className="w-20 px-2 py-1.5 rounded bg-white border border-[#DDD4C4] text-xs"
                      />

                      <input
                        type="text"
                        value={f.birth_year}
                        onChange={(e) => handleUpdateFamilyRow(f.id, 'birth_year', e.target.value)}
                        placeholder="생년(예: 1959)"
                        className="w-24 px-2 py-1.5 rounded bg-white border border-[#DDD4C4] text-xs font-mono"
                      />

                      <select
                        value={f.lunar_solar}
                        onChange={(e) => handleUpdateFamilyRow(f.id, 'lunar_solar', e.target.value)}
                        className="px-1.5 py-1.5 rounded bg-[#FAF8F5] border border-[#DDD4C4] text-[11px]"
                      >
                        <option value="음력">음력</option>
                        <option value="양력">양력</option>
                      </select>

                      {/* 자동 계산된 육십간지 및 띠 배지 */}
                      <div className="flex-1 min-w-[130px] flex items-center gap-1.5">
                        {ganji ? (
                          <span className="px-2 py-1 rounded bg-[#FFF5DC] text-[#7A5B0B] border border-[#E8D4A2] font-bold text-[11px] animate-in fade-in">
                            {ganji} ({animal})
                          </span>
                        ) : (
                          <span className="text-[10px] text-[#A69B8D]">
                            생년 입력 시 간지 자동계산
                          </span>
                        )}
                      </div>

                      {regFamilyList.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveFamilyRow(f.id)}
                          className="p-1 rounded text-[#999999] hover:text-red-600 hover:bg-red-50 transition shrink-0"
                          title="가족 행 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* 3. 동시 기도 접수 (선택) */}
            <div className="space-y-1.5 pt-1 border-t border-[#E6DEC8]">
              <div className="text-[11px] font-bold text-[#6B5E4F]">
                3. 대웅전 기도 동시 접수 (선택사항)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={regPrayerType}
                  onChange={(e) => setRegPrayerType(e.target.value)}
                  className="px-2.5 py-2 rounded-lg bg-white border border-[#DDD4C4] text-xs font-bold text-[#8A6510]"
                >
                  <option value="none">기도 동시 접수 없음 (신적부만 등록)</option>
                  <option value="indeung_1yr">🏮 대웅전 1년 인등 (가족등 · 365일 정진)</option>
                  <option value="prayer_100d">📿 100일 특별기도 (D-100일 정진)</option>
                  <option value="lantern_1d">🪔 1일 소원등 (사시예불 당일 축원)</option>
                  <option value="jesujae">⚱️ 생전예수재 황금위패 봉안</option>
                </select>
                {regPrayerType !== 'none' && (
                  <input
                    type="text"
                    value={regWishText}
                    onChange={(e) => setRegWishText(e.target.value)}
                    placeholder="발원문 (예: 온 가족 무병장수 및 사업번창 발원)"
                    className="px-3 py-2 rounded-lg bg-white border border-[#DDD4C4] text-xs"
                  />
                )}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#C59B27] via-[#8A6510] to-[#231F1C] text-[#FAF8F5] font-extrabold text-xs shadow-md hover:brightness-105 active:scale-98 transition flex items-center justify-center gap-1.5"
            >
              <span>卍 소원사 종무전산에 가족 신적부 등록하기</span>
            </button>
          </form>
        )}

        {/* 2) 포교위원 빠른 등록 폼 */}
        {adminRegMode === 'quick' && (
          <form
            onSubmit={handleAdminAddMember}
            className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] space-y-2.5"
          >
            <div className="text-xs font-bold text-[#231F1C] flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-[#9A7418]" />
              <span>신규 포교위원 빠른 등록 (초기비번: 0000)</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={adminNewName}
                onChange={(e) => setAdminNewName(e.target.value)}
                placeholder="성함 (예: 홍길동)"
                className="px-3 py-2 rounded-lg bg-white border border-[#DDD4C4] text-xs"
              />
              <input
                type="text"
                value={adminNewDharma}
                onChange={(e) => setAdminNewDharma(e.target.value)}
                placeholder="법명 (예: 보현심)"
                className="px-3 py-2 rounded-lg bg-white border border-[#DDD4C4] text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="tel"
                value={adminNewPhone}
                onChange={(e) => setAdminNewPhone(e.target.value)}
                placeholder="전화번호"
                className="px-3 py-2 rounded-lg bg-white border border-[#DDD4C4] text-xs"
              />
              <select
                value={adminNewRole}
                onChange={(e) => setAdminNewRole(e.target.value)}
                className="px-2 py-2 rounded-lg bg-white border border-[#DDD4C4] text-xs font-semibold"
              >
                <option value="agent">포교위원장 등록 (40%)</option>
                <option value="committee_member">포교위원 등록 (30%)</option>
                <option value="believer">일반신도 등록</option>
              </select>
              <select
                value={adminNewParent}
                onChange={(e) => setAdminNewParent(e.target.value)}
                className="px-2 py-2 rounded-lg bg-white border border-[#DDD4C4] text-xs"
              >
                {agents.map((a) => (
                  <option key={a.code} value={a.code}>
                    추천: {a.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#231F1C] text-[#F5D061] font-bold text-xs hover:bg-[#302A25] transition"
            >
              + 포교위원 DB에 즉시 등록하기
            </button>
          </form>
        )}

        {/* 3) 기존 전산 엑셀 일괄 이관 마법사 */}
        {adminRegMode === 'excel' && (
          <div className="p-4 rounded-xl bg-white border-2 border-dashed border-[#D5C59B] space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-[#E6DEC8]">
              <div className="text-xs font-bold text-[#231F1C] flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-[#8A6510]" />
                <span>기존 사찰 전산(모아소프트 등) 신도 명부 엑셀 일괄 이관</span>
              </div>
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-bold">
                복사 & 붙여넣기 원터치 이관
              </span>
            </div>

            <p className="text-xs text-[#554E45] leading-relaxed">
              기존 전산에서 다운로드받은 엑셀 파일의 내용(이름, 전화번호, 법명, 주소)을 복사(Ctrl+C)하여 아래 칸에 그대로 붙여넣기(Ctrl+V) 하세요.
            </p>

            <textarea
              rows={4}
              value={excelPasteText}
              onChange={(e) => setExcelPasteText(e.target.value)}
              placeholder="예시 (엑셀에서 복사해 붙여넣기):&#10;홍길동	010-1234-5678	보현심	제주특별자치도 제주시&#10;김철수	010-9876-5432	법륜	제주특별자치도 서귀포시"
              className="w-full p-2.5 rounded-lg bg-[#FAF8F5] border border-[#DDD4C4] text-xs font-mono placeholder:text-[#AAAAAA] focus:outline-none focus:border-[#C59B27]"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleParseExcel}
                className="px-4 py-2 rounded-lg bg-[#231F1C] text-[#F5D061] text-xs font-bold hover:bg-[#302A25] transition"
              >
                1. 데이터 분석 및 미리보기
              </button>
              {excelParsedRows.length > 0 && (
                <button
                  type="button"
                  onClick={handleBatchImportExcel}
                  disabled={isExcelUploading}
                  className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 transition flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    2. {excelParsedRows.length}명 소원사 DB로 즉시 일괄 등록
                  </span>
                </button>
              )}
            </div>

            {excelParsedRows.length > 0 && (
              <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#DDD4C4] space-y-1.5 max-h-48 overflow-y-auto">
                <div className="text-[11px] font-bold text-[#8A6510]">
                  분석된 신도 미리보기 (총 {excelParsedRows.length}명):
                </div>
                <div className="space-y-1 text-xs">
                  {excelParsedRows.slice(0, 5).map((r, i) => (
                    <div key={i} className="flex items-center gap-2 text-[#444444]">
                      <span className="font-bold text-[#111111]">{r.name}</span>
                      <span>{r.phone}</span>
                      {r.dharma_name && <span className="text-[#8A6510]">({r.dharma_name})</span>}
                      <span className="text-[#888888] truncate">{r.address}</span>
                    </div>
                  ))}
                  {excelParsedRows.length > 5 && (
                    <div className="text-[10px] text-[#888888]">
                      ... 외 {excelParsedRows.length - 5}명
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 p-1 bg-[#231F1C] rounded-xl border border-[#C59B27]/40">
          <button
            type="button"
            onClick={() => setAdminMemberViewMode('tree')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              adminMemberViewMode === 'tree'
                ? 'bg-[#F5D061] text-[#1B1815] shadow'
                : 'text-[#D6CEC2] hover:text-white'
            }`}
          >
            <span>🌳 전국 포교 계보 조직도 (Tree)</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminMemberViewMode('list')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              adminMemberViewMode === 'list'
                ? 'bg-[#F5D061] text-[#1B1815] shadow'
                : 'text-[#D6CEC2] hover:text-white'
            }`}
          >
            <span>📋 10만 신도 고속 검색 목록형</span>
          </button>
        </div>

        {adminMemberViewMode === 'tree' ? (
          <OrganizationTreeView
            members={members}
            rootCode={null}
            activeAgentCode={currentUser?.code}
            onSelectMember={(m) => {
              setSelectedMemberDetail(m)
            }}
          />
        ) : (
          /* 10만 신도 대비 1초 고속 검색 엔진 및 목록 */
          <div className="space-y-3">
            {/* 실시간 검색창 */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#8C8071] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={adminMemberSearchQuery}
                onChange={(e) => setAdminMemberSearchQuery(e.target.value)}
                placeholder="성함, 법명, 남편(세주)/가족 이름, 전화번호 뒷4자리, 고유코드, 주소 검색 (10만 신도 1초 검색)"
                className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#D5C59B] text-xs placeholder:text-[#A89D8E] focus:outline-none focus:border-[#C59B27] shadow-inner"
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

            {/* 등급별 필터 칩 & 정렬 드롭다운 */}
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 text-[11px]">
                {[
                  { id: 'all', label: `전체 (${members.length})` },
                  {
                    id: 'lantern_active',
                    label: `🔥 점등 (${members.filter((m) => getMemberPrayerAndPaymentInfo(m).isLanternActive).length})`,
                  },
                  {
                    id: 'lantern_off',
                    label: `⚪ 소등 (${members.filter((m) => !getMemberPrayerAndPaymentInfo(m).isLanternActive).length})`,
                  },
                  { id: 'committee_member', label: `포교위원 (${members.filter((m) => m.role === 'committee_member').length})` },
                  { id: 'agent', label: `위원장 (${members.filter((m) => m.role === 'agent').length})` },
                  { id: 'believer', label: `일반신도 (${members.filter((m) => m.role === 'believer').length})` },
                  { id: 'admin', label: `본부임원 (${members.filter((m) => m.role === 'temple_admin' || m.role === 'master').length})` },
                ].map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setAdminMemberRoleFilter(chip.id)}
                    className={`px-2.5 py-1 rounded-lg font-bold whitespace-nowrap transition ${
                      adminMemberRoleFilter === chip.id
                        ? 'bg-[#1B1815] text-[#F5D061] shadow-sm'
                        : 'bg-[#FAF8F5] text-[#6B6155] border border-[#DDD4C4] hover:bg-white'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <select
                value={adminMemberSort}
                onChange={(e) => setAdminMemberSort(e.target.value)}
                className="px-2 py-1 rounded-lg bg-white border border-[#DDD4C4] text-[11px] font-semibold text-[#231F1C] ml-auto shrink-0"
              >
                <option value="latest">최신 등록순</option>
                <option value="name">성함 가나다순</option>
                <option value="merit">공덕(기도) 많은순</option>
              </select>
            </div>

            <div className="text-[11px] text-[#7A6E5E] flex justify-between items-center px-1">
              <span>검색 결과: <strong>{filteredAdminMembers.length}명</strong></span>
              {adminMemberSearchQuery && (
                <span className="text-[#8A6510]">검색어: “{adminMemberSearchQuery}”</span>
              )}
            </div>

            {/* 등록된 회원 목록 */}
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {filteredAdminMembers.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#8C8071] border border-dashed border-[#DDD4C4] rounded-xl">
                  일치하는 신도 또는 포교위원이 없습니다.
                </div>
              ) : (
                filteredAdminMembers.map((m) => (
                  <div
                    key={m.code}
                    className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] hover:border-[#D5C59B] transition flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-[#231F1C]">
                          {m.name} {m.dharma_name ? `(${m.dharma_name})` : ''}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 border border-amber-300 font-semibold">
                          공덕 {Number(m.merit_count || 0).toLocaleString()}
                        </span>
                        {m._matchedFamily && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-100 text-purple-900 border border-purple-300 font-bold flex items-center gap-0.5">
                            <span>가족일치:</span>
                            <strong>{m._matchedFamily.name}</strong>
                            <span className="text-purple-700">({m._matchedFamily.relation})</span>
                          </span>
                        )}
                        {m.family_members && m.family_members.length > 0 && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-900 border border-amber-200 font-medium">
                            가족 {m.family_members.length}인
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#786E63] truncate mt-0.5">
                        {m.phone} {m.address ? `· ${m.address}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedMemberDetail(m)}
                        className="px-2 py-1 rounded-lg bg-white hover:bg-[#FAF8F5] border border-[#D5C59B] text-[11px] font-bold text-[#8A6510] transition"
                      >
                        상세보기
                      </button>
                      <select
                        value={m.role}
                        onChange={(e) => {
                          const nextRole = e.target.value
                          setMembers((prev) =>
                            prev.map((item) =>
                              item.code === m.code ? { ...item, role: nextRole } : item
                            )
                          )
                          showToast(`${m.name}님의 회원 등급이 변경되었습니다.`)
                        }}
                        className="px-2 py-1 rounded-lg bg-white border border-[#D5C59B] text-[11px] font-bold text-[#231F1C]"
                      >
                        <option value="believer">일반신도</option>
                        <option value="committee_member">포교위원 (30%)</option>
                        <option value="agent">포교위원장 (40%)</option>
                        <option value="temple_admin">창건주·신도회장 본부</option>
                        <option value="master">총괄 포교위원장 (제주AI파트너)</option>
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </section>

      {/* 2. 총괄 판권(50%) 및 전국 위원회 백분율 요율제 배분 체계 */}
      <section className="bg-white rounded-2xl p-5 shadow-sm border border-[#E6DEC8] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif-kr font-bold text-base">
              2. 실입금액 기준 백분율(%) 배분 체계
            </h3>
            <span className="text-[11px] text-[#8C8071]">
              전액 일시납 · 분납(할부) 완벽 대응 실시간 자동 정산
            </span>
          </div>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
            실입금액의 100%
          </span>
        </div>

        <div className="space-y-2.5 text-xs">
          {/* 1. 총괄 대표님 직속 성사 */}
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#1F1B17] to-[#2B231A] text-white border border-[#C59B27]/40 space-y-1">
            <div className="flex justify-between items-center font-bold">
              <span className="text-[#F5D061] flex items-center gap-1">
                <span>👑</span>
                <span>① 김철수 총괄 직속 성사 (산하 위원 없는 라인)</span>
              </span>
              <span className="text-base text-[#F5D061]">실입금액의 50% (전액)</span>
            </div>
            <p className="text-[11px] text-[#C5BBAE]">
              산하에 포교위원장/포교위원이 없는 라인에서 성사 시, 50% 총판 풀 전액이 김철수 총괄 수당으로 귀속됩니다.
            </p>
          </div>

          {/* 2. 포교위원장 성사 시 */}
          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] space-y-1.5">
            <div className="flex justify-between items-center font-bold text-[#231F1C]">
              <span className="text-emerald-800 flex items-center gap-1">
                <span>🌿</span>
                <span>② 포교위원장(40%) 직접 성사 시</span>
              </span>
              <span className="text-xs text-[#7A6E5E]">총 50% 판권 풀 집행</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
              <div className="p-2.5 rounded-lg bg-white border border-[#E4DDD0]">
                <span className="text-[#6B6155] block">포교위원장 지급:</span>
                <strong className="text-[#1B1815] text-xs">실입금액의 40%</strong>
                <span className="text-[10px] text-[#8C8071] block mt-0.5">직접 추천 포교비</span>
              </div>
              <div className="p-2.5 rounded-lg bg-[#FFF9E6] border border-[#E5D399]">
                <span className="text-[#8A6510] block font-bold">총괄 오버라이딩 마진:</span>
                <strong className="text-[#9A7418] text-xs">+실입금액의 10%</strong>
                <span className="text-[10px] text-[#8A6510] block mt-0.5">총괄 관리 지도비</span>
              </div>
            </div>
            <p className="text-[10.5px] text-[#8C8071]">
              ※ 포교위원장에게는 본인 포교비 40%만 표기되며, 총괄 10% 마진은 철저히 비공개됩니다.
            </p>
          </div>

          {/* 3. 포교위원 성사 시 */}
          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] space-y-1.5">
            <div className="flex justify-between items-center font-bold text-[#231F1C]">
              <span className="text-teal-800 flex items-center gap-1">
                <span>🌱</span>
                <span>③ 산하 포교위원(30%) 성사 시</span>
              </span>
              <span className="text-xs text-[#7A6E5E]">총 50% 판권 풀 집행</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-[11px] pt-1">
              <div className="p-2 rounded-lg bg-white border border-[#E4DDD0]">
                <span className="text-[#6B6155] block">포교위원:</span>
                <strong className="text-[#1B1815]">30%</strong>
                <span className="text-[9.5px] text-[#8C8071] block">직접 추천</span>
              </div>
              <div className="p-2 rounded-lg bg-white border border-[#E4DDD0]">
                <span className="text-[#6B6155] block">상위위원장:</span>
                <strong className="text-[#1B1815]">10%</strong>
                <span className="text-[9.5px] text-[#8C8071] block">관리 지도비</span>
              </div>
              <div className="p-2 rounded-lg bg-[#FFF9E6] border border-[#E5D399]">
                <span className="text-[#8A6510] block font-bold">총괄마진:</span>
                <strong className="text-[#9A7418]">+10%</strong>
                <span className="text-[9.5px] text-[#8A6510] block">총괄 관리비</span>
              </div>
            </div>
            <p className="text-[10.5px] text-[#8C8071]">
              ※ 포교위원(30%)과 위원장(10% 관리비)은 40% 안에서만 인지하며, 총괄 10% 마진은 일절 노출되지 않습니다.
            </p>
          </div>

          {/* 4. 제주 소원사 사찰 불사금 */}
          <div className="p-3 rounded-xl bg-[#231F1C] text-white flex justify-between items-center text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <span>卍</span>
              <span>제주 소원사 사찰 봉안 불사금 (소원사 공식 계좌 귀속)</span>
            </span>
            <span className="text-[#F5D061]">실입금액의 50% 고정</span>
          </div>
        </div>
      </section>

      {/* 3. 신규 위패 봉안 정산 시뮬레이터 */}
      <form
        onSubmit={handleAddSettlement}
        className="bg-white rounded-2xl p-5 shadow-sm border border-[#E6DEC8] space-y-3.5"
      >
        <h3 className="font-serif-kr font-bold text-base">
          3. 신규 위패 봉안 전산 입력 (자동 계보 정산)
        </h3>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-bold text-[#3D3630] mb-1">
              봉안 신도 성함
            </label>
            <input
              type="text"
              value={simBelieverName}
              onChange={(e) => setSimBelieverName(e.target.value)}
              placeholder="예: 정주영 (원력보살)"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#DDD4C4] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#3D3630] mb-1">
              직접 성사 유치 위원 (1차 30% · 조직도 고정)
            </label>
            <div className="w-full px-3 py-2 rounded-xl bg-[#F0EAE1] border border-[#DDD4C4] text-xs font-bold text-[#3D3630] flex items-center justify-between">
              <span>{getRecommenderName(simAgentCode)}</span>
              <span className="text-[10px] text-emerald-800 font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-200">
                🔒 조직도 자동 확정
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-bold text-[#3D3630] mb-1">
              봉안 · 불사 품목 구분
            </label>
            <select
              value={simItemType}
              onChange={(e) => {
                const val = e.target.value
                setSimItemType(val)
                if (val.includes('2기')) setSimAmount(4000000)
                else if (val.includes('기둥·단청')) setSimAmount(1000000)
                else if (val.includes('소원기와')) setSimAmount(100000)
                else setSimAmount(2000000)
              }}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#DDD4C4] text-xs"
            >
              <option value="생전예수재 황금위패 (1기)">생전예수재 황금위패 (1기)</option>
              <option value="조상 영가 흑색 영구위패 (1기)">조상 영가 흑색 영구위패 (1기)</option>
              <option value="조상 영가 부부 영구위패 (2기)">조상 영가 부부 영구위패 (2기)</option>
              <option value="삼성각 가족 영구축원 명패 (1구좌)">삼성각 가족 영구축원 명패 (1구좌)</option>
              <option value="삼성각 대들보·기둥·단청 불사">삼성각 대들보·기둥·단청 불사</option>
              <option value="삼성각 건립 소원기와 (1장)">삼성각 건립 소원기와 (1장)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#3D3630] mb-1">
              봉안 금액 (원)
            </label>
            <input
              type="number"
              step="100000"
              value={simAmount}
              onChange={(e) => setSimAmount(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#DDD4C4] text-xs font-bold"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-[#231F1C] text-[#F5D061] font-bold text-xs border border-[#C59B27] hover:bg-[#302A25] transition flex items-center justify-center gap-1.5"
        >
          <PlusCircle className="w-4 h-4" />
          <span>위패 봉안 등록 및 1·2·3차 수당 자동 산출</span>
        </button>
      </form>

      {/* 4. 위패 봉안 정산 원장 리스트 고도화 */}
      <section className="bg-white rounded-2xl p-5 shadow-sm border border-[#E6DEC8] space-y-3.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="font-serif-kr font-bold text-base">
              4. 위패 봉안 수당 정산 원장 ({filteredSettlements.length}건)
            </h3>
            <span className="text-[11px] text-[#8C8071]">
              지급상태 원클릭 토글 및 수령자별 필터링
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopySettlementsReport}
            className="px-2.5 py-1.5 rounded-lg bg-[#FAF8F5] hover:bg-white border border-[#D5C59B] text-[11px] font-bold text-[#8A6510] flex items-center gap-1 transition"
            title="카카오톡 및 장부 보고용 텍스트 복사"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>정산집계표 복사</span>
          </button>
        </div>

        {/* 정산 원장 상태 & 포교사 필터 */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <select
            value={settlementStatusFilter}
            onChange={(e) => setSettlementStatusFilter(e.target.value)}
            className="px-2.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#DDD4C4] font-semibold text-[#231F1C]"
          >
            <option value="all">전체 지급상태 ({settlements.length}건)</option>
            <option value="confirmed">수당확정 / 미지급 ({settlements.filter((s) => s.payment_status === 'confirmed').length}건)</option>
            <option value="settled">정산지급완료 ({settlements.filter((s) => s.payment_status === 'settled').length}건)</option>
          </select>

          <select
            value={settlementAgentFilter}
            onChange={(e) => setSettlementAgentFilter(e.target.value)}
            className="px-2.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#DDD4C4] font-semibold text-[#231F1C]"
          >
            <option value="all">전체 유치 포교사</option>
            {agents.map((a) => (
              <option key={a.code} value={a.code}>
                유치: {a.name} ({a.code})
              </option>
            ))}
          </select>
        </div>

        {/* 정산 원장 리스트 */}
        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {filteredSettlements.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#8C8071] border border-dashed border-[#DDD4C4] rounded-xl">
              해당 조건에 일치하는 정산 내역이 없습니다.
            </div>
          ) : (
            filteredSettlements.map((s) => {
              const is1stKim = s.agent_1st_code === '33065540'
              const is1stMember =
                s.agent_1st_code === '91010002' ||
                (s.agent_1st_name &&
                  s.agent_1st_name.includes('포교위원') &&
                  !s.agent_1st_name.includes('위원장'))
              const templeAmt = Math.round(s.total_amount * 0.5)
              const agent1Amt = is1stKim
                ? Math.round(s.total_amount * 0.5)
                : is1stMember
                ? Math.round(s.total_amount * 0.3)
                : Math.round(s.total_amount * 0.4)
              const agent2Amt = is1stMember ? Math.round(s.total_amount * 0.1) : 0
              const masterAmt = is1stKim
                ? Math.round(s.total_amount * 0.5)
                : Math.round(s.total_amount * 0.1)

              const isSettled = s.payment_status === 'settled'

              return (
                <div
                  key={s.id}
                  className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9] space-y-2.5 hover:border-[#D5C59B] transition"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-[#231F1C]">
                        {s.believer_name} 신도님
                      </span>
                      <span className="text-[11px] text-[#8A6510] font-semibold ml-1.5">
                        · {s.item_name}
                      </span>
                    </div>
                    <span className="text-xs font-extrabold text-[#231F1C]">
                      {s.total_amount.toLocaleString()}원
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-[11px] bg-white p-2.5 rounded-lg border border-[#EFE9DD]">
                    <div>
                      <span className="text-[#786E63] block">사찰 귀속(50%):</span>
                      <strong className="text-[#231F1C]">{templeAmt.toLocaleString()}원</strong>
                    </div>
                    <div>
                      <span className="text-[#786E63] block">포교단 집행:</span>
                      <strong className="text-[#231F1C]">
                        {is1stKim
                          ? `직속 ${agent1Amt.toLocaleString()}원`
                          : is1stMember
                          ? `위원 ${agent1Amt.toLocaleString()}원 + 관리 ${agent2Amt.toLocaleString()}원`
                          : `위원장 ${agent1Amt.toLocaleString()}원 (40%)`}
                      </strong>
                    </div>
                    <div className="bg-[#FFF9E6] p-1 rounded border border-[#E5D399]/60">
                      <span className="text-[#8A6510] block font-bold">총괄 마진(김철수):</span>
                      <strong className="text-[#9A7418]">
                        +{masterAmt.toLocaleString()}원 ({is1stKim ? '50%' : '10%'})
                      </strong>
                    </div>
                  </div>

                  <div className="text-[10.5px] text-[#786E63] px-1 flex justify-between">
                    <span>직접유치: {s.agent_1st_name}</span>
                    {s.agent_2nd_name && s.agent_2nd_name !== '-' && (
                      <span>상위관리: {s.agent_2nd_name}</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[#EAE2D3]">
                    <span className="text-[#8C7A5B]">접수일: {s.created_at}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleSettlementStatus(s.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold flex items-center gap-1 transition shadow-sm ${
                        isSettled
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200'
                          : 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200'
                      }`}
                      title="클릭하여 지급완료/수당확정 상태 전환"
                    >
                      {isSettled ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" />
                          <span>정산지급완료</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3 text-amber-700" />
                          <span>수당확정 (미지급)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </section>
    </main>
  )
}
