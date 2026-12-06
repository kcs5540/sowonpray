import QRCode from 'qrcode'

export async function downloadMemberQrCard({ name, code, qrDataUrl, showToast }) {
  if (!qrDataUrl && !code) return
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://sowonpray.vercel.app'
  const refUrl = `${origin}/?ref=${code}`

  try {
    // 고해상도(900x1240) 제주 소원사 다크골드 프리미엄 QR 카드 합성
    const W = 900
    const H = 1240
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')

    const drawRoundedRect = (x, y, w, h, r) => {
      ctx.beginPath()
      ctx.moveTo(x + r, y)
      ctx.lineTo(x + w - r, y)
      ctx.quadraticCurveTo(x + w, y, x + w, y + r)
      ctx.lineTo(x + w, y + h - r)
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
      ctx.lineTo(x + r, y + h)
      ctx.quadraticCurveTo(x, y + h, x, y + h - r)
      ctx.lineTo(x, y + r)
      ctx.quadraticCurveTo(x, y, x + r, y)
      ctx.closePath()
    }

    // 1. 다크골드 배경 그라데이션 + 중앙 은은한 황금빛 후광
    const bgGrad = ctx.createLinearGradient(0, 0, W, H)
    bgGrad.addColorStop(0, '#231C15')
    bgGrad.addColorStop(0.5, '#19140F')
    bgGrad.addColorStop(1, '#120E0B')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, W, H)

    const glow = ctx.createRadialGradient(W / 2, 520, 60, W / 2, 520, 440)
    glow.addColorStop(0, 'rgba(245, 208, 97, 0.16)')
    glow.addColorStop(1, 'rgba(245, 208, 97, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, W, H)

    // 2. 고급 이중 황금 테두리 프레임
    drawRoundedRect(32, 32, W - 64, H - 64, 36)
    ctx.strokeStyle = '#C59B27'
    ctx.lineWidth = 3
    ctx.stroke()

    drawRoundedRect(46, 46, W - 92, H - 92, 28)
    ctx.strokeStyle = 'rgba(245, 208, 97, 0.32)'
    ctx.lineWidth = 1.5
    ctx.stroke()

    // 3. 상단 엠블럼 & 신도 복덕 인연 타이틀
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    ctx.fillStyle = '#F5D061'
    ctx.font = '700 24px "Noto Serif KR", "Batang", Georgia, serif'
    ctx.fillText('卍   제 주  소 원 사  전 용  Q R', W / 2, 118)

    const displayName = String(name || '소원사').trim()
    ctx.fillStyle = '#FAF8F5'
    ctx.font = '800 44px "Noto Serif KR", "Batang", Georgia, serif'
    ctx.fillText(`${displayName} 님의 복덕 인연 QR`, W / 2, 182)

    // 4. 순백색 고대비 QR 카드 (스캔 인식률 100% 보장)
    const qrBoxSize = 540
    const qrBoxX = (W - qrBoxSize) / 2
    const qrBoxY = 242

    ctx.save()
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)'
    ctx.shadowBlur = 32
    ctx.shadowOffsetY = 12
    drawRoundedRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 32)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.restore()

    drawRoundedRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 32)
    ctx.strokeStyle = '#D4AF37'
    ctx.lineWidth = 3
    ctx.stroke()

    const hiResQrUrl = await QRCode.toDataURL(refUrl, {
      width: 480,
      margin: 2,
      color: { dark: '#1B1815', light: '#FFFFFF' },
    })

    await new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        ctx.drawImage(img, qrBoxX + 30, qrBoxY + 30, 480, 480)
        resolve()
      }
      img.onerror = reject
      img.src = hiResQrUrl
    })

    // 5. 황금 장식 구분선
    const divY = 842
    const lineGradLeft = ctx.createLinearGradient(140, divY, W / 2 - 28, divY)
    lineGradLeft.addColorStop(0, 'rgba(245, 208, 97, 0)')
    lineGradLeft.addColorStop(1, 'rgba(245, 208, 97, 0.85)')
    ctx.strokeStyle = lineGradLeft
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(140, divY)
    ctx.lineTo(W / 2 - 28, divY)
    ctx.stroke()

    const lineGradRight = ctx.createLinearGradient(W / 2 + 28, divY, W - 140, divY)
    lineGradRight.addColorStop(0, 'rgba(245, 208, 97, 0.85)')
    lineGradRight.addColorStop(1, 'rgba(245, 208, 97, 0)')
    ctx.strokeStyle = lineGradRight
    ctx.beginPath()
    ctx.moveTo(W / 2 + 28, divY)
    ctx.lineTo(W - 140, divY)
    ctx.stroke()

    ctx.fillStyle = '#F5D061'
    ctx.font = '700 24px serif'
    ctx.fillText('◆', W / 2, divY)

    // 6. 제주 소원사 모바일 법당 공식 타이틀 + 안내문
    ctx.fillStyle = '#F5D061'
    ctx.font = '800 42px "Noto Serif KR", "Batang", Georgia, serif'
    ctx.fillText('제주 소원사 모바일 법당', W / 2, 910)

    ctx.fillStyle = '#D6CEC2'
    ctx.font = '500 22px "Pretendard", "Malgun Gothic", sans-serif'
    ctx.fillText('스마트폰 카메라로 QR을 비추시면 인연 법당으로 바로 연결됩니다', W / 2, 964)

    // 7. 전용 초대 링크 고급 필(Pill) 박스
    const pillW = 736
    const pillH = 66
    const pillX = (W - pillW) / 2
    const pillY = 1008

    drawRoundedRect(pillX, pillY, pillW, pillH, 33)
    ctx.fillStyle = 'rgba(245, 208, 97, 0.10)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(245, 208, 97, 0.55)'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#FDE68A'
    ctx.font = '700 23px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    ctx.fillText(refUrl, W / 2, pillY + pillH / 2 + 1)

    // 8. 하단 사찰 공식 주소 & 종무소 안내
    ctx.fillStyle = '#9E9282'
    ctx.font = '500 18px "Pretendard", "Malgun Gothic", sans-serif'
    ctx.fillText('제주특별자치도 제주시 죽성서길 75  ·  종무소 064-805-2007', W / 2, 1138)

    const finalDataUrl = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = finalDataUrl
    a.download = `제주소원사_모바일법당_인연QR_${displayName || code}.png`
    a.click()
    showToast('💾 고급 제주 소원사 모바일 법당 QR 카드가 저장되었습니다!')
  } catch (err) {
    // 폴백: 기본 QR 이미지 저장
    const a = document.createElement('a')
    a.href = qrDataUrl
    a.download = `제주소원사_인연QR_${name || code}.png`
    a.click()
    showToast('💾 QR코드 이미지가 저장되었습니다.')
  }
}
