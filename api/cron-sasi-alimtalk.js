import crypto from 'crypto'

/**
 * 제주 소원사 매일 저녁 7시(19:00 KST = 10:00 UTC) 사시예불 축원 회향 알림톡 자동 일괄 발송 Cron API
 * - 대상: 어제 09:00 ~ 오늘 08:59 접수된 1일 무료 소원등 (오늘 오전 10시 사시예불 회향분)
 * - 자동 제외:
 *   1) 유료 불사(인등/100일기도/49재/천도재/위패/기일/예수재/공양미 등)
 *   2) 이미 알림톡 발송 완료된 건 (prayed_at에 '알림톡 발송완료' 포함) — 수동 발송과 중복 0%
 *   3) 오늘 오전 09:00 이후 이미 새 소원등을 다시 켠 불자 (재점등 완료자 자동 제외 → 비용 절약)
 *   4) 신도장부에서 alimtalk_opt_in === false(수신 거부)로 설정된 불자
 *   5) 동일 전화번호 중복 1일 1회 제한
 */

const SOLAPI_PFID = process.env.SOLAPI_PFID || 'KA01PF261127105922320s87rUpNyDoU'
const SASI_COMPLETED_TEMPLATE_ID = 'KA01TP261127113458675gdV5fPOfocQ'

function cleanPhone(p) {
  return String(p || '').replace(/[^0-9]/g, '')
}

function cleanBelieverName(rawName) {
  return String(rawName || '불자')
    .replace(/\s*\((?:기원)?대상\s*:[^)]*\)/gi, '')
    .trim() || '불자'
}

function isPaidBulsa(p) {
  const cat = String(p?.wish_category || '')
  const type = String(p?.prayer_type || '')
  return (
    type === 'indeung_1yr' ||
    type === 'prayer_100d' ||
    type === 'wipae' ||
    cat.includes('49재') ||
    cat.includes('천도재') ||
    cat.includes('위패') ||
    cat.includes('기일') ||
    cat.includes('인등') ||
    cat.includes('100일') ||
    cat.includes('생전예수재') ||
    cat.includes('삼성각') ||
    cat.includes('공양미') ||
    cat.includes('불사')
  )
}

function getTodayKst9AmMs() {
  const kstDateStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  return new Date(`${kstDateStr}T09:00:00+09:00`).getTime()
}

function getTodaySasiDateText() {
  const formatted = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date())
  return `${formatted} 오전 10시 사시예불`
}

function makeSolapiAuthHeader(apiKey, apiSecret) {
  const date = new Date().toISOString()
  const salt = crypto.randomBytes(16).toString('hex')
  const signature = crypto
    .createHmac('sha256', apiSecret)
    .update(date + salt)
    .digest('hex')
  return `HMAC-SHA256 apiKey=${apiKey}, date=${date}, salt=${salt}, signature=${signature}`
}

export default async function handler(req, res) {
  // Vercel Cron은 GET으로 호출함 (보안: CRON_SECRET이 설정되어 있으면 헤더 검증)
  if (process.env.CRON_SECRET) {
    const authHeader = req.headers.authorization || ''
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' })
    }
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim()
  const supabaseKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim()
  const apiKey = (process.env.SOLAPI_API_KEY || '').trim()
  const apiSecret = (process.env.SOLAPI_API_SECRET || '').trim()
  const sender = cleanPhone(process.env.SOLAPI_SENDER_PHONE || '01033065540')

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({ ok: false, error: 'Supabase environment variables missing' })
  }
  if (!apiKey || !apiSecret) {
    return res.status(200).json({ ok: true, mode: 'skipped', reason: 'SOLAPI keys not configured' })
  }

  try {
    const sbHeaders = {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json',
    }

    const today9AM = getTodayKst9AmMs()
    const yesterday9AM = today9AM - 24 * 60 * 60 * 1000
    const sinceIso = new Date(yesterday9AM - 60 * 60 * 1000).toISOString()

    // 1. 최근 25시간+ prayers 및 알림톡 수신거부 members 조회
    const [prayersRes, optOutRes] = await Promise.all([
      fetch(
        `${supabaseUrl}/rest/v1/prayers?select=id,believer_name,believer_phone,wish_category,wish_text,prayer_type,prayed_at,created_at&created_at=gte.${encodeURIComponent(sinceIso)}&order=created_at.desc`,
        { headers: sbHeaders }
      ),
      fetch(
        `${supabaseUrl}/rest/v1/members?select=phone&alimtalk_opt_in=eq.false`,
        { headers: sbHeaders }
      ),
    ])

    const prayers = await prayersRes.json()
    const optOutMembers = optOutRes.ok ? await optOutRes.json() : []

    if (!Array.isArray(prayers)) {
      return res.status(500).json({ ok: false, error: 'Failed to load prayers', detail: prayers })
    }

    const optOutPhones = new Set(
      (Array.isArray(optOutMembers) ? optOutMembers : [])
        .map((m) => cleanPhone(m.phone))
        .filter((p) => p.length >= 9)
    )

    // 2. 오늘 오전 09:00 이후 이미 새 소원등을 켠(재점등 완료) 전화번호 수집
    const reLitPhones = new Set()
    prayers.forEach((p) => {
      if (isPaidBulsa(p) || !p?.created_at) return
      const pTime = new Date(p.created_at).getTime()
      if (!isNaN(pTime) && pTime >= today9AM) {
        const phone = cleanPhone(p.believer_phone)
        if (phone.length >= 9) reLitPhones.add(phone)
      }
    })

    // 3. 어제 09:00 ~ 오늘 08:59 접수분 중 미발송·미재점등·수신동의 대상 선별 (전화번호당 1건)
    const seenPhones = new Set()
    const targets = []
    for (const p of prayers) {
      if (isPaidBulsa(p) || !p?.created_at) continue
      const pTime = new Date(p.created_at).getTime()
      if (isNaN(pTime) || pTime < yesterday9AM || pTime >= today9AM) continue

      const phone = cleanPhone(p.believer_phone)
      if (phone.length < 9) continue
      if (optOutPhones.has(phone)) continue
      if (reLitPhones.has(phone)) continue
      if (String(p.prayed_at || '').includes('알림톡 발송완료')) continue
      if (seenPhones.has(phone)) continue

      seenPhones.add(phone)
      targets.push(p)
    }

    if (targets.length === 0) {
      return res.status(200).json({
        ok: true,
        sent: 0,
        message: '금일 저녁 7시 자동 회향 알림톡 발송 대상 없음 (전원 발송완료 또는 재점등 완료)',
      })
    }

    // 4. Solapi 카카오 알림톡 일괄 발송
    const chugwonDateText = getTodaySasiDateText()
    const messages = targets.map((p) => ({
      to: cleanPhone(p.believer_phone),
      from: sender,
      kakaoOptions: {
        pfId: SOLAPI_PFID,
        templateId: SASI_COMPLETED_TEMPLATE_ID,
        variables: {
          '#{이름}': cleanBelieverName(p.believer_name),
          '#{분야}': String(p.wish_category || '소원성취').trim(),
          '#{소원문}': String(p.wish_text || '가정의 평안과 소원성취를 발원합니다.').trim().slice(0, 90),
          '#{축원일시}': chugwonDateText,
        },
        disableSms: true,
      },
    }))

    const solapiRes = await fetch('https://api.solapi.com/messages/v4/send-many', {
      method: 'POST',
      headers: {
        Authorization: makeSolapiAuthHeader(apiKey, apiSecret),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ messages }),
    })

    const solapiJson = await solapiRes.json().catch(() => ({}))
    if (!solapiRes.ok) {
      return res.status(502).json({
        ok: false,
        error: 'Solapi AlimTalk dispatch failed',
        status: solapiRes.status,
        detail: solapiJson,
      })
    }

    // 5. 발송 완료 건 Supabase prayed_at 일괄 기록 (모바일 관제창 실시간 반영 & 중복 방지)
    const nowTimeStr = new Date().toLocaleTimeString('ko-KR', {
      timeZone: 'Asia/Seoul',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    const dbStamp = `알림톡 발송완료 (${nowTimeStr} 자동)`
    const ids = targets.map((t) => t.id).filter(Boolean)

    if (ids.length > 0) {
      await fetch(`${supabaseUrl}/rest/v1/prayers?id=in.(${ids.join(',')})`, {
        method: 'PATCH',
        headers: sbHeaders,
        body: JSON.stringify({ prayed_at: dbStamp }),
      })
    }

    return res.status(200).json({
      ok: true,
      sent: targets.length,
      stamp: dbStamp,
      groupId: solapiJson?.groupId || null,
    })
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err?.message || 'Cron execution error',
    })
  }
}
