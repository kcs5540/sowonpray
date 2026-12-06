import React, { useState, useEffect, useMemo } from 'react'
import { getMemberBadgeLabel, getMemberDisplayTitle } from '../lib/memberDisplay'

// ============================================================================
// 포교자 회원유치 조직도 트리 뷰 (MetaFastest 스타일 모바일 계층 트리)
// ============================================================================
export default function OrganizationTreeView({
  members,
  rootCode = null,
  activeAgentCode = null,
  title = '포교자 회원유치 조직도 (Tree View)',
  onSelectMember,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedCodes, setExpandedCodes] = useState(() => {
    // 기본적으로 상위 계보 노드(김철수, 양영문, 유광수, 오수미 등)를 모두 펼쳐둠
    const topCodes = members
      .filter(
        (m) =>
          !m.parent_code ||
          m.role === 'master' ||
          m.role === 'temple_admin' ||
          m.role === 'agent' ||
          m.code === '33065540' ||
          m.code === '55570267' ||
          m.code === '53872248'
      )
      .map((m) => m.code)
    return new Set(topCodes)
  })

  // 멤버 데이터가 클라우드에서 동기화될 때 상위 계보 노드 자동 펼침 유지
  useEffect(() => {
    if (members && members.length > 0) {
      setExpandedCodes((prev) => {
        const next = new Set(prev)
        members.forEach((m) => {
          if (
            !m.parent_code ||
            m.role === 'master' ||
            m.role === 'temple_admin' ||
            m.role === 'agent' ||
            m.code === '33065540' ||
            m.code === '55570267' ||
            m.code === '53872248'
          ) {
            next.add(m.code)
          }
        })
        return next
      })
    }
  }, [members])

  // 검색어가 있을 때 매칭되는 멤버 및 상위 부모 노드 자동 펼침
  useEffect(() => {
    if (!searchQuery.trim()) return
    const q = searchQuery.trim().toLowerCase()
    const matched = members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.dharma_name && m.dharma_name.toLowerCase().includes(q)) ||
        m.code.includes(q) ||
        (m.phone && m.phone.includes(q))
    )
    const toExpand = new Set(expandedCodes)
    matched.forEach((m) => {
      let curr = m
      while (curr && curr.parent_code) {
        toExpand.add(curr.parent_code)
        curr = members.find((p) => p.code === curr.parent_code)
      }
      toExpand.add(m.code)
    })
    setExpandedCodes(toExpand)
  }, [searchQuery])

  const toggleExpand = (code) => {
    setExpandedCodes((prev) => {
      const next = new Set(prev)
      if (next.has(code)) {
        next.delete(code)
      } else {
        next.add(code)
      }
      return next
    })
  }

  const expandAll = () => {
    setExpandedCodes(new Set(members.map((m) => m.code)))
  }

  const collapseAll = () => {
    setExpandedCodes(new Set())
  }

  const isAllExpanded = expandedCodes.size >= Math.max(1, Math.floor(members.length / 3))

  const handleToggleAll = () => {
    if (isAllExpanded) {
      collapseAll()
    } else {
      expandAll()
    }
  }

  // 자식 노드 맵 (parent_code -> children[])
  const childrenMap = useMemo(() => {
    const map = {}
    members.forEach((m) => {
      const parent = m.parent_code || '__ROOT__'
      if (!map[parent]) map[parent] = []
      map[parent].push(m)
    })
    return map
  }, [members])

  // 렌더링 시작할 루트 노드들
  const rootNodes = useMemo(() => {
    if (rootCode) {
      const found = members.find((m) => m.code === rootCode)
      return found ? [found] : []
    }
    // [옵션 A] 창건주·신도회장 본부(!m.parent_code)를 최상위 단일 뿌리로 모시고, 그 직속으로 김철수 총괄위원장 단독 배치
    const roots = members.filter((m) => !m.parent_code)
    return roots.length ? roots : [members[0]]
  }, [members, rootCode])

  // 개별 노드 렌더러
  const renderNode = (node, depth = 0) => {
    const children = childrenMap[node.code] || []
    const hasChildren = children.length > 0
    const isExpanded = expandedCodes.has(node.code)
    const isMatched =
      searchQuery.trim() &&
      (node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (node.dharma_name && node.dharma_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        node.code.includes(searchQuery))

    // 역할/직책별 배지 라벨 및 스타일 (DB display_title 우선, 없으면 포교/일반 신분 표시)
    const getRoleBadge = (targetNode) => {
      const customTitle = getMemberDisplayTitle(targetNode)
      if (customTitle) {
        return { label: customTitle, bg: 'bg-[#8A6510] text-white' }
      }
      const role = targetNode?.role
      switch (role) {
        case 'master':
          return { label: '포교위원장', bg: 'bg-[#C59B27] text-[#120F0D]' }
        case 'agent':
        case 'committee_head':
          return { label: '포교위원장', bg: 'bg-emerald-700 text-white' }
        case 'committee_member':
          return { label: '포교위원', bg: 'bg-teal-700 text-white' }
        case 'believer':
        default:
          return { label: getMemberBadgeLabel(targetNode), bg: 'bg-[#2E2822] text-[#D8CFBF]' }
      }
    }
    const roleBadge = getRoleBadge(node)

    return (
      <div key={node.code} className="select-none text-left">
        <div
          onClick={() => {
            if (hasChildren) toggleExpand(node.code)
            if (onSelectMember) onSelectMember(node)
          }}
          style={{ paddingLeft: `${depth * 15 + 6}px` }}
          className={`py-1.5 pr-2 rounded-lg flex items-center justify-between gap-1.5 transition cursor-pointer ${
            isMatched
              ? 'bg-[#C59B27]/30 border border-[#F5D061]'
              : node.code === activeAgentCode
              ? 'bg-white/10 border border-[#C59B27]/40'
              : 'hover:bg-white/5'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {hasChildren ? (
              <span className="w-4 h-4 flex items-center justify-center text-[#F5D061] shrink-0 font-bold text-[10px]">
                {isExpanded ? '▼' : '▶'}
              </span>
            ) : (
              <span className="w-4 h-4 flex items-center justify-center text-[#6E6356] shrink-0 text-[10px]">
                •
              </span>
            )}

            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <span className="text-[11px] font-bold text-white truncate">
                {node.name}
                {node.dharma_name ? ` (${node.dharma_name})` : ''}
              </span>
              <span className="text-[10px] text-[#A69B8D] shrink-0 font-mono">
                {node.code}
              </span>
              <span
                className={`text-[8.5px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${roleBadge.bg}`}
              >
                {roleBadge.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[9.5px] text-[#C59B27] shrink-0 font-semibold">
            {hasChildren && (
              <span className="px-1.5 py-0.5 rounded-full bg-white/10 text-[9px] text-[#F5D061]">
                인연 {children.length}분
              </span>
            )}
          </div>
        </div>

        {/* 하위 자식 노드 재귀 렌더링 */}
        {hasChildren && isExpanded && (
          <div className="border-l border-white/10 ml-4">
            {children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="bg-[#12100E] rounded-2xl p-4 border border-[#C59B27]/40 shadow-xl space-y-3 text-white">
      {/* 헤더 및 전체 접기/펼치기 컨트롤 */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F5D061] shrink-0 animate-pulse" />
          <h4 className="font-serif-kr text-xs sm:text-sm font-bold text-[#F5D061] truncate">
            {title}
          </h4>
        </div>
        <button
          type="button"
          onClick={handleToggleAll}
          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-[#F5D061] transition whitespace-nowrap shrink-0 flex items-center gap-1 active:scale-95"
        >
          <span>{isAllExpanded ? '모두 접기 ▲' : '모두 펼치기 ▼'}</span>
        </button>
      </div>

      {/* 검색창 */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="도반 성함 또는 인연코드로 찾기"
            className="w-full pl-3 pr-8 py-1.5 rounded-xl bg-[#201B17] border border-[#C59B27]/40 text-[11px] text-white placeholder-[#786E63] focus:outline-none focus:border-[#F5D061]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#9E9283] hover:text-white"
            >
              ✕
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => {}}
          className="px-3.5 py-1.5 rounded-xl bg-[#342D26] hover:bg-[#433A31] border border-[#C59B27]/40 text-[11px] font-bold text-[#F5D061] transition shrink-0"
        >
          검색
        </button>
      </div>

      {/* 트리 노드 목록 영역 */}
      <div className="max-h-[380px] overflow-y-auto pr-1 space-y-0.5 divide-y divide-white/5 scrollbar-thin scrollbar-thumb-white/20">
        {rootNodes.map((root) => renderNode(root, 0))}
      </div>
    </div>
  )
}
