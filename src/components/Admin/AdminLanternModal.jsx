import React from 'react'
import { CheckCircle2, Flame, X } from 'lucide-react'
import { PRAYER_CATEGORY_TEMPLATES } from '../../data/templeData'

export default function AdminLanternModal({
  lanternTargetMember,
  onClose,
  adminLanternType,
  setAdminLanternType,
  adminLanternCategory,
  setAdminLanternCategory,
  adminLanternWish,
  setAdminLanternWish,
  adminLanternPaid,
  setAdminLanternPaid,
  canMarkPaid = true,
  onSubmit,
}) {
  if (!lanternTargetMember) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in zoom-in-95 duration-150">
      <div className="bg-[#FAF8F5] text-[#231F1C] w-full max-w-lg rounded-3xl p-5 sm:p-7 shadow-2xl border-2 border-[#C59B27] space-y-4 my-auto">
        <div className="flex items-center justify-between pb-2 border-b border-[#E6DEC8]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#1B1815] text-[#F5D061] flex items-center justify-center font-bold text-sm shadow">
              🪔
            </div>
            <div>
              <h3 className="font-serif-kr font-bold text-base text-[#1B1815]">
                대웅전 소원등(인등) 정식 접수
              </h3>
              <p className="text-[11px] text-[#8C8071]">
                {lanternTargetMember.name} {lanternTargetMember.dharma_name ? `(${lanternTargetMember.dharma_name})` : ''} 불자님 (대웅전 사시예불 축원 연동)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white border border-[#DDD4C4] text-[#7A6E5E] hover:text-[#1B1815] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3.5 text-xs">
          {/* 소원등 종류 선택 */}
          <div>
            <label className="text-[11px] font-bold text-[#554E45] block mb-1">소원등 종류 선택</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'lantern_1d', label: '1일 소원등', price: '무료 (0원)' },
                { id: 'prayer_100d', label: '100일 특별기도', price: '맞춤상담' },
                { id: 'indeung_1yr', label: '1년 인등(가족등)', price: '맞춤상담' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAdminLanternType(t.id)}
                  className={`p-2.5 rounded-2xl text-center border transition ${
                    adminLanternType === t.id
                      ? 'bg-[#1B1815] text-[#F5D061] border-[#1B1815] font-bold shadow-md'
                      : 'bg-white text-[#555555] border-[#DDD4C4] hover:bg-[#FAF3DF]'
                  }`}
                >
                  <div className="text-[11px] font-bold">{t.label}</div>
                  <div className={`text-[10px] mt-0.5 ${t.id === 'lantern_1d' ? 'text-emerald-600 font-bold' : 'text-[#A69B8D]'}`}>
                    {t.price}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 소원 카테고리 6대 분야 */}
          <div>
            <label className="text-[11px] font-bold text-[#554E45] block mb-1">소원 기원 분야 (6대 발원)</label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                '가족건강',
                '사업번창',
                '학업/시험합격',
                '마음평안/소원성취',
                '자녀축복/취업성취',
                '액운소멸/무병장수',
              ].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setAdminLanternCategory(cat)
                    setAdminLanternWish(PRAYER_CATEGORY_TEMPLATES[cat] || '')
                  }}
                  className={`py-2 px-1.5 rounded-xl text-center text-[11px] border transition ${
                    adminLanternCategory === cat
                      ? 'bg-[#FAF3DF] text-[#7A5B0B] border-[#E8D4A2] font-bold shadow-xs'
                      : 'bg-white text-[#666666] border-[#DDD4C4] hover:bg-[#FAF8F5]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* 부처님 전 발원문 */}
          <div>
            <label className="text-[11px] font-bold text-[#554E45] block mb-1">부처님 전 축원 발원문</label>
            <textarea
              rows={3}
              value={adminLanternWish}
              onChange={(e) => setAdminLanternWish(e.target.value)}
              className="w-full p-3 rounded-2xl bg-white border border-[#DDD4C4] text-xs text-[#222222] focus:outline-none focus:border-[#C59B27] shadow-inner"
              placeholder="간절한 소원과 축원 내용을 작성하세요."
            />
          </div>

          {/* 보시금 납부 여부 */}
          {adminLanternType === 'lantern_1d' ? (
            <div className="p-3 rounded-2xl bg-emerald-50/90 border border-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-emerald-950 font-bold text-[11.5px]">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>1일 소원등은 매일 <strong>전액 무료(0원)</strong>로 밝혀집니다.</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-950 font-black">
                무료 발원
              </span>
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-white border border-[#E6DEC8] flex items-center justify-between">
              <div>
                <span className="font-bold text-[11px] text-[#554E45] block">보시금 납부 상태</span>
                <span className="text-[10px] text-[#8C8071]">
                  {canMarkPaid ? '사찰 정성 축원 봉안 (맞춤상담)' : '3등급은 입금대기까지만 접수 가능 (1·2등급 완료 확정)'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!canMarkPaid}
                  onClick={() => canMarkPaid && setAdminLanternPaid(true)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
                    !canMarkPaid
                      ? 'bg-[#F1ECE2] text-[#B3A899] border border-[#E5DEC9] cursor-not-allowed'
                      : adminLanternPaid
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'bg-[#FAF8F5] text-[#888888] border border-[#DDD4C4]'
                  }`}
                >
                  입금완료 ✅
                </button>
                <button
                  type="button"
                  onClick={() => setAdminLanternPaid(false)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
                    !canMarkPaid || !adminLanternPaid
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-[#FAF8F5] text-[#888888] border border-[#DDD4C4]'
                  }`}
                >
                  입금대기 ⏳
                </button>
              </div>
            </div>
          )}

          {/* 점등 버튼 */}
          <button
            type="button"
            onClick={onSubmit}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#C59B27] via-[#D4AF37] to-[#8A6510] text-[#1B1815] font-black text-sm shadow-md hover:brightness-105 transition flex items-center justify-center gap-2 mt-2"
          >
            <Flame className="w-4 h-4 text-amber-950" />
            <span>대웅전 부처님 전에 소원등 즉시 밝히기</span>
          </button>
        </div>
      </div>
    </div>
  )
}
