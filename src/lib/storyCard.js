// Membuat "kartu cerita" lokasi (PNG 1080×1350, rasio Instagram) langsung di browser dengan canvas.
import { GEO, project, DOTS } from '../data/indonesiaGeo'
import { SEVERITY, STATUS, CAUSES, WATER_SOURCES, PENDING_COLOR } from './constants'
import { PARAMETERS, assess, MAX_SCORE } from './assessment'
import { fmtNumber, fmtDate } from './format'
import { isVerified } from './selectors'

const W = 1080
const H = 1350
const FONT = '"DM Sans Variable", system-ui, sans-serif'

function wrap(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = String(text).split(' ')
  let line = ''
  let lines = 0
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i]
    if (ctx.measureText(test).width > maxW && line) {
      lines++
      if (lines === maxLines) { ctx.fillText(`${line}…`, x, y); return y + lineH }
      ctx.fillText(line, x, y)
      line = words[i]; y += lineH
    } else line = test
  }
  ctx.fillText(line, x, y)
  return y + lineH
}

function pill(ctx, x, y, text, color, dot) {
  ctx.font = `500 26px ${FONT}`
  const w = ctx.measureText(text).width + (dot ? 64 : 40)
  ctx.fillStyle = color + '29'
  ctx.beginPath(); ctx.roundRect(x, y, w, 52, 26); ctx.fill()
  if (dot) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + 28, y + 26, 8, 0, Math.PI * 2); ctx.fill() }
  ctx.fillStyle = '#F5F2E9'
  ctx.fillText(text, x + (dot ? 46 : 20), y + 35)
  return x + w + 14
}

export async function renderStoryCard(record) {
  try { await document.fonts.load(`600 72px ${FONT}`); await document.fonts.load(`400 28px ${FONT}`) } catch { /* pakai font cadangan */ }
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')
  const verified = isVerified(record)
  const level = record.severity
  const color = verified ? SEVERITY[level].color : PENDING_COLOR
  const { score } = assess(record.assessment)

  // latar
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#1B3129'); bg.addColorStop(1, '#203B32')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(W * 0.75, 160, 0, W * 0.75, 160, 620)
  glow.addColorStop(0, 'rgba(222,215,200,.08)'); glow.addColorStop(1, 'rgba(222,215,200,0)')
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H)

  // kepala
  ctx.font = `600 40px ${FONT}`
  ctx.font = `400 48px "Newsreader Variable", Georgia, serif`; ctx.fillStyle = '#F5F2E9'; ctx.fillText('TitikAir', 60, 96)
  ctx.font = `400 26px ${FONT}`; ctx.fillStyle = '#B7B9A8'; ctx.textAlign = 'right'
  ctx.fillText(`Kartu cerita ${record.id}`, W - 60, 94); ctx.textAlign = 'left'

  // peta Nusantara titik-titik dengan lokasi disorot
  const s = (W - 120) / GEO.width
  const ox = 60, oy = 150
  ctx.fillStyle = 'rgba(245,242,233,.22)'
  for (let i = 0; i < DOTS.length; i += 2) { ctx.beginPath(); ctx.arc(ox + DOTS[i] * s, oy + DOTS[i + 1] * s, 1.6, 0, Math.PI * 2); ctx.fill() }
  const [px, py] = project(record.latitude, record.longitude)
  const lx = ox + px * s, ly = oy + py * s
  for (const [r, a] of [[46, 0.12], [30, 0.25]]) { ctx.strokeStyle = color; ctx.globalAlpha = a * 2; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.stroke() }
  ctx.globalAlpha = 1
  const g2 = ctx.createRadialGradient(lx, ly, 0, lx, ly, 60); g2.addColorStop(0, color + '88'); g2.addColorStop(1, color + '00')
  ctx.fillStyle = g2; ctx.fillRect(lx - 60, ly - 60, 120, 120)
  ctx.fillStyle = color; ctx.strokeStyle = '#1B3129'; ctx.lineWidth = 4
  ctx.beginPath(); ctx.arc(lx, ly, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke()

  // nama dan wilayah
  let y = oy + GEO.height * s + 120
  ctx.fillStyle = '#F5F2E9'; ctx.font = `600 76px ${FONT}`
  y = wrap(ctx, record.name, 60, y, 700, 84, 2)
  ctx.font = `400 32px ${FONT}`; ctx.fillStyle = '#D6D1C3'
  ctx.fillText(`Kab. ${record.regency}, ${record.province}`, 60, y + 4)

  // indikator tetes air (kanan)
  const dx = W - 60 - 150, dy = oy + GEO.height * s + 40
  const drop = new Path2D('M32 3C22 16 12 28 12 40a20 20 0 0 0 40 0C52 28 42 16 32 3Z')
  ctx.save(); ctx.translate(dx, dy); ctx.scale(150 / 64, 150 / 64)
  ctx.fillStyle = 'rgba(245,242,233,.07)'; ctx.fill(drop)
  ctx.save(); ctx.clip(drop)
  const top = 6 + (1 - score / MAX_SCORE) * 52
  const lg = ctx.createLinearGradient(0, top, 0, 64); lg.addColorStop(0, color); lg.addColorStop(1, color + '88')
  ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(0, top)
  for (let x = 0; x <= 64; x += 4) ctx.lineTo(x, top + Math.sin(x / 5) * 1.4)
  ctx.lineTo(64, 64); ctx.lineTo(0, 64); ctx.closePath(); ctx.fill()
  ctx.restore()
  ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke(drop)
  ctx.restore()
  ctx.textAlign = 'center'; ctx.fillStyle = '#F5F2E9'; ctx.font = `600 44px ${FONT}`
  ctx.fillText(`${score}/${MAX_SCORE}`, dx + 75, dy + 200)
  ctx.font = `400 22px ${FONT}`; ctx.fillStyle = '#B7B9A8'; ctx.fillText('skor kondisi', dx + 75, dy + 232)
  ctx.textAlign = 'left'

  // label tingkat dan status
  y += 50
  let x = 60
  x = pill(ctx, x, y, verified ? `Tingkat ${SEVERITY[level].label.toLowerCase()}` : 'Belum terverifikasi', color, true)
  pill(ctx, x, y, STATUS[record.verificationStatus].label, '#DED7C8', false)

  // fakta
  y += 120
  const quality = PARAMETERS.find((p) => p.key === 'quality').options[record.assessment.quality]
  const distance = PARAMETERS.find((p) => p.key === 'distance').options[record.assessment.distance]
  const facts = [
    ['Warga terdampak', `${fmtNumber(record.affectedPopulation)} jiwa`],
    ['Sumber air', WATER_SOURCES[record.waterSource] || '—'],
    ['Penyebab', CAUSES[record.primaryCause] || '—'],
    ['Jarak ke sumber', distance],
  ]
  facts.forEach(([k, v], i) => {
    const fx = 60 + (i % 2) * 490, fy = y + Math.floor(i / 2) * 110
    ctx.fillStyle = 'rgba(245,242,233,.12)'; ctx.fillRect(fx, fy - 40, 2, 86)
    ctx.font = `400 24px ${FONT}`; ctx.fillStyle = '#B7B9A8'; ctx.fillText(k, fx + 22, fy - 8)
    ctx.font = `500 34px ${FONT}`; ctx.fillStyle = '#F5F2E9'; wrap(ctx, v, fx + 22, fy + 34, 430, 38, 1)
  })

  // deskripsi
  y += 230
  ctx.font = `400 28px ${FONT}`; ctx.fillStyle = '#D6D1C3'
  wrap(ctx, `${record.description} Kualitas air dilaporkan: ${quality.toLowerCase()}.`, 60, y, W - 120, 40, 2)

  // kaki
  ctx.fillStyle = 'rgba(245,242,233,.1)'; ctx.fillRect(60, H - 130, W - 120, 1)
  ctx.font = `500 30px ${FONT}`; ctx.fillStyle = '#F5F2E9'; ctx.fillText('Setiap tetes punya cerita.', 60, H - 76)
  ctx.font = `400 22px ${FONT}`; ctx.fillStyle = '#B7B9A8'; ctx.textAlign = 'right'
  ctx.fillText(record.source === 'sample' ? 'Data simulasi untuk prototipe' : `Dilaporkan ${fmtDate(record.reportDate)}`, W - 60, H - 78)
  ctx.textAlign = 'left'

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Gagal membuat gambar'))), 'image/png'))
}

export async function downloadStoryCard(record) {
  const blob = await renderStoryCard(record)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `titikair-${record.id}.png`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
