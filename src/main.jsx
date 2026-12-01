import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import './index.css'

// 새 배포 직후 구버전 탭에서 동적 청크 로드 실패 시 오류창 대신 자동 최신화
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    const lastReload = Number(sessionStorage.getItem('sowonpray_chunk_reload_at') || 0)
    if (Date.now() - lastReload > 15000) {
      sessionStorage.setItem('sowonpray_chunk_reload_at', String(Date.now()))
      window.location.reload()
    }
  })
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)

// PWA Service Worker 등록 (스마트폰 앱 설치 지원 및 최신 배포본 자동 갱신)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      // 1) 즉시 백그라운드 최신 버전 체크
      reg.update()

      // 2) 새 버전 대기 시 즉시 활성화
      if (reg.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' })
      }

      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              window.location.reload()
            }
          })
        }
      })
    }).catch((err) => {
      console.log('SW registration note:', err)
    })

    // 새 서비스워커가 활성화되면 화면 자동 갱신
    let refreshing = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!refreshing) {
        refreshing = true
        window.location.reload()
      }
    })
  })
}
