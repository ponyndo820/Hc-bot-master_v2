
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { senderRichHtml } from './richhtml.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HTML_FILE = path.join(__dirname, 'desapony.html');

export const CFG = {
  url: 'https://ponyndo.dpdns.org/Game/desa_kuda_pony.html',
  jedaMs: 15 * 1000,
  maksBytes: 64 * 1024,
  sender: senderRichHtml,
};

const lastUse = new Map();
let hintShown = false;
let cache = { mtime: 0, text: '' };

function loadTemplate() {
  const st = fs.statSync(HTML_FILE);
  if (!cache.text || st.mtimeMs !== cache.mtime) cache = { mtime: st.mtimeMs, text: fs.readFileSync(HTML_FILE, 'utf8') };
  return cache.text;
}

export function roomFor(jid) {
  return 'wa' + crypto.createHash('sha1').update(String(jid)).digest('hex').slice(0, 10);
}

export function buildDesaHtml(room) {
  return loadTemplate()
    .replace(/\/\*@ROOM\*\/[\s\S]*?\/\*@END\*\//, () => '/*@ROOM*/' + JSON.stringify(room) + '/*@END*/')
    .replace(/\/\*@URL\*\/[\s\S]*?\/\*@END\*\//, () => '/*@URL*/' + JSON.stringify(CFG.url.split('#')[0]) + '/*@END*/');
}

const linkFor = (room) => `${CFG.url.split('#')[0]}#${room}`;

async function kirimLink(hc, from, m, room, prefix, alasan = '') {
  await hc.sendMessage(from, {
    text: `🐴 *DESA PONY*\n${alasan}Buka link ini di browser lalu main bareng. Pemain yang membuka link yang sama masuk ke ruang yang sama.\n\n${linkFor(room)}`,
  }, { quoted: m });
}

export async function desaCommand({ hc, m, from, args = [], prefix = '.', reply, isCreator = false }) {
  try {
    const a = args.map((x) => String(x).toLowerCase());
    if (['help', 'bantuan', '?'].includes(a[0])) {
      return await reply(`*DESA PONY*\n\n${prefix}desa  → main langsung di chat\n${prefix}desa link  → kirim link website\n\nKontrol: geser jari di layar (joystick muncul di mana saja) atau ketuk peta agar poni berjalan ke sana. Tombol 💬 untuk pesan cepat tanpa keyboard. Pemain satu chat masuk ruang yang sama. Kalau tampil "versi WhatsApp tidak mendukung", pakai ${prefix}desa link.`);
    }
    
    const sisa = (lastUse.get(from) || 0) + CFG.jedaMs - Date.now();
    if (!isCreator && sisa > 0) return await reply(`Tunggu ${Math.ceil(sisa / 1000)} detik lagi ya Sayang ⏳`);
    lastUse.set(from, Date.now());
    
    const room = roomFor(from);
    if (a.includes('link')) return await kirimLink(hc, from, m, room, prefix);
    
    const html = buildDesaHtml(room);
    if (Buffer.byteLength(html, 'utf8') > CFG.maksBytes) return await reply('Ukuran game terlalu besar untuk dikirim.');
    
    try {
      await CFG.sender(hc, from, html, { title: '🐴 Desa Pony' });
    } catch (e) {
      console.error('[desa] gagal kirim pesan HTML:', e?.message || e);
      await kirimLink(hc, from, m, room, prefix, 'Game belum bisa tampil di chat, jadi dikirim sebagai link. ');
      if (isCreator && !hintShown) {
        hintShown = true;
        await reply('Info owner: pengiriman pesan HTML gagal, cek log bot. Versi Baileys harus mendukung richResponseMessage.');
      }
    }
  } catch (e) {
    console.error('[desa] error:', e);
    try { await reply('Yah Gagal ☹️'); } catch {}
  }
}
