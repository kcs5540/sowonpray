const CACHE_NAME = 'sowonpray-cache-v88'

self.addEventListener('install', (event) => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key)
          }
        })
      )
    }).then(() => self.clients.claim())
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return

  // HTML 문서 페이지 요청은 브라우저 캐시 무조건 건너뛰고 최신 서버 배포본 로드
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(() => {
        return caches.match(event.request)
      })
    )
    return
  }

  // JS/CSS 및 데이터 요청은 항상 최신 서버 리소스 우선 로드 (캐시 오염 방지)
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' }).catch(() => {
      return caches.match(event.request)
    })
  )
})

// 무료 Web Push 수신 처리 (앱이 꺼져 있어도 OS 알림 표시)
self.addEventListener('push', (event) => {
  let payload = {
    title: '🪔 제주 소원사 신규회원 알림',
    body: '새로운 불자님이 모바일 법당에 가입하셨습니다.',
    url: '/?openAdmin=members',
  }
  try {
    if (event.data) {
      const parsed = event.data.json()
      payload = { ...payload, ...parsed }
    }
  } catch (e) {
    try {
      const text = event.data ? event.data.text() : ''
      if (text) payload.body = text
    } catch (err) {}
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icon-192.png',
      badge: '/favicon-32x32.png',
      vibrate: [180, 80, 180],
      tag: payload.tag || 'sowonsa-new-member',
      renotify: true,
      data: { url: payload.url || '/?openAdmin=members' },
    })
  )
})

// 알림 클릭 시 모바일 법당 창 포커스 또는 새로 열기
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const targetUrl = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus()
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl)
      }
    })
  )
})
