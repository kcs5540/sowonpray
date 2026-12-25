import crypto from 'crypto'
import * as webpush from 'web-push'

/**
 * Supabase Database Webhook (members 테이블 INSERT) 수신 → 신규회원 단문(SMS) 알림 발송 API
 * - 비용 절감을 위해 90바이트(EUC-KR 기준) 이하 단문 SMS로만 발송 (type: 'SMS' 강제)
 * - 종무소 PC 수동 등록 / 관리자 수동 등록 / 구형 전산 엑셀 일괄 이관은 자동 제외
 * - 수신 번호 목록은 Supabase temples.new_member_notify_phones 컬럼에서 실시간 조회
 */

function cleanPhone(p) {
  return String(p || '').replace(/[^0-9]/g, '')
}

function isPushTypeEnabled(userAgent, type) {
  const ua = String(userAgent || '')
  if (type === 'member') return !ua.includes('push_m=0')
  if (type === 'lantern') return !ua.includes('push_l=0')
  return true
}

function getEucKrByteLength(str) {
  let bytes = 0
  for (const ch of String(str || '')) {
    bytes += ch.charCodeAt(0) > 127 ? 2 : 1
  }
  return bytes
}

function truncateToMaxBytes(str, maxBytes = 90) {
  let bytes = 0
  let result = ''
  for (const ch of String(str || '')) {
    const chBytes = ch.charCodeAt(0) > 127 ? 2 : 1
    if (bytes + chBytes > maxBytes) break
    result += ch
    bytes += chBytes
  }
  return result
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

function buildShortSmsText({ name, phone, recommenderLabel }) {
  const safeName = String(name || '신규불자').trim().slice(0, 10)
  const safePhone = cleanPhone(phone)
  const safeRec = String(recommenderLabel || '직접유입').trim().slice(0, 12)
  const raw = `[소원사 신규회원]\n${safeName} ${safePhone}\n추천:${safeRec}`
  if (getEucKrByteLength(raw) <= 90) return raw
  return truncateToMaxBytes(raw, 90)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' })
  }

  try {
    const payload = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}

    // 0. 관리자 설정 화면에서 호출하는 [테스트 푸시] 모드 (DB에 등록된 endpoint 본인 기기로만 1회 발송)
    if (payload.action === 'test_push' && payload.endpoint) {
      const vapidPublic = (
        process.env.VAPID_PUBLIC_KEY ||
        process.env.VITE_VAPID_PUBLIC_KEY ||
        'BBg7It4T_RIoCuSEazs_7D6QLW4Ye56dBkZCftiKYi_OAi3WUN3DeuK1vVBxidxWhF37yMAKiMMaiy0B8gKvLrE'
      ).trim()
      const vapidPrivate = (process.env.VAPID_PRIVATE_KEY || '').trim()
      if (!vapidPublic || !vapidPrivate) {
        return res.status(200).json({
          ok: false,
          error: 'Vercel 환경변수 VAPID_PRIVATE_KEY가 적용되지 않았습니다. (저장 후 Redeploy 필요)',
        })
      }

      const supabaseUrl = (
        process.env.SUPABASE_URL ||
        process.env.VITE_SUPABASE_URL ||
        'https://vmaqsnijfiiymhqmmuic.supabase.co'
      ).trim()
      const supabaseKey = (
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.SUPABASE_ANON_KEY ||
        process.env.VITE_SUPABASE_ANON_KEY ||
        'sb_publishable_mqpyqG_37CW8lVIs4FDLXw_0ZzNvSHz'
      ).trim()
      const subHeaders = { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
      const subRes = await fetch(
        `${supabaseUrl}/rest/v1/admin_push_subscriptions?endpoint=eq.${encodeURIComponent(payload.endpoint)}&select=id,endpoint,p256dh,auth&limit=1`,
        { headers: subHeaders }
      )
      if (!subRes.ok) {
        const errText = await subRes.text().catch(() => '')
        return res.status(200).json({
          ok: false,
          error: `DB 조회 실패 (${subRes.status}): ${errText.slice(0, 120)}`,
        })
      }
      const subs = await subRes.json()
      const sub = Array.isArray(subs) ? subs[0] : null
      if (!sub) {
        return res.status(200).json({
          ok: false,
          error: 'DB에서 이 기기의 푸시 구독 정보를 찾지 못했습니다. 푸시를 껐다가 다시 켜주세요.',
        })
      }

      webpush.setVapidDetails('mailto:csjeju21@gmail.com', vapidPublic, vapidPrivate)
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({
          title: '🪔 신규회원: 테스트 님',
          body: '연락처: 01012345678 · 추천: 직접유입',
          tag: `new-member-test-${Date.now()}`,
          url: '/?openAdmin=members',
        })
      )
      return res.status(200).json({ ok: true, mode: 'test_push_sent' })
    }

    // 0-1. 관리자 설정 화면에서 호출하는 [소원등 테스트 푸시] 모드
    if (payload.action === 'test_lantern_push' && payload.endpoint) {
      const vapidPublic = (
        process.env.VAPID_PUBLIC_KEY ||
        process.env.VITE_VAPID_PUBLIC_KEY ||
        'BBg7It4T_RIoCuSEazs_7D6QLW4Ye56dBkZCftiKYi_OAi3WUN3DeuK1vVBxidxWhF37yMAKiMMaiy0B8gKvLrE'
      ).trim()
      const vapidPrivate = (process.env.VAPID_PRIVATE_KEY || '').trim()
      if (!vapidPublic || !vapidPrivate) {
        return res.status(200).json({
          ok: false,
          error: 'Vercel 환경변수 VAPID_PRIVATE_KEY가 적용되지 않았습니다. (저장 후 Redeploy 필요)',
        })
      }

      const supabaseUrl = (
        process.env.SUPABASE_URL ||
        process.env.VITE_SUPABASE_URL ||
        'https://vmaqsnijfiiymhqmmuic.supabase.co'
      ).trim()
      const supabaseKey = (
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.SUPABASE_ANON_KEY ||
        process.env.VITE_SUPABASE_ANON_KEY ||
        'sb_publishable_mqpyqG_37CW8lVIs4FDLXw_0ZzNvSHz'
      ).trim()
      const subHeaders = { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
      const subRes = await fetch(
        `${supabaseUrl}/rest/v1/admin_push_subscriptions?endpoint=eq.${encodeURIComponent(payload.endpoint)}&select=id,endpoint,p256dh,auth&limit=1`,
        { headers: subHeaders }
      )
      if (!subRes.ok) {
        const errText = await subRes.text().catch(() => '')
        return res.status(200).json({
          ok: false,
          error: `DB 조회 실패 (${subRes.status}): ${errText.slice(0, 120)}`,
        })
      }
      const subs = await subRes.json()
      const sub = Array.isArray(subs) ? subs[0] : null
      if (!sub) {
        return res.status(200).json({
          ok: false,
          error: 'DB에서 이 기기의 푸시 구독 정보를 찾지 못했습니다. 푸시를 껐다가 다시 켜주세요.',
        })
      }

      webpush.setVapidDetails('mailto:csjeju21@gmail.com', vapidPublic, vapidPrivate)
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({
          title: '🕯️ 새 소원등 접수: 테스트 님',
          body: '가족건강 · 01012345678 · 온 가족 무병장수와 평안을 발원합니다',
          tag: `lantern-test-${Date.now()}`,
          url: '/?openAdmin=prayers',
        })
      )
      return res.status(200).json({ ok: true, mode: 'test_lantern_push_sent' })
    }

    // 0-2. 온라인 소원등 접수 시 등록된 모든 관리자 기기에 무료 웹 푸시 발송
    if (payload.action === 'lantern_push') {
      const vapidPublic = (
        process.env.VAPID_PUBLIC_KEY ||
        process.env.VITE_VAPID_PUBLIC_KEY ||
        'BBg7It4T_RIoCuSEazs_7D6QLW4Ye56dBkZCftiKYi_OAi3WUN3DeuK1vVBxidxWhF37yMAKiMMaiy0B8gKvLrE'
      ).trim()
      const vapidPrivate = (process.env.VAPID_PRIVATE_KEY || '').trim()
      if (!vapidPublic || !vapidPrivate) {
        return res.status(200).json({ ok: false, reason: 'missing_vapid_private_key' })
      }

      const templeId = String(payload.templeId || 'sowonsa').trim()
      const supabaseUrl = (
        process.env.SUPABASE_URL ||
        process.env.VITE_SUPABASE_URL ||
        'https://vmaqsnijfiiymhqmmuic.supabase.co'
      ).trim()
      const supabaseKey = (
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.SUPABASE_ANON_KEY ||
        process.env.VITE_SUPABASE_ANON_KEY ||
        'sb_publishable_mqpyqG_37CW8lVIs4FDLXw_0ZzNvSHz'
      ).trim()
      const subHeaders = { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
      const subRes = await fetch(
        `${supabaseUrl}/rest/v1/admin_push_subscriptions?temple_id=eq.${encodeURIComponent(templeId)}&select=id,endpoint,p256dh,auth,user_agent`,
        { headers: subHeaders }
      )
      if (!subRes.ok) {
        return res.status(200).json({ ok: false, reason: 'sub_fetch_failed' })
      }
      const subs = (await subRes.json()).filter((s) => isPushTypeEnabled(s.user_agent, 'lantern'))
      const safeName = String(payload.believerName || '불자').trim().slice(0, 20)
      const safePhone = cleanPhone(payload.believerPhone)
      const safeCategory = String(payload.wishCategory || '소원등').trim().slice(0, 24)
      const safeWish = String(payload.wishText || '').trim().replace(/\s+/g, ' ').slice(0, 42)
      const isPaid = Boolean(payload.isPaid)

      const pushPayload = JSON.stringify({
        title: isPaid ? `🔥 유료 불사/소원등 접수: ${safeName} 님` : `🕯️ 새 소원등 접수: ${safeName} 님`,
        body: `${safeCategory}${safePhone ? ` · ${safePhone}` : ''}${safeWish ? ` · ${safeWish}` : ''}`,
        tag: `lantern-${Date.now()}`,
        url: '/?openAdmin=prayers',
      })

      webpush.setVapidDetails('mailto:csjeju21@gmail.com', vapidPublic, vapidPrivate)
      let sent = 0
      let failed = 0
      await Promise.all(
        (Array.isArray(subs) ? subs : []).map(async (sub) => {
          try {
            await webpush.sendNotification(
              { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
              pushPayload
            )
            sent += 1
          } catch (pushErr) {
            failed += 1
            const status = pushErr?.statusCode
            if (status === 404 || status === 410) {
              await fetch(
                `${supabaseUrl}/rest/v1/admin_push_subscriptions?id=eq.${encodeURIComponent(sub.id)}`,
                { method: 'DELETE', headers: subHeaders }
              ).catch(() => {})
            }
          }
        })
      )
      return res.status(200).json({ ok: true, mode: 'lantern_push_sent', sent, failed })
    }

    // 1. 웹훅 보안키 검증 (설정되어 있는 경우)
    const expectedSecret = (process.env.SUPABASE_WEBHOOK_SECRET || '').trim()
    if (expectedSecret) {
      const incomingSecret = String(
        req.headers['x-webhook-secret'] || req.query?.secret || ''
      ).trim()
      if (incomingSecret !== expectedSecret) {
        return res.status(401).json({ ok: false, error: 'Unauthorized webhook secret' })
      }
    }

    const eventType = String(payload.type || '').toUpperCase()
    const tableName = String(payload.table || '').toLowerCase()
    const record = payload.record || null

    if (eventType !== 'INSERT' || tableName !== 'members' || !record) {
      return res.status(200).json({ ok: true, mode: 'ignored', reason: 'not_members_insert' })
    }

    // 2. 종무소 수동 입력 / 엑셀 일괄 이관 제외 (온라인 신규 유입만 발송)
    const extra = record.extra_data && typeof record.extra_data === 'object' ? record.extra_data : {}
    if (
      extra.imported_from_excel === true ||
      extra.registered_by === 'jongmuso_pc' ||
      extra.registered_by === 'admin_manual'
    ) {
      return res.status(200).json({ ok: true, mode: 'skipped', reason: 'manual_or_excel_import' })
    }

    const memberPhone = cleanPhone(record.phone)
    if (memberPhone.length < 9) {
      return res.status(200).json({ ok: true, mode: 'skipped', reason: 'invalid_member_phone' })
    }

    const templeId = String(record.temple_id || 'sowonsa').trim()
    const supabaseUrl = (
      process.env.SUPABASE_URL ||
      process.env.VITE_SUPABASE_URL ||
      'https://vmaqsnijfiiymhqmmuic.supabase.co'
    ).trim()
    const supabaseKey = (
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      'sb_publishable_mqpyqG_37CW8lVIs4FDLXw_0ZzNvSHz'
    ).trim()

    // 3. 사찰별 수신 번호 목록 및 알림 활성화 여부 조회
    let notifyPhonesRaw = process.env.NEW_MEMBER_NOTIFY_PHONES || '010-4912-1083'
    let notifyEnabled = true
    let recommenderLabel = '직접유입'

    if (supabaseUrl && supabaseKey) {
      const headers = {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      }

      try {
        const templeRes = await fetch(
          `${supabaseUrl}/rest/v1/temples?id=eq.${encodeURIComponent(templeId)}&select=id,mobile_phone,new_member_notify_phones,new_member_notify_enabled&limit=1`,
          { headers }
        )
        if (templeRes.ok) {
          const rows = await templeRes.json()
          const temple = Array.isArray(rows) ? rows[0] : null
          if (temple) {
            if (temple.new_member_notify_enabled === false) {
              notifyEnabled = false
            }
            if (temple.new_member_notify_phones && String(temple.new_member_notify_phones).trim()) {
              notifyPhonesRaw = String(temple.new_member_notify_phones)
            } else if (temple.mobile_phone && String(temple.mobile_phone).trim()) {
              notifyPhonesRaw = String(temple.mobile_phone)
            }
          }
        }
      } catch (err) {
        console.error('temples lookup error:', err)
      }

      // 추천인 이름 간단 조회
      const parentCode = String(record.parent_code || '').trim()
      if (parentCode) {
        try {
          const parentRes = await fetch(
            `${supabaseUrl}/rest/v1/members?code=eq.${encodeURIComponent(parentCode)}&select=name&limit=1`,
            { headers }
          )
          if (parentRes.ok) {
            const pRows = await parentRes.json()
            if (Array.isArray(pRows) && pRows[0]?.name) {
              recommenderLabel = pRows[0].name
            }
          }
        } catch (err) {
          console.error('parent lookup error:', err)
        }
      }
    }

    // 3-1. 무료 Web Push 발송 (SMS ON/OFF 여부와 무관하게 항상 무료 발송)
    const pushSummary = { sent: 0, failed: 0, skipped: false }
    const vapidPublic = (
      process.env.VAPID_PUBLIC_KEY ||
      process.env.VITE_VAPID_PUBLIC_KEY ||
      'BBg7It4T_RIoCuSEazs_7D6QLW4Ye56dBkZCftiKYi_OAi3WUN3DeuK1vVBxidxWhF37yMAKiMMaiy0B8gKvLrE'
    ).trim()
    const vapidPrivate = (process.env.VAPID_PRIVATE_KEY || '').trim()

    if (vapidPublic && vapidPrivate && supabaseUrl && supabaseKey) {
      try {
        webpush.setVapidDetails('mailto:csjeju21@gmail.com', vapidPublic, vapidPrivate)
        const subHeaders = {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        }
        const subRes = await fetch(
          `${supabaseUrl}/rest/v1/admin_push_subscriptions?temple_id=eq.${encodeURIComponent(templeId)}&select=id,endpoint,p256dh,auth,user_agent`,
          { headers: subHeaders }
        )
        if (subRes.ok) {
          const subs = (await subRes.json()).filter((s) => isPushTypeEnabled(s.user_agent, 'member'))
          const safeName = String(record.name || '신규불자').trim()
          const pushPayload = JSON.stringify({
            title: `🪔 신규회원: ${safeName} 님`,
            body: `연락처: ${memberPhone} · 추천: ${recommenderLabel}`,
            tag: `new-member-${record.code || Date.now()}`,
            url: '/?openAdmin=members',
          })

          await Promise.all(
            (Array.isArray(subs) ? subs : []).map(async (sub) => {
              try {
                await webpush.sendNotification(
                  {
                    endpoint: sub.endpoint,
                    keys: { p256dh: sub.p256dh, auth: sub.auth },
                  },
                  pushPayload
                )
                pushSummary.sent += 1
              } catch (pushErr) {
                pushSummary.failed += 1
                const status = pushErr?.statusCode
                console.error('webpush send error:', status, pushErr?.body || pushErr?.message)
                if (status === 404 || status === 410) {
                  await fetch(
                    `${supabaseUrl}/rest/v1/admin_push_subscriptions?id=eq.${encodeURIComponent(sub.id)}`,
                    { method: 'DELETE', headers: subHeaders }
                  ).catch(() => {})
                }
              }
            })
          )
          console.log('[webhook-new-member] push result:', safeName, pushSummary)
        }
      } catch (err) {
        console.error('webpush dispatch error:', err)
      }
    } else {
      pushSummary.skipped = true
    }

    // 3-2. 단문 SMS 발송 (관리자가 알림 OFF로 끈 경우 SMS 비용 0원으로 스킵)
    if (!notifyEnabled) {
      return res.status(200).json({
        ok: true,
        mode: 'push_only',
        reason: 'sms_notify_disabled_in_temple',
        push: pushSummary,
      })
    }

    const targetPhones = Array.from(
      new Set(
        String(notifyPhonesRaw || '')
          .split(',')
          .map((p) => cleanPhone(p))
          .filter((p) => p.length >= 9)
      )
    )

    if (targetPhones.length === 0) {
      return res.status(200).json({
        ok: true,
        mode: 'push_only',
        reason: 'no_target_phones',
        push: pushSummary,
      })
    }

    // 4. 솔라피 단문 SMS 발송
    const apiKey = (process.env.SOLAPI_API_KEY || '').trim()
    const apiSecret = (process.env.SOLAPI_API_SECRET || '').trim()
    const sender = cleanPhone(process.env.SOLAPI_SENDER_PHONE || '01033065540')

    if (!apiKey || !apiSecret) {
      return res.status(200).json({
        ok: true,
        mode: 'simulated',
        reason: 'missing_solapi_keys',
        targets: targetPhones,
      })
    }

    const smsText = buildShortSmsText({
      name: record.name,
      phone: memberPhone,
      recommenderLabel,
    })

    const messages = targetPhones.map((to) => ({
      to,
      from: sender,
      text: smsText,
    }))

    const authHeader = makeSolapiAuthHeader(apiKey, apiSecret)
    const relayUrl = (process.env.SOLAPI_SMS_RELAY_URL || '').trim()
    const relaySecret = (process.env.SOLAPI_SMS_RELAY_SECRET || '').trim()

    const solapiRes = relayUrl
      ? await fetch(relayUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(relaySecret ? { 'x-relay-secret': relaySecret } : {}),
          },
          body: JSON.stringify({ authHeader, messages }),
        })
      : await fetch('https://api.solapi.com/messages/v4/send-many', {
          method: 'POST',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ messages }),
        })
    const solapiData = await solapiRes.json().catch(() => ({}))

    if (!solapiRes.ok) {
      console.error('Solapi SMS failed:', solapiRes.status, JSON.stringify(solapiData), 'sender:', sender, 'targets:', targetPhones)
      return res.status(502).json({
        ok: false,
        error: solapiData?.errorMessage || solapiData?.message || `Solapi HTTP ${solapiRes.status}`,
        details: solapiData,
      })
    }

    return res.status(200).json({
      ok: true,
      mode: 'live',
      sentCount: targetPhones.length,
      byteLength: getEucKrByteLength(smsText),
      push: pushSummary,
      solapiData,
    })
  } catch (error) {
    console.error('webhook-new-member error:', error)
    return res.status(500).json({
      ok: false,
      error: error?.message || 'Internal Server Error',
    })
  }
}
