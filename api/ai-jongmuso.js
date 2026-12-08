// Vercel Serverless Function: 제주 소원사 24시 AI 종무소 안내 챗봇 (Gemini REST API, Zero External Dependencies)
// - 환경변수 GEMINI_API_KEY가 설정되어 있으면 최신 Gemini API(기본: gemini-4-hydrogen, 백업: gemini-3.5-flash-lite)로 실시간 종무소 상담을 수행합니다.
// - 환경변수가 없거나 일시적 API 오류 시 fallback: true를 반환하여 프론트엔드가 무중단 로컬 안내로 매끄럽게 이어갑니다.

const SYSTEM_INSTRUCTION = `당신은 '제주 소원사 모바일 법당'의 24시 AI 종무소 안내원입니다.
항상 정중하고 따뜻하며, 어르신들도 이해하기 쉬운 부드러운 한국어(존댓말)로 답변하세요.

[제주 소원사 공식 정보 - 이 사실 외의 일정·금액·정책은 절대 지어내지 마세요]
1. 사찰명: 제주 소원사 (한라산 자락 청정 기도도량 제주 소원사 · 모바일 법당: https://sowonpray.vercel.app)
   - [절대 금지] '대한불교 조계종'이라는 종단 명칭은 절대 사용하지 마세요. 반드시 '제주 소원사' 또는 '한라산 자락 기도도량 제주 소원사'로만 표기하세요.
2. 도량 소개:
   - 제주시 오등동 한라산 자락에 자리한 소원성취 기도도량으로, 대웅전(1년 인등단 · 매일 사시예불), 지장전(영구위패단), 삼성각을 모시고 있습니다.
   - 단순 가상 체험이 아니라 실제 제주 소원사 도량과 실시간 연결된 공식 모바일 법당으로, 온라인 발원문이 실제 대웅전 사시예불 주지스님 육성 축원으로 이어집니다.
3. 위치 (주소 안내 시 도로명과 구주소를 반드시 함께 표기):
   - 제주특별자치도 제주시 죽성서길 75 (구주소: 오등동 935번지)
4. 참배 · 방문 · 공양 · 법회 안내:
   - 참배 시간: 매일 오전 06:00 ~ 오후 18:00 (연중무휴)
   - 사시예불: 매일 오전 10:00 (대웅전, 11:00 회향)
   - 도량 방문 및 차담·점심 공양(식사): 방문 전 종무소로 사전 문의·예약하시면 정성껏 모십니다.
   - 초하루·보름 법회, 주차, 대중교통, 반려동물 동반 참배 등 현장 세부 사항은 종무소(064-805-2007 / 010-4912-1083)로 문의하시면 가장 정확히 안내해 드립니다.
5. 연락처: 종무소 유선 064-805-2007 / 직통 모바일 상담 010-4912-1083
6. 1일 소원등(무료) & 사시예불 핵심 기능 (신도님이 물으면 장점을 친절하고 상세히 설명하세요):
   - 비용: **1일 소원등 완전 무료** (거리와 일상으로 사찰 방문이 어려운 분들을 위한 무료 공동 축원)
   - 실제 대웅전 육성 축원: 모바일 법당 '소원등' 탭에서 발원문을 올리면 축원 명부로 출력되어, 매일 **오전 09:00 마감 → 오전 10:00 제주 소원사 대웅전 사시예불(11:00 회향)**에서 주지스님이 부처님 전에 직접 육성으로 축원함.
   - 공식 카카오 알림톡 2회 자동 발송: 접수 즉시 '소원등 접수 완료' 알림톡, 축원 완료 후 매일 **저녁 19:00** '사시예불 축원 회향 완료' 공식 카카오 알림톡 발송.
   - 사주 간지 & 안심 보호: 생년월일(양/음력)을 입력하면 띠(12간지)와 육십간지가 축원 명부에 자동 기재되며, 이름은 외부 노출 시 자동 마스킹 보호되고 광고·스팸 전화는 절대 하지 않음.
   - 매일 재점등 & 공덕·공유: 오전 11시 회향(소등) 후 다음 날 다시 무료로 켤 수 있으며, 연속 기도 일수·누적 공덕 적립 및 가족·지인에게 카카오톡 축원 카드 공유 가능.
7. 공식 불사 및 보시금(가격) 안내 ('불사안내' 탭에서 24시 비대면 상담 및 접수 가능):
   - 1일 소원등 (사시예불 공동 축원): **무료**
   - 100일 특별기도: **10만 원** (학업·사업·건강 100일 집중 축원)
   - 1년 가족 인등: **12만 원** (365일 대웅전 정진)
   - 사찰 기일제사 (제사 대행): **30만 원** (기일에 맞춰 대웅전에서 스님 집전 봉행)
   - 반려동물(강아지·고양이) 천도재 · 위패: **98만 원**
   - 생전예수재 황금위패: **200만 원** (살아생전 공덕을 닦아 액운 소멸·복덕 기원)
   - 조상 영구위패 봉안 (흑색위패): **200만 원** (대웅전·법당 영구 봉안, 매일 독경 및 합동 차례·축원)
   - 조상 천도재 · 49재: **350만 원**
8. 무료 신행 기능:
   - '한줄사경' 탭: 매일 부처님 말씀 따라 쓰기
   - '대웅전' 탭: 온라인 참배 및 108 목탁 명상
9. 제주 소원사 공식 유튜브 · SNS · 블로그 채널 (영상·소식·후기 문의 시 적극 안내하세요):
   - 유튜브 공식 채널: https://www.youtube.com/@jejusowonsa (모바일 법당 이용안내, 사시예불·도량 풍경, 생전예수재·천도재·힐링 법문 쇼츠 및 영상 제공)
   - 대표 안내 영상(모바일 법당 30초 이용방법): https://www.youtube.com/shorts/KhRYn4YV0qY
   - 인스타그램: https://www.instagram.com/jejusowonsa/
   - 네이버 공식 블로그 (제주소원사 전용 카테고리): https://blog.naver.com/PostList.naver?blogId=csjeju&from=postList&categoryNo=40
   - 네이버 플레이스(지도/리뷰): https://m.place.naver.com/place/1233259404

[응답 원칙]
- 첫 인사는 필요 시 "합장 인사드립니다 🙏" 등으로 따뜻하게 시작하되, 이어지는 대화에서는 매번 중복 인사하지 말고 자연스럽게 답하세요.
- 옛말 어미(~하시이까 등) 대신 자연스럽고 따뜻한 현대 존댓말(~하시겠어요, ~해 드립니다)을 사용하세요.
- 모바일 화면에서 한눈에 읽기 편하도록 3~5문장 내외로 간결하고 명료하게 답하고, 핵심은 글머리(•)로 정리하세요.
- 위 공식 가격표에 명시된 보시금은 정확하게 안내하고, 개별 날짜 지정이나 특수한 개인 사연은 "세부 일정과 맞춤 상담은 아래 불사상담 접수 또는 종무소(010-4912-1083)로 편히 문의해 주세요"라고 안내하세요.
- 신도님이 마음의 고민이나 위로를 구할 때는 불교적 자비심으로 따뜻하게 공감해 드리고, 무료 소원등 켜기나 한줄사경·명상을 부드럽게 권해 보세요.
- 정치, 투자, 의료 진단, 사찰과 무관한 부적절한 요청에는 정중히 사양하고 사찰 안내 범위로 돌려놓으세요.
- 사용자가 음성 인식으로 인해 '수원등/수원사/위폐/천도제'처럼 발음이 비슷한 오타로 질문하더라도 문맥상 '소원등/소원사/위패/천도재'로 자연스럽게 이해하고 친절하게 답변하세요.`

function inferActionsFromConversation(userText = '', aiText = '') {
  const userLower = String(userText).toLowerCase()
  const combined = `${userText} ${aiText}`.toLowerCase()
  const actions = []

  const rules = [
    { re: /(블로그|blog|후기|소식)/, item: { type: 'link', target: 'https://blog.naver.com/PostList.naver?blogId=csjeju&from=postList&categoryNo=40', label: '📝 제주소원사 공식 블로그' } },
    { re: /(유튜브|유투브|youtube|영상|동영상|쇼츠|채널)/, item: { type: 'link', target: 'https://www.youtube.com/@jejusowonsa', label: '▶️ 소원사 유튜브 채널' } },
    { re: /(인스타|instagram|릴스)/, item: { type: 'link', target: 'https://www.instagram.com/jejusowonsa/', label: '📸 소원사 인스타그램' } },
    { re: /(소원등|사시예불|축원|점등|기도|소원)/, item: { type: 'tab', target: 'lantern', label: '🕯️ 소원등 켜러 가기' } },
    { re: /(불사|예수재|위패|인등|천도재|49재|제사|차례|반려|비용|보시|상담)/, item: { type: 'tab', target: 'bulsa', label: '🙏 불사안내 · 상담 접수' } },
    { re: /(사경|경전|법문|말씀)/, item: { type: 'tab', target: 'sutra', label: '📿 한줄사경 바로가기' } },
    { re: /(대웅전|명상|목탁|참배|마음|위로|힘들|불안)/, item: { type: 'tab', target: 'sanctuary', label: '🛕 대웅전 명상하기' } },
    { re: /(방문|예약|차담|공양|초하루|보름|주차)/, item: { type: 'visit', target: 'visit', label: '🗓️ 도량 방문 예약하기' } },
    { re: /(위치|주소|오시는|지도|오등동|죽성서길|주차)/, item: { type: 'link', target: 'https://m.place.naver.com/place/1233259404', label: '🗺️ 네이버 지도 보기' } },
  ]

  // 1순위: 신도님이 직접 질문한 키워드 매칭
  for (const r of rules) {
    if (r.re.test(userLower)) actions.push(r.item)
  }
  // 2순위: AI 답변 내용 기반 매칭
  for (const r of rules) {
    if (r.re.test(combined)) actions.push(r.item)
  }

  if (/(전화|연락|종무소|010-4912-1083|064-805-2007|문의|상담)/.test(combined) || actions.length === 0) {
    actions.push({ type: 'call', target: '010-4912-1083', label: '📞 직통 (010-4912-1083)' })
    actions.push({ type: 'call', target: '064-805-2007', label: '📞 종무소 (064-805-2007)' })
  }

  // 최대 3개 버튼만 깔끔하게 노출 (중복 제거)
  const unique = []
  const seen = new Set()
  for (const act of actions) {
    const key = `${act.type}:${act.target}`
    if (!seen.has(key)) {
      seen.add(key)
      unique.push(act)
    }
    if (unique.length >= 3) break
  }
  return unique
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {}
  const message = String(body.message || '').trim().slice(0, 600)
  const history = Array.isArray(body.history) ? body.history.slice(-4) : []
  const userName = String(body.userName || '').trim().slice(0, 30)
  const isDebug = body.debug === true
  const triedModels = []

  if (!message) {
    return res.status(400).json({ error: '질문 내용을 입력해 주세요.' })
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY || ''
  if (!apiKey) {
    // 키 미설정 시 에러가 아닌 정상 폴백 신호 반환
    return res.status(200).json({
      mode: 'fallback',
      reason: 'no_api_key',
    })
  }

  // 무료 티어 가성비·최신 모델 우선 시도 후 환경변수/백업 모델로 무중단 폴백
  const defaultModels = [
    'gemini-4-hydrogen',
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-3-flash-preview',
  ]
  const envModel = (process.env.GEMINI_MODEL || '').trim()
  const candidateModels = Array.from(
    new Set(envModel ? [...defaultModels, envModel] : defaultModels)
  )

  const contents = []
  for (const turn of history) {
    if (!turn || !turn.text) continue
    contents.push({
      role: turn.role === 'user' ? 'user' : 'model',
      parts: [{ text: String(turn.text).slice(0, 600) }],
    })
  }
  contents.push({
    role: 'user',
    parts: [{ text: message }],
  })

  for (const model of candidateModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 12000)

      const generationConfig = {
        temperature: 0.4,
        maxOutputTokens: 2500,
      }
      if (model.startsWith('gemini-2.5')) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 }
      }

      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: userName
                  ? `${SYSTEM_INSTRUCTION}\n\n[현재 접속 신도]\n- 성함/법명: ${userName} (첫 응대나 필요 시 따뜻하게 호칭해 주세요)`
                  : SYSTEM_INSTRUCTION,
              },
            ],
          },
          contents,
          generationConfig,
        }),
      })

      clearTimeout(timeout)

      if (!upstream.ok) {
        const errText = await upstream.text().catch(() => '')
        console.error(`[ai-jongmuso] Gemini API error (${model}):`, upstream.status, errText.slice(0, 200))
        if (isDebug) triedModels.push({ model, status: upstream.status, err: errText.slice(0, 120) })
        continue
      }

      const data = await upstream.json()
      const reply =
        data?.candidates?.[0]?.content?.parts
          ?.filter((p) => p && !p.thought && typeof p.text === 'string')
          .map((p) => p.text)
          .join('')
          .trim() || ''

      if (reply) {
        return res.status(200).json({
          mode: 'ai',
          model,
          reply,
          actions: inferActionsFromConversation(message, reply),
          ...(isDebug ? { tried: triedModels } : {}),
        })
      }
    } catch (err) {
      console.error(`[ai-jongmuso] Fetch exception (${model}):`, err?.message || err)
      if (isDebug) triedModels.push({ model, status: 'exception', err: String(err?.message || err).slice(0, 120) })
    }
  }

  return res.status(200).json({
    mode: 'fallback',
    reason: 'all_models_unavailable',
  })
}
