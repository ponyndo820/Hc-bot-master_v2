/*
   * viewonce.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
import fs from 'fs';
import path from 'path';

export const VO_DIR = path.join(process.cwd(), 'database', 'viewonce');

const KINDS = ['imageMessage', 'videoMessage', 'audioMessage'];
const stubs = new Map();
const pending = new Map();
const cfg = {
  ttlMs: 6 * 60 * 60 * 1000,
  maxBytes: 64 * 1024 * 1024,
  maxItems: 50,
};

const safeId = (id) => String(id || '').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80);
const pathsOf = (id) => ({
  bin: path.join(VO_DIR, `${safeId(id)}.bin`),
  meta: path.join(VO_DIR, `${safeId(id)}.json`),
});

export function extractViewOnce(message) {
  let msg = message;
  let wrapped = false;
  for (let i = 0; i < 6 && msg; i++) {
    const vo = msg.viewOnceMessageV2Extension?.message
      || msg.viewOnceMessageV2?.message
      || msg.viewOnceMessage?.message;
    if (vo) { msg = vo; wrapped = true; continue; }
    const inner = msg.ephemeralMessage?.message;
    if (inner) { msg = inner; continue; }
    break;
  }
  if (!msg) return null;
  const type = KINDS.find((k) => msg[k]);
  if (!type) return null;
  const node = msg[type];
  if (!wrapped && node.viewOnce !== true) return null;
  return { type, node, message: msg };
}

export function hasMediaKey(node) {
  return !!(node?.mediaKey && node.mediaKey.length > 0 && (node.url || node.directPath));
}

export const isViewOnceStub = (id) => stubs.has(id);

async function save(m, found, download, log) {
  const { type, node, message } = found;
  const id = m.key.id;
  const size = Number(node.fileLength) || 0;
  if (size > cfg.maxBytes) {
    log(`[VO] dilewati: ukuran ${(size / 1048576).toFixed(0)} MB melebihi batas`);
    return;
  }
  const buffer = await download({ key: m.key, message }, 'buffer', {});
  if (!buffer || !buffer.length) return;
  const { bin, meta } = pathsOf(id);
  fs.mkdirSync(VO_DIR, { recursive: true });
  fs.writeFileSync(bin, buffer);
  fs.writeFileSync(meta, JSON.stringify({
    id,
    type,
    mimetype: node.mimetype || '',
    caption: node.caption || '',
    ptt: !!node.ptt,
    gifPlayback: !!node.gifPlayback,
    chat: m.key.remoteJid,
    sender: m.key.participant || m.key.remoteJid,
    ts: Date.now(),
  }));
  log(`[VO] tersimpan: ${type.replace('Message', '')} ${(buffer.length / 1024).toFixed(0)} KB (id ${String(id).slice(0, 8)}...)`);
}

function handle(m, download, log) {
  const id = m?.key?.id;
  if (!id || m.key.fromMe) return;

  if (!m.message) {
    stubs.set(id, Date.now());
    log(`[VO] pesan diterima TANPA isi (id ${String(id).slice(0, 8)}...). Kalau ini view-once, WhatsApp tidak mengirim isinya ke perangkat tipe web; coba settings.browserMode = 'android' lalu pairing ulang.`);
    return;
  }

  const found = extractViewOnce(m.message);
  if (!found) return;
  if (!hasMediaKey(found.node)) {
    stubs.set(id, Date.now());
    log(`[VO] view-once diterima tanpa kunci media (id ${String(id).slice(0, 8)}...), tidak bisa diunduh.`);
    return;
  }
  if (pending.has(id) || fs.existsSync(pathsOf(id).meta)) return;
  const task = save(m, found, download, log)
    .catch((e) => log(`[VO] gagal menyimpan: ${e.message}`))
    .finally(() => pending.delete(id));
  pending.set(id, task);
}

function cleanup() {
  try {
    if (!fs.existsSync(VO_DIR)) return;
    const now = Date.now();
    const items = [];
    for (const f of fs.readdirSync(VO_DIR)) {
      if (!f.endsWith('.json')) continue;
      try { items.push({ base: f.slice(0, -5), t: fs.statSync(path.join(VO_DIR, f)).mtimeMs }); } catch {}
    }
    items.sort((a, b) => b.t - a.t);
    items.forEach((it, i) => {
      if (now - it.t > cfg.ttlMs || i >= cfg.maxItems) {
        fs.rmSync(path.join(VO_DIR, `${it.base}.json`), { force: true });
        fs.rmSync(path.join(VO_DIR, `${it.base}.bin`), { force: true });
      }
    });
    for (const f of fs.readdirSync(VO_DIR)) {
      if (!f.endsWith('.bin')) continue;
      if (fs.existsSync(path.join(VO_DIR, `${f.slice(0, -4)}.json`))) continue;
      const p = path.join(VO_DIR, f);
      try { if (now - fs.statSync(p).mtimeMs > 10 * 60 * 1000) fs.rmSync(p, { force: true }); } catch {}
    }
    for (const [id, t] of stubs) if (now - t > cfg.ttlMs) stubs.delete(id);
  } catch {}
}

export function bindViewOnce(hc, { download, enabled = true, ttlHours = 6, log = console.log } = {}) {
  if (!enabled || typeof download !== 'function') return;
  if (Number(ttlHours) > 0) cfg.ttlMs = Number(ttlHours) * 60 * 60 * 1000;
  fs.mkdirSync(VO_DIR, { recursive: true });
  cleanup();
  if (!global._voCleanup) {
    global._voCleanup = setInterval(cleanup, 30 * 60 * 1000);
    global._voCleanup.unref?.();
  }
  hc.ev.on('messages.upsert', ({ messages }) => {
    for (const m of messages || []) {
      try { handle(m, download, log); } catch (e) { log(`[VO] error: ${e.message}`); }
    }
  });
}

export async function getViewOnce(id) {
  if (!id) return null;
  const p = pending.get(id);
  if (p) await Promise.race([p, new Promise((r) => setTimeout(r, 15000))]);
  const { bin, meta } = pathsOf(id);
  try {
    if (!fs.existsSync(meta) || !fs.existsSync(bin)) return null;
    return { buffer: fs.readFileSync(bin), meta: JSON.parse(fs.readFileSync(meta, 'utf8')) };
  } catch {
    return null;
  }
}

export function toSendContent({ buffer, meta }) {
  if (meta.type === 'imageMessage') return { image: buffer, caption: meta.caption || '' };
  if (meta.type === 'videoMessage') {
    return { video: buffer, caption: meta.caption || '', ...(meta.gifPlayback ? { gifPlayback: true } : {}) };
  }
  return { audio: buffer, mimetype: 'audio/mp4', ptt: true };
}
