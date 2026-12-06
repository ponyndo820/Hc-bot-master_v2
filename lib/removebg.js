/*
   * removebg.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
import settings from '../settings.js'

// remove.bg resmi sudah tutup (1 Des 2026). Modul ini memakai API pihak ketiga yang kompatibel
// dengan format remove.bg: POST multipart (image_file) dan API key di header.
// Pengaturan dibaca dari variabel lingkungan dulu, lalu dari settings.removebg di settings.js.
export function getRemoveBgConfig() {
  const s = settings.removebg || {}
  const pick = (...v) => v.map((x) => String(x ?? '').trim()).find(Boolean) || ''
  return {
    key: pick(process.env.REMOVEBG_API_KEY, s.apiKey, s.apikey),
    endpoint: pick(process.env.REMOVEBG_ENDPOINT, s.endpoint),
    authHeader: pick(process.env.REMOVEBG_AUTH_HEADER, s.authHeader) || 'X-Api-Key',
    authPrefix: process.env.REMOVEBG_AUTH_PREFIX ?? s.authPrefix ?? '',
  }
}

const isPng = (b) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47
const isJpg = (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
const isWebp = (b) => b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP'

function imageMime(b) {
  if (isPng(b)) return 'image/png'
  if (isJpg(b)) return 'image/jpeg'
  if (isWebp(b)) return 'image/webp'
  return null
}

function logErr(tag, e, extra = '') {
  console.error(`[removebg:${tag}]`, e?.code || e?.name || '', e?.message || e || '', extra)
}

export async function removeBgApi(buffer, cfg = getRemoveBgConfig()) {
  try {
    const inType = isPng(buffer) ? 'image/png' : 'image/jpeg'
    const form = new FormData()
    form.append('image_file', new Blob([buffer], { type: inType }), inType === 'image/png' ? 'image.png' : 'image.jpg')
    form.append('size', 'auto')
    form.append('format', 'png')

    const res = await fetch(cfg.endpoint, {
      method: 'POST',
      headers: { [cfg.authHeader]: `${cfg.authPrefix}${cfg.key}` },
      body: form,
      signal: AbortSignal.timeout(60000)
    })
    const out = Buffer.from(await res.arrayBuffer())

    if (!res.ok) {
      logErr('api', null, `status=${res.status} body=${out.toString('utf-8').slice(0, 300)}`)
      const s = res.status
      let error = `API remove background gagal (status ${s}).`
      if (s === 401 || s === 403) error = 'API key tidak valid.'
      else if (s === 402) error = 'Kredit/kuota API sudah habis.'
      else if (s === 404) error = 'Endpoint API tidak ditemukan (cek REMOVEBG_ENDPOINT).'
      else if (s === 400 || s === 413 || s === 415 || s === 422) error = 'Gambar ditolak oleh API (format/ukuran tidak didukung).'
      else if (s === 429) error = 'Terlalu banyak request ke API, coba lagi sebentar.'
      else if (s >= 500) error = 'Server API sedang bermasalah, coba lagi nanti.'
      return { buffer: null, error }
    }

    const mime = imageMime(out)
    if (!mime) {
      logErr('format', null, `respons bukan gambar: ${out.toString('utf-8').slice(0, 200)}`)
      return { buffer: null, error: 'Respons API bukan gambar (cek endpoint dan format API-nya).' }
    }
    return { buffer: out, mime, error: null }
  } catch (e) {
    logErr('api', e)
    const timeout = e?.name === 'TimeoutError' || e?.name === 'AbortError'
    return { buffer: null, error: timeout ? 'Koneksi ke API timeout.' : 'Gagal menghubungi API (jaringan/endpoint salah).' }
  }
}

// ---- Penyedia tanpa API key: endpoint web Pixelcut (TIDAK resmi & tidak berdokumen) ----
// Meniru permintaan dari situs web mereka, jadi bisa berubah atau diblokir kapan saja.
// Matikan dengan settings.removebg.pixelcutWeb = false atau variabel REMOVEBG_PIXELCUT_WEB=0.
const PIXELCUT_WEB_URL = () => process.env.REMOVEBG_PIXELCUT_URL || 'https://api2.pixelcut.app/image/matte/v1'
const PIXELCUT_WEB_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'sec-ch-ua': '"Chromium";v="139", "Not;A=Brand";v="99"',
  'x-locale': 'en',
  'x-client-version': 'web:pixa.com:4a5b0af2',
  'sec-ch-ua-mobile': '?1',
  'sec-ch-ua-platform': '"Android"',
  'origin': 'https://www.pixa.com',
  'sec-fetch-site': 'cross-site',
  'sec-fetch-mode': 'cors',
  'sec-fetch-dest': 'empty',
  'referer': 'https://www.pixa.com/',
  'accept-language': 'id-ID,id;q=0.9,en-AU;q=0.8,en;q=0.7,en-US;q=0.6'
}

export function pixelcutWebEnabled() {
  if (process.env.REMOVEBG_PIXELCUT_WEB === '0') return false
  return (settings.removebg || {}).pixelcutWeb !== false
}

export async function removeBgPixelcutWeb(buffer) {
  try {
    const inType = isPng(buffer) ? 'image/png' : 'image/jpeg'
    const form = new FormData()
    form.append('image', new Blob([buffer], { type: inType }), inType === 'image/png' ? 'image.png' : 'image.jpg')
    form.append('format', 'png')
    form.append('model', 'v1')

    const res = await fetch(PIXELCUT_WEB_URL(), {
      method: 'POST',
      headers: PIXELCUT_WEB_HEADERS,
      body: form,
      signal: AbortSignal.timeout(60000)
    })
    const out = Buffer.from(await res.arrayBuffer())

    if (!res.ok) {
      logErr('pixelcut-web', null, `status=${res.status} body=${out.toString('utf-8').slice(0, 300)}`)
      const s = res.status
      let error = `Layanan Pixelcut gagal (status ${s}).`
      if (s === 401 || s === 403) error = 'Layanan Pixelcut menolak permintaan (kemungkinan diblokir atau aturannya berubah).'
      else if (s === 404 || s === 410) error = 'Endpoint Pixelcut sudah tidak ada atau berubah.'
      else if (s === 400 || s === 413 || s === 415 || s === 422) error = 'Gambar ditolak Pixelcut (format/ukuran tidak didukung).'
      else if (s === 429) error = 'Terlalu banyak request ke Pixelcut, coba lagi sebentar.'
      else if (s >= 500) error = 'Server Pixelcut sedang bermasalah, coba lagi nanti.'
      return { buffer: null, error }
    }

    const mime = imageMime(out)
    if (!mime) {
      logErr('pixelcut-web', null, `respons bukan gambar: ${out.toString('utf-8').slice(0, 200)}`)
      return { buffer: null, error: 'Respons Pixelcut bukan gambar (format layanan kemungkinan berubah).' }
    }
    return { buffer: out, mime, error: null }
  } catch (e) {
    logErr('pixelcut-web', e)
    const timeout = e?.name === 'TimeoutError' || e?.name === 'AbortError'
    return { buffer: null, error: timeout ? 'Koneksi ke Pixelcut timeout.' : 'Gagal menghubungi Pixelcut (jaringan).' }
  }
}

export async function removeBgLocal(buffer) {
  try {
    const { removeBackground } = await import('@imgly/background-removal-node')
    const blob = await removeBackground(new Blob([buffer], { type: 'image/jpeg' }), {
      model: 'small',
      output: { format: 'image/png' }
    })
    return { buffer: Buffer.from(await blob.arrayBuffer()), mime: 'image/png', error: null }
  } catch (e) {
    logErr('local', e)
    const notInstalled = e?.code === 'ERR_MODULE_NOT_FOUND'
    return { buffer: null, error: notInstalled ? 'Library lokal belum terpasang.' : 'Pemrosesan lokal gagal.' }
  }
}

export async function removeBg(buffer) {
  const cfg = getRemoveBgConfig()
  const errors = []

  const webOn = pixelcutWebEnabled()

  if (cfg.key && cfg.endpoint) {
    const r = await removeBgApi(buffer, cfg)
    if (r.buffer) return { buffer: r.buffer, mime: r.mime, source: 'api', errors }
    errors.push(r.error)
  } else if (!webOn) {
    errors.push(!cfg.key && !cfg.endpoint ? 'API key dan endpoint belum diatur.' : !cfg.key ? 'API key belum diatur.' : 'Endpoint API belum diatur.')
  }

  if (webOn) {
    const w = await removeBgPixelcutWeb(buffer)
    if (w.buffer) return { buffer: w.buffer, mime: w.mime, source: 'pixelcut-web', errors }
    errors.push(w.error)
  }

  const l = await removeBgLocal(buffer)
  if (l.buffer) return { buffer: l.buffer, mime: l.mime, source: 'local', errors }
  errors.push(l.error)

  return { buffer: null, mime: null, source: null, errors }
}
