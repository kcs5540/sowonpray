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
    label: '🕯️ 소원등 · 사시예불 안내',
    prompt: '소원등 켜는 방법과 사시예불 축원 시간이 궁금해요.',
  },
  {
    id: 'yesujae_wipae',
    label: '🪷 생전예수재 · 영구위패',
    prompt: '생전예수재와 영구위패 봉안에 대해 안내해 주세요.',
  },
  {
    id: 'cheondojae_pet',
    label: '🕊️ 천도재 · 제사 · 반려동물',
    prompt: '천도재, 49재, 기일제사 및 반려동물 천도재 안내 부탁드려요.',
  },
  {
    id: 'sutra_sanctuary',
    label: '📿 한줄사경 · 대웅전 명상',
    prompt: '모바일 법당 무료 신행 기능(한줄사경, 108 목탁 명상)은 어떻게 이용하나요?',
  },
  {
    id: 'location_hours',
    label: '📍 오시는 길 · 참배 시간',
    prompt: '제주 소원사 위치와 참배 가능 시간을 알려주세요.',
  },
  {
    id: 'contact_counsel',
    label: '📞 종무소 전화 · 불사상담',
    prompt: '종무소 전화번호와 1:1 불사상담 접수 방법을 알려주세요.',
  },
]

export const JONGMUSO_SCENARIOS = {
  lantern_sasi: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '제주 소원사 모바일 법당에서는 **무료로 소원등**을 켜고 가족 건강·학업·사업 성취 발원문을 올리실 수 있습니다.\n\n' +
      '• **당일 축원 마감**: 매일 **오전 09:00**까지 접수분\n' +
      '• **대웅전 사시예불**: 매일 **오전 10:00** 주지 스님 육성 축원\n' +
      '• **회향 알림톡**: 축원 완료 후 매일 **저녁 19:00** 공식 카카오 알림톡 발송\n\n' +
      '아래 버튼을 누르시면 바로 소원등을 켜실 수 있습니다.',
    actions: [
      { type: 'tab', target: 'lantern', label: '🕯️ 소원등 켜러 가기' },
      { type: 'tab', target: 'sanctuary', label: '🛕 대웅전 참배하기' },
    ],
  },
  yesujae_wipae: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '제주 소원사에서는 **생전예수재**와 **영구위패 봉안**, **1년 인등** 불사를 정성껏 모시고 있습니다.\n\n' +
      '• **생전예수재**: 살아생전에 미리 공덕을 닦아 현생의 업장을 소멸하고 복덕을 짓는 정통 불교 의식\n' +
      '• **영구위패 봉안**: 제주 소원사 대웅전·법당에 영구히 위패를 모시고 매일 사시예불로 축원\n' +
      '• **비대면 신청 가능**: 육지에 계셔도 모바일 법당에서 간편하게 상담·접수하실 수 있습니다.\n\n' +
      '구체적인 절차와 일정은 **불사안내** 탭에서 상담을 남겨주시거나 종무소로 편히 문의해 주세요.',
    actions: [
      { type: 'tab', target: 'bulsa', label: '🙏 불사안내 · 상담 접수' },
      { type: 'call', target: '010-4912-1083', label: '📞 직통 종무소 연결' },
    ],
  },
  cheondojae_pet: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '떠나보낸 인연의 극락왕생을 기원하는 다양한 천도·제사 불사를 모시고 있습니다.\n\n' +
      '• **천도재 · 49재**: 조상님과 영가의 극락왕생을 발원하는 정성된 의식\n' +
      '• **기일제사 · 명절차례 대행**: 바쁘시거나 거리가 멀어 직접 모시기 어려울 때 사찰에서 정성껏 봉행\n' +
      '• **반려동물(강아지·고양이) 천도재 · 위패**: 무지개다리를 건넌 소중한 반려가족의 극락왕생 기도\n\n' +
      '원하시는 일정과 사연을 남겨주시면 종무소에서 따뜻하게 안내해 드리겠습니다.',
    actions: [
      { type: 'tab', target: 'bulsa', label: '🕊️ 천도재 · 제사 상담 접수' },
      { type: 'call', target: '010-4912-1083', label: '📞 종무소 직통 상담' },
    ],
  },
  sutra_sanctuary: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '모바일 법당에서는 시간과 장소에 구애받지 않고 매일 마음을 닦는 **무료 신행 기능**을 이용하실 수 있습니다.\n\n' +
      '• **한줄사경**: 매일 부처님 말씀을 따라 쓰며 마음의 평안과 공덕 쌓기\n' +
      '• **대웅전 참배 & 108 목탁 명상**: 은은한 목탁·싱잉볼 소리와 함께 고요한 기도 수행\n' +
      '• **매일 공덕 적립**: 출석·소원등·사경을 통해 신행 공덕이 꾸준히 기록됩니다.',
    actions: [
      { type: 'tab', target: 'sutra', label: '📿 한줄사경 바로가기' },
      { type: 'tab', target: 'sanctuary', label: '🛕 대웅전 108 명상' },
    ],
  },
  location_hours: {
    reply:
      '합장 인사드립니다 🙏\n\n' +
      '제주 소원사는 한라산 자락 청정 기도도량으로 연중무휴 열려 있습니다.\n\n' +
      '• **주소**: 제주특별자치도 제주시 죽성서길 75 (구주소: 오등동 935)\n' +
      '• **참배 시간**: 매일 오전 06:00 ~ 오후 18:00\n' +
      '• **사시예불**: 매일 오전 10:00 (대웅전)\n' +
      '• **종무소 유선**: 064-805-2007 / 직통 010-4912-1083\n\n' +
      '아래 네이버 지도로 편하게 길을 찾으실 수 있습니다.',
    actions: [
      { type: 'link', target: 'https://m.place.naver.com/place/1233259404', label: '🗺️ 네이버 지도 보기' },
      { type: 'call', target: '064-805-2007', label: '📞 종무소 전화 (064-805-2007)' },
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
      { type: 'tab', target: 'bulsa', label: '🙏 24시 불사상담 접수' },
    ],
  },
}

/**
 * 자유 입력 텍스트에서 키워드로 가장 적합한 시나리오 응답을 찾는 로컬 엔진
 * (Gemini API 미설정 또는 일시 오류 시 무중단 폴백으로 동작)
 */
export function matchLocalJongmusoResponse(rawText = '') {
  const q = String(rawText).toLowerCase().replace(/\s+/g, '')

  if (!q) {
    return JONGMUSO_SCENARIOS.contact_counsel
  }

  if (/(소원등|사시예불|축원|알림톡|무료등|점등|소등|9시|10시|마감)/.test(q)) {
    return JONGMUSO_SCENARIOS.lantern_sasi
  }

  if (/(예수재|생전예수재|위패|영구위패|인등|1년인등|비용|가격|얼마|보시)/.test(q)) {
    return JONGMUSO_SCENARIOS.yesujae_wipae
  }

  if (/(천도재|49재|사십구재|제사|기일|차례|반려|강아지|고양이|펫|무지개다리|영가)/.test(q)) {
    return JONGMUSO_SCENARIOS.cheondojae_pet
  }

  if (/(사경|목탁|명상|대웅전|법문|부처님말씀|공덕|출석|108)/.test(q)) {
    return JONGMUSO_SCENARIOS.sutra_sanctuary
  }

  if (/(위치|주소|오시는길|찾아가는|어디|제주|오등동|죽성서길|주차|시간|몇시|열려|참배)/.test(q)) {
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
      { type: 'call', target: '010-4912-1083', label: '📞 종무소 직통 연결' },
      { type: 'tab', target: 'lantern', label: '🕯️ 무료 소원등 켜기' },
    ],
  }
}
