/**
 * 제주 소원사 24시 AI 종무소 안내 지식 베이스 & 무료 시나리오 엔진
 *
 * - 원클릭 자주 묻는 질문(FAQ)은 0.01초 즉시 정확한 공식 정보로 응답합니다.
 * - 자유 입력 질문은 백엔드(/api/ai-jongmuso)의 Gemini AI가 1차 응답하며,
 *   API 키 미설정·네트워크 오류 시에도 아래 스마트 키워드 엔진이 무중단으로 응대합니다.
 */

export const JONGMUSO_QUICK_QUESTIONS = [
  {
    id: 'lantern_sasi',
    label: '🕯️ 1일 소원등(무료) 안내',
    prompt: '1일 무료 소원등 기능과 사시예불 축원 방법이 궁금해요.',
  },
  {
    id: 'price_guide',
    label: '💰 불사 · 위패 가격 안내',
    prompt: '영구위패, 인등, 천도재, 제사 등 보시금(가격)을 알려주세요.',
  },
  {
    id: 'yesujae_wipae',
    label: '🪷 영구위패 · 생전예수재',
    prompt: '영구위패 봉안과 생전예수재, 1년 인등에 대해 안내해 주세요.',
  },
  {
    id: 'cheondojae_pet',
    label: '🕊️ 천도재 · 제사 · 반려동물',
    prompt: '조상 천도재, 49재, 사찰 기일제사, 반려동물 천도재 안내 부탁드려요.',
  },
  {
    id: 'sutra_sanctuary',
    label: '📿 한줄사경 · 대웅전 명상',
    prompt: '모바일 법당 무료 신행 기능(한줄사경, 108 목탁 명상)은 어떻게 이용하나요?',
  },
  {
    id: 'location_hours',
    label: '📍 오시는 길 · 종무소 전화',
    prompt: '제주 소원사 위치, 참배 시간, 종무소 전화번호를 알려주세요.',
  },
  {
    id: 'lantern_alimtalk',
    label: '🔔 알림톡 · 재점등 시간',
    prompt: '소원등 알림톡 발송 시간과 다음 날 재점등(다시 켜기) 방법을 알려주세요.',
  },
  {
    id: 'temple_visit_info',
    label: '🗓️ 법회 · 주차 · 방문예약',
    prompt: '초하루·보름 법회, 주차, 차담·점심공양 및 도량 방문 예약을 알고 싶어요.',
  },
]

export const JONGMUSO_SCENARIOS = {
  lantern_sasi: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '제주 소원사 **1일 소원등은 완전 무료**입니다. 거리와 일상으로 절에 오기 어려우신 분들을 위해 매일 무료로 축원해 드립니다.\n\n' +
      '• **실제 대웅전 육성 축원**: 매일 **오전 09:00**까지 올리신 소원은 명부로 출력되어, 당일 **오전 10:00 대웅전 사시예불**(11:00 회향)에서 주지스님이 직접 육성으로 축원합니다.\n' +
      '• **공식 카카오 알림톡 회향 안내**: 접수 완료는 앱 화면에서 바로 안내해 드리고, 사시예불 축원 후 **회향 완료 알림톡**을 보내드립니다.\n' +
      '• **사주 간지 & 안심 보호**: 생년월일(양/음력) 입력 시 띠·간지가 자동 기재되며, 이름은 마스킹 보호되고 광고·스팸 전화는 절대 하지 않습니다.\n' +
      '• **매일 재점등 & 공덕 적립**: 오전 11시 회향 후 다시 무료로 켤 수 있으며, 연속 기도 공덕 적립 및 가족 카톡 공유도 가능합니다.',
    actions: [
      { type: 'tab', target: 'lantern', label: '🕯️ 1일 무료 소원등 켜기' },
      { type: 'tab', target: 'sanctuary', label: '🛕 대웅전 참배하기' },
    ],
  },
  price_guide: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '제주 소원사 공식 기도 · 불사 보시금 안내입니다.\n\n' +
      '• **1일 소원등 (사시예불 축원)**: **무료**\n' +
      '• **100일 특별기도**: **10만 원**\n' +
      '• **1년 가족 인등**: **12만 원**\n' +
      '• **사찰 기일제사 (제사 대행)**: **30만 원**\n' +
      '• **반려동물 천도재 · 위패**: **98만 원**\n' +
      '• **영구위패 봉안 / 생전예수재 황금위패**: **200만 원**\n' +
      '• **조상 천도재 · 49재**: **350만 원**\n\n' +
      '모든 불사는 육지에 계셔도 비대면으로 신청하실 수 있으며, 세부 일정은 **불사안내** 또는 종무소(**010-4912-1083**)에서 친절히 안내해 드립니다.',
    actions: [
      { type: 'tab', target: 'bulsa', label: '🙏 불사안내 · 상담 접수' },
      { type: 'call', target: '010-4912-1083', label: '📞 직통 (010-4912-1083)' },
      { type: 'call', target: '064-805-2007', label: '📞 종무소 (064-805-2007)' },
    ],
  },
  yesujae_wipae: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '제주 소원사 명당 위패 봉안 및 상시 기도 불사 안내입니다.\n\n' +
      '• **생전예수재 황금위패**: **200만 원** — 살아생전에 미리 공덕을 닦아 액운 소멸·무병장수·복덕을 기원하는 황금 위패\n' +
      '• **조상 영구위패 (흑색위패)**: **200만 원** — 대웅전·법당에 영구 봉안하여 매일 독경과 합동 차례·천도 축원\n' +
      '• **1년 가족 인등**: **12만 원** (365일 대웅전 정진)\n' +
      '• **100일 특별기도**: **10만 원** (학업·사업·건강 100일 집중 축원)\n\n' +
      '비대면으로도 간편히 신청하실 수 있으니 아래 버튼으로 편히 접수해 주세요.',
    actions: [
      { type: 'tab', target: 'bulsa', label: '🙏 위패 · 인등 상담 접수' },
      { type: 'call', target: '010-4912-1083', label: '📞 직통 (010-4912-1083)' },
      { type: 'call', target: '064-805-2007', label: '📞 종무소 (064-805-2007)' },
    ],
  },
  cheondojae_pet: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '떠나보낸 인연의 극락왕생을 기원하는 천도·제사 불사 안내입니다.\n\n' +
      '• **조상 천도재 · 49재**: **350만 원** — 조상님과 영가의 극락왕생 및 가내 평안을 발원하는 정통 천도 의식\n' +
      '• **사찰 기일제사 (제사 대행)**: **30만 원** — 가정에서 직접 모시기 어려울 때 기일에 맞춰 대웅전에서 스님이 정갈하게 봉행\n' +
      '• **반려동물 천도재 · 위패**: **98만 원** — 무지개다리를 건넌 강아지·고양이 등 반려가족의 극락왕생 기도 및 위패 봉안\n\n' +
      '원하시는 일정과 사연을 남겨주시면 종무소에서 정성껏 안내해 드리겠습니다.',
    actions: [
      { type: 'tab', target: 'bulsa', label: '🕊️ 천도재 · 제사 상담 접수' },
      { type: 'call', target: '010-4912-1083', label: '📞 직통 (010-4912-1083)' },
      { type: 'call', target: '064-805-2007', label: '📞 종무소 (064-805-2007)' },
    ],
  },
  sutra_sanctuary: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '모바일 법당에서는 시간과 장소에 구애받지 않고 매일 마음을 닦는 **무료 신행 기능**을 이용하실 수 있습니다.\n\n' +
      '• **1일 무료 소원등**: 매일 무료로 소원등을 켜고 오전 10시 사시예불 축원 받기\n' +
      '• **한줄사경**: 매일 부처님 말씀을 따라 쓰며 마음의 평안과 공덕 쌓기\n' +
      '• **대웅전 참배 & 108 목탁 명상**: 은은한 목탁·싱잉볼 소리와 함께 고요한 기도 수행',
    actions: [
      { type: 'tab', target: 'sutra', label: '📿 한줄사경 바로가기' },
      { type: 'tab', target: 'sanctuary', label: '🛕 대웅전 108 명상' },
    ],
  },
  location_hours: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '한라산 자락 청정 기도도량 **제주 소원사**는 연중무휴 열려 있습니다.\n\n' +
      '• **주소**: 제주특별자치도 제주시 죽성서길 75 (구주소: 오등동 935번지)\n' +
      '• **참배 시간**: 매일 오전 06:00 ~ 오후 18:00\n' +
      '• **사시예불**: 매일 오전 10:00 (대웅전, 11:00 회향)\n' +
      '• **방문 · 차담 · 점심 공양**: 방문 전 종무소로 연락 주시면 정성껏 모십니다.\n' +
      '• **직통 모바일 상담**: **010-4912-1083** / **종무소**: **064-805-2007**',
    actions: [
      { type: 'call', target: '010-4912-1083', label: '📞 직통 전화 (010-4912-1083)' },
      { type: 'call', target: '064-805-2007', label: '📞 종무소 (064-805-2007)' },
      { type: 'link', target: 'https://m.place.naver.com/place/1233259404', label: '🗺️ 네이버 지도 보기' },
    ],
  },
  contact_counsel: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '제주 소원사 종무소는 언제든 불자님의 문의를 정성껏 모시고 있습니다.\n\n' +
      '• **직통 모바일 상담**: 010-4912-1083\n' +
      '• **종무소 유선 전화**: 064-805-2007\n' +
      '• **24시 비대면 접수**: 밤늦은 시간이나 통화가 어려우실 때는 아래 **불사안내 · 상담 접수**에 남겨주시면 담당자가 확인 후 차례로 연락드립니다.',
    actions: [
      { type: 'call', target: '010-4912-1083', label: '📞 직통 전화 (010-4912-1083)' },
      { type: 'call', target: '064-805-2007', label: '📞 종무소 (064-805-2007)' },
      { type: 'tab', target: 'bulsa', label: '🙏 24시 불사상담 접수' },
    ],
  },
  lantern_alimtalk: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '소원등 알림톡 및 매일 재점등 시간 안내입니다.\n\n' +
      '• **마감 및 축원 시간**: 매일 **오전 09:00**까지 접수된 소원등은 당일 **오전 10:00 사시예불**에서 스님이 직접 축원합니다.\n' +
      '• **재점등(다시 켜기) 시간**: 오전 11:00 회향(소등) 이후부터 다음 소원등을 다시 무료로 켜실 수 있습니다.\n' +
      '• **알림톡 발송 시간**: 축원 완료 후 매일 **저녁 19:00**에 공식 카카오 알림톡이 발송됩니다.\n' +
      '• **알림톡이 안 올 때**: 카카오톡에서 `제주 소원사` 채널 차단 여부를 확인해 주시고, 번호 오입력 시 종무소(**010-4912-1083**)로 알려주시면 바로 확인해 드립니다.',
    actions: [
      { type: 'tab', target: 'lantern', label: '🕯️ 소원등 상태 확인하기' },
      { type: 'call', target: '010-4912-1083', label: '📞 직통 (010-4912-1083)' },
    ],
  },
  temple_visit_info: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '제주 소원사 도량 참배 및 법회·방문 안내입니다.\n\n' +
      '• **도량 참배**: 연중무휴 **오전 06:00 ~ 오후 18:00** (주차 가능)\n' +
      '• **초하루 · 보름 법회 및 명절·백중**: 법회 세부 일정과 합동 기도 안내는 종무소에서 친절히 안내해 드립니다.\n' +
      '• **차담 · 점심 공양**: 도량 방문 전 아래 **도량 방문 예약** 또는 종무소 전화로 미리 말씀해 주시면 정성껏 모십니다.',
    actions: [
      { type: 'visit', target: 'visit', label: '🗓️ 도량 방문 예약하기' },
      { type: 'link', target: 'https://m.place.naver.com/place/1233259404', label: '🗺️ 네이버 지도 보기' },
      { type: 'call', target: '010-4912-1083', label: '📞 직통 (010-4912-1083)' },
    ],
  },
}

/**
 * 자유 입력 텍스트에서 키워드로 가장 적합한 시나리오 응답을 찾는 로컬 엔진
 * (Gemini API 미설정 또는 일시 오류 시 무중단 폴백으로 동작)
 */
export function normalizeJongmusoVoiceText(rawText = '') {
  return String(rawText)
    .replace(/수원\s*등/g, '소원등')
    .replace(/소원\s*등/g, '소원등')
    .replace(/선원\s*등/g, '소원등')
    .replace(/소원\s*불/g, '소원등')
    .replace(/수원사/g, '소원사')
    .replace(/서원사/g, '소원사')
    .replace(/다시\s*예불/g, '사시예불')
    .replace(/사시\s*예물/g, '사시예불')
    .replace(/사시\s*예불/g, '사시예불')
    .replace(/생전\s*예수제/g, '생전예수재')
    .replace(/천도제/g, '천도재')
    .replace(/청도재/g, '천도재')
    .replace(/기일\s*제사/g, '기일제사')
    .replace(/위폐/g, '위패')
    .replace(/1년\s*인동/g, '1년 인등')
}

export function matchLocalJongmusoResponse(rawText = '') {
  const normalized = normalizeJongmusoVoiceText(rawText)
  const q = normalized.toLowerCase().replace(/\s+/g, '')

  if (!q) {
    return JONGMUSO_SCENARIOS.contact_counsel
  }

  // 가격/비용/얼마 질문 우선 처리
  if (/(가격|비용|얼마|보시금|시주금|금액|요금|돈)/.test(q)) {
    if (/(소원등|수원등|1일등|무료등)/.test(q)) {
      return JONGMUSO_SCENARIOS.lantern_sasi
    }
    if (/(천도재|49재|사십구재|제사|기일|반려|강아지|고양이|펫)/.test(q)) {
      return JONGMUSO_SCENARIOS.cheondojae_pet
    }
    if (/(위패|예수재|인등|100일|백일)/.test(q)) {
      return JONGMUSO_SCENARIOS.yesujae_wipae
    }
    return JONGMUSO_SCENARIOS.price_guide
  }

  if (/(유튜브|유투브|youtube|영상|동영상|쇼츠|인스타|블로그|sns|채널)/.test(q)) {
    return {
      reply:
        '합장 인사드립니다 🙏\n\n' +
        '제주 소원사의 생생한 도량 풍경과 모바일 법당 이용법, 불사 안내 영상은 아래 공식 채널에서 언제든 보실 수 있습니다.\n\n' +
        '• **유튜브 공식 채널**: `@jejusowonsa` (모바일 법당 30초 이용법, 대웅전 예불, 힐링 법문·쇼츠)\n' +
        '• **인스타그램**: `@jejusowonsa`\n' +
        '• **네이버 공식 블로그**: 제주소원사 전용 소식·후기 모음',
      actions: [
        { type: 'link', target: 'https://www.youtube.com/@jejusowonsa', label: '▶️ 소원사 유튜브 채널' },
        { type: 'link', target: 'https://www.instagram.com/jejusowonsa/', label: '📸 인스타그램' },
        { type: 'link', target: 'https://blog.naver.com/PostList.naver?blogId=csjeju&from=postList&categoryNo=40', label: '📝 제주소원사 공식 블로그' },
      ],
    }
  }

  if (/(알림톡|카톡안와|문자안와|안와|재점등|소등|다시켜|언제켜|11시|회향)/.test(q)) {
    return JONGMUSO_SCENARIOS.lantern_alimtalk
  }

  if (/(소원등|수원등|1일등|사시예불|축원|무료등|점등|9시|10시|마감)/.test(q)) {
    return JONGMUSO_SCENARIOS.lantern_sasi
  }

  if (/(예수재|생전예수재|위패|영구위패|인등|1년인등|100일|백일기도)/.test(q)) {
    return JONGMUSO_SCENARIOS.yesujae_wipae
  }

  if (/(천도재|49재|사십구재|제사|기일|차례|반려|강아지|고양이|펫|무지개다리|영가)/.test(q)) {
    return JONGMUSO_SCENARIOS.cheondojae_pet
  }

  if (/(사경|목탁|명상|대웅전|법문|부처님말씀|공덕|출석|108)/.test(q)) {
    return JONGMUSO_SCENARIOS.sutra_sanctuary
  }

  if (/(초하루|보름|법회|백중|동지|주차|차담|점심|공양|방문|예약)/.test(q)) {
    return JONGMUSO_SCENARIOS.temple_visit_info
  }

  if (/(위치|주소|오시는길|찾아가는|어디|제주|오등동|죽성서길|시간|몇시|열려|참배)/.test(q)) {
    return JONGMUSO_SCENARIOS.location_hours
  }

  if (/(전화|번호|연락|종무소|상담|스님|예약|문의|카톡)/.test(q)) {
    return JONGMUSO_SCENARIOS.contact_counsel
  }

  // 기본 정중 응답
  return {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '남겨주신 소중한 문의는 제주 소원사 종무소에서 가장 정확하고 따뜻하게 안내해 드릴 수 있습니다.\n\n' +
      '아래 **불사상담 접수**에 사연을 남겨주시거나, 종무소 직통 전화(**010-4912-1083**)로 편히 연락 주시면 정성껏 도와드리겠습니다. 자주 묻는 안내 버튼을 눌러보셔도 좋습니다.',
    actions: [
      { type: 'tab', target: 'bulsa', label: '🙏 불사상담 남기기' },
      { type: 'call', target: '010-4912-1083', label: '📞 직통 (010-4912-1083)' },
      { type: 'call', target: '064-805-2007', label: '📞 종무소 (064-805-2007)' },
    ],
  }
}
