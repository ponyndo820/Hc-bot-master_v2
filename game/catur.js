
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HTML_FILE = path.join(__dirname, 'catur.html');

export const CFG = {
  mode: 'auto',
  levelAwal: 'sedang',
  jedaMs: 15 * 1000,
  maksBytes: 64 * 1024,
  sender: null,
};

const LEVEL = { mudah: 'mudah', gampang: 'mudah', easy: 'mudah', sedang: 'sedang', normal: 'sedang', medium: 'sedang', sulit: 'sulit', susah: 'sulit', hard: 'sulit' };
const LABEL = { mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' };

const lastUse = new Map();
let hintShown = false;
let cache = { mtime: 0, text: '' };

function loadTemplate() {
  const st = fs.statSync(HTML_FILE);
  if (!cache.text || st.mtimeMs !== cache.mtime) cache = { mtime: st.mtimeMs, text: fs.readFileSync(HTML_FILE, 'utf8') };
  return cache.text;
}

function compact(html) {
  return html.split('\n').map((l) => l.trim()).filter((l) => l && !/^(\/\/|\/\*(?!@).*\*\/$)/.test(l)).join('\n');
}

export function buildCaturHtml({ level = CFG.levelAwal, botName = '' } = {}) {
  const cfg = JSON.stringify({ bot: String(botName || ''), level: LEVEL[level] || 'sedang' })
    .replace(/</g, '\\u003c')
    .replace(/[\u2028\u2029]/g, '');
  const html = loadTemplate().replace(/\/\*@CFG\*\/[\s\S]*?\/\*@END\*\//, () => '/*@CFG*/' + cfg + '/*@END*/');
  return compact(html);
}

function parseArgs(args) {
  const out = { level: CFG.levelAwal, mode: null, layar: false, bantuan: false };
  for (const a of args.map((x) => String(x).toLowerCase())) {
    if (LEVEL[a]) out.level = LEVEL[a];
    else if (a === 'file') out.mode = 'file';
    else if (a === 'html') out.mode = 'html';
    else if (a === 'layar' || a === 'screen') out.layar = true;
    else if (['help', 'bantuan', '?'].includes(a)) out.bantuan = true;
  }
  return out;
}

async function kirimPesanHtml(hc, jid, html, opts) {
  if (typeof CFG.sender === 'function') { await CFG.sender(hc, jid, html, opts); return true; }
  if (typeof hc.sendHTML === 'function') {
    await hc.sendHTML(jid, html, opts.layar ? { screen: true, title: opts.title } : { text: opts.text });
    return true;
  }
  return false;
}

export async function caturCommand({ hc, m, from, args = [], prefix = '.', reply, settings = {}, isCreator = false }) {
  try {
    const opt = parseArgs(args);
    if (opt.bantuan) {
      return await reply(`*CATUR vs AI*\n\n${prefix}catur  → main level sedang\n${prefix}catur mudah | sedang | sulit  → pilih level\n${prefix}catur file  → kirim sebagai file .html\n${prefix}catur layar  → buka di layar penuh (jika didukung library)\n\nKamu main putih. Ketuk bidak, lalu petak tujuan.`);
    }
    
    const sisa = (lastUse.get(from) || 0) + CFG.jedaMs - Date.now();
    if (!isCreator && sisa > 0) return await reply(`Tunggu ${Math.ceil(sisa / 1000)} detik lagi ya Sayang ⏳`);
    lastUse.set(from, Date.now());
    
    const botName = (Array.isArray(settings.botName) ? settings.botName[0] : settings.botName) || settings.packname || '';
    const html = buildCaturHtml({ level: opt.level, botName });
    if (Buffer.byteLength(html, 'utf8') > CFG.maksBytes) return await reply('Ukuran game terlalu besar untuk dikirim.');
    
    const text = `♟️ *CATUR vs AI*\nLevel: ${LABEL[opt.level]}`;
    const mode = opt.mode || CFG.mode;
    let terkirim = false;
    
    if (mode !== 'file') {
      try {
        terkirim = await kirimPesanHtml(hc, from, html, { text, layar: opt.layar, title: 'Catur vs AI' });
      } catch (e) {
        console.error('[catur] gagal kirim pesan HTML:', e?.message || e);
      }
      if (!terkirim && mode === 'html') {
        return await reply('Pesan HTML belum bisa dikirim. Library WhatsApp bot ini belum mendukungnya, atau pengirimannya gagal. Pakai .catur file untuk kirim sebagai file.');
      }
    }
    
    if (!terkirim) {
      await hc.sendMessage(from, {
        document: Buffer.from(html, 'utf8'),
        mimetype: 'text/html',
        fileName: 'Catur.html',
        caption: `${text}\n\nBuka file ini di browser (Chrome) untuk main lawan AI. Bisa dimainkan offline.`,
      }, { quoted: m });
      if (isCreator && !hintShown && mode === 'auto') {
        hintShown = true;
        await reply('Info owner: game dikirim sebagai file karena library bot belum punya hc.sendHTML. Untuk tampil langsung di chat, library harus mendukung pesan HTML (lihat catatan di game/catur.js).');
      }
    }
  } catch (e) {
    console.error('[catur] error:', e);
    try { await reply(settings.mess?.fil || 'Yah Gagal ☹️'); } catch {}
  }
}
