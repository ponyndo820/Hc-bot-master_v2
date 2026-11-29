/*
   * ytdlp-opts.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile, execFileSync } from 'child_process';
import youtubedlPkg from 'youtube-dl-exec';

export const COOKIES_FILE = path.join(process.cwd(), 'database', 'yt-cookies.txt');

let envCache = { raw: null, file: null };

function resolveCookiesPath() {
  if (fs.existsSync(COOKIES_FILE)) return COOKIES_FILE;
  if (process.env.YT_COOKIES_FILE && fs.existsSync(process.env.YT_COOKIES_FILE)) return process.env.YT_COOKIES_FILE;
  const raw = process.env.YT_COOKIES;
  if (raw && raw.trim()) {
    if (envCache.raw === raw && envCache.file) return envCache.file;
    const text = raw.includes('\n') ? raw : raw.replace(/\\n/g, '\n');
    const file = path.join(os.tmpdir(), 'yt-cookies.txt');
    fs.writeFileSync(file, text.trim() + '\n', { mode: 0o600 });
    envCache = { raw, file };
    return file;
  }
  return null;
}

export function saveYoutubeCookies(rawText) {
  const out = ['# Netscape HTTP Cookie File'];
  let count = 0;
  let hasAuth = false;

  for (const original of String(rawText).replace(/\r/g, '').split('\n')) {
    let line = original.trim();
    if (!line) continue;
    if (line.startsWith('#') && !line.startsWith('#HttpOnly_')) continue;
    let fields = line.includes('\t') ? line.split('\t') : line.split(/\s+/);
    if (fields.length < 7) continue;
    if (fields.length > 7) fields = [...fields.slice(0, 6), fields.slice(6).join(' ')];
    if (!/youtube\.com|google\.com/i.test(fields[0])) continue;
    if (/^(SID|SAPISID|LOGIN_INFO|__Secure-[13]PSID|__Secure-3PAPISID)$/.test(fields[5])) hasAuth = true;
    out.push(fields.join('\t'));
    count++;
  }

  if (count < 3) throw new Error('Isi tidak terbaca sebagai cookies.txt (format Netscape) dari youtube.com.');
  if (!hasAuth) throw new Error('Cookies login tidak ditemukan (SID/SAPISID/LOGIN_INFO). Pastikan Anda sudah login YouTube sebelum mengekspor.');

  fs.mkdirSync(path.dirname(COOKIES_FILE), { recursive: true });
  fs.writeFileSync(COOKIES_FILE, out.join('\n') + '\n', { mode: 0o600 });
  return { count, file: COOKIES_FILE };
}

export function ytdlpBaseOptions() {
  const cookies = resolveCookiesPath();
  const opts = {
    noWarnings: true,
    addHeader: ['referer:https://www.youtube.com'],
  };
  if (cookies) {
  
    opts.cookies = cookies;
  } else {
    opts.extractorArgs = 'youtube:player_client=android,web';
  }
  if (process.env.ALLOW_INSECURE_TLS === '1') opts.noCheckCertificates = true;
  if (process.env.YT_PROXY) opts.proxy = process.env.YT_PROXY;

  const jsEnv = process.env.YT_JS_RUNTIME;
  const remoteEnv = process.env.YT_REMOTE_COMPONENTS;
  if (jsEnv) { if (jsEnv.toLowerCase() !== 'off') opts.jsRuntimes = jsEnv; }
  else if (ytdlpSupportsJs()) opts.jsRuntimes = 'node';
  if (remoteEnv) { if (remoteEnv.toLowerCase() !== 'off') opts.remoteComponents = remoteEnv; }
  
  if (process.env.YT_DEBUG === '1') delete opts.noWarnings;
  return opts;
}

const NM_YTDLP = path.join(process.cwd(), 'node_modules', 'youtube-dl-exec', 'bin', 'yt-dlp');
const IS_TERMUX = Boolean(process.env.TERMUX_VERSION) || /com\.termux/.test(process.env.PREFIX || '');

function findOnPath(name) {
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    if (!dir) continue;
    const p = path.join(dir, name);
    try {
      fs.accessSync(p, fs.constants.X_OK);
      if (fs.statSync(p).isFile()) return p;
    } catch {}
  }
  return null;
}

let _bin = null;
let _binVersion = '';
let _ytdlpPromise = null;
export const ytdlpBin = () => _bin;

const probeYtdlp = (bin) => new Promise((resolve) => {
  execFile(bin, ['--version'], { timeout: 30000 }, (err, stdout) => resolve(err ? null : String(stdout).trim()));
});

export function getYtdlp() {
  if (!_ytdlpPromise) {
    _ytdlpPromise = (async () => {
      const envBin = process.env.YTDLP_PATH || process.env.YOUTUBE_DL_PATH;
      const list = [envBin, ...(IS_TERMUX ? [findOnPath('yt-dlp'), NM_YTDLP] : [NM_YTDLP, findOnPath('yt-dlp')])]
        .filter(Boolean);
      const tried = [];
      for (const bin of [...new Set(list)]) {
        if (!fs.existsSync(bin)) { tried.push(`${bin} (tidak ada)`); continue; }
        const ver = await probeYtdlp(bin);
        if (ver) {
          _bin = bin;
          _binVersion = ver;
          return typeof youtubedlPkg.create === 'function' ? youtubedlPkg.create(bin) : youtubedlPkg;
        }
        tried.push(`${bin} (ada tapi gagal dijalankan)`);
      }
      const err = new Error(`yt-dlp tidak ditemukan / tidak bisa dijalankan. Dicoba: ${tried.join(', ') || '-'}`);
      err.code = 'YTDLP_MISSING';
      throw err;
    })();
    _ytdlpPromise.catch(() => { _ytdlpPromise = null; });
  }
  return _ytdlpPromise;
}

let jsSupportCache = null;
export function ytdlpSupportsJs() {
  if (jsSupportCache !== null) return jsSupportCache;
  if (!_bin) return false;
  try {
    const v = execFileSync(_bin, ['--version'], { timeout: 15000 }).toString().trim();
    const m = v.match(/^(\d{4})\.(\d{1,2})\.(\d{1,2})/);
    jsSupportCache = m ? Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]) >= 20251112 : false;
  } catch {
    jsSupportCache = false;
  }
  return jsSupportCache;
}

const runYtdlp = (args, timeout) => new Promise((resolve) => {
  execFile(_bin, args, { timeout }, (err, stdout, stderr) => {
    resolve({ ok: !err, out: `${stdout || ''}${stderr || ''}`.trim() });
  });
});


export async function updateYtdlp(channel = 'nightly') {
  await getYtdlp().catch(() => {});
  if (!_bin || !fs.existsSync(_bin)) throw new Error('Binary yt-dlp tidak ditemukan.');
  if (_bin !== NM_YTDLP) throw new Error('yt-dlp dipasang lewat sistem (pkg/pip), bukan node_modules. Perbarui dengan: pkg upgrade yt-dlp  atau  pip install -U yt-dlp');
  const before = (await runYtdlp(['--version'], 20000)).out;
  const upd = await runYtdlp(['--update-to', channel], 120000);
  const after = (await runYtdlp(['--version'], 20000)).out;
  jsSupportCache = null;
  return {
    ok: upd.ok,
    before,
    after,
    changed: before !== after,
    output: upd.out.split('\n').slice(-4).join('\n'),
  };
}

if (process.env.YT_AUTO_UPDATE === '1') {
  const t = setTimeout(() => {
    updateYtdlp()
      .then((r) => console.log(`[YTDLP] versi ${r.after}${r.changed ? ` (diperbarui dari ${r.before})` : ''}`))
      .catch((e) => console.log('[YTDLP] pembaruan otomatis dilewati:', e.message));
  }, 5000);
  t.unref?.();
}

export function isYoutubeBotBlock(err) {
  const msg = `${err?.stderr || ''} ${err?.message || ''}`;
  return /confirm you.?re not a bot|Sign in to confirm/i.test(msg);
}

export function youtubeErrorMessage(err, fallback) {
  if (err?.code === 'YTDLP_MISSING' || err?.code === 'ENOENT') {
    return '❌ Fitur download YouTube sedang tidak tersedia (yt-dlp belum terpasang di server bot). Hubungi owner.';
  }
  if (isYoutubeBotBlock(err)) {
    return '❌ YouTube sedang memblokir server bot ini (verifikasi anti-bot).\nOwner perlu memperbarui cookies YouTube (.setytcookies atau YT_COOKIES). Coba lagi nanti.';
  }
  return fallback;
}

getYtdlp()
  .then(() => console.log(`[YTDLP] memakai ${_bin} (versi ${_binVersion})`))
  .catch((e) => {
    console.log(`[YTDLP] ${e.message}`);
    console.log(IS_TERMUX
      ? '[YTDLP] Termux: jalankan  pkg install yt-dlp ffmpeg python  lalu coba lagi (tanpa restart pun bisa).'
      : '[YTDLP] Pasang yt-dlp (paket sistem / pip install -U yt-dlp) atau set env YTDLP_PATH=/path/ke/yt-dlp');
  });
if (!findOnPath('ffmpeg')) {
  console.log('[YTDLP] ffmpeg tidak ditemukan di PATH. ytmp3/ytmp4 membutuhkannya' + (IS_TERMUX ? ' (pkg install ffmpeg).' : '.'));
}
