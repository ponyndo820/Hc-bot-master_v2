/*
   * premium.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
import { senderIdentities, userPart } from './security.js'

const DAY = 86400000;
const aktif = (e, now) => !e.until || e.until > now;
const digits = (v) => String(v || '').replace(/[^0-9]/g, '');
const uniq = (arr) => [...new Set(arr.map(digits).filter(Boolean))];
const list = (db) => (db.premiumUsers = Array.isArray(db.premiumUsers) ? db.premiumUsers : []);

export function normalizeNumber(input) {
  let n = digits(input);
  if (n.startsWith('0')) n = '62' + n.slice(1);
  else if (n.startsWith('8') && n.length >= 9 && n.length <= 12) n = '62' + n;
  return n;
}

export function findPremium(db, m, now = Date.now()) {
  if (!db || !m?.key || m.key.fromMe) return null;
  const ids = uniq(senderIdentities(m));
  if (!ids.length) return null;
  const e = list(db).find((x) => aktif(x,now) && x.ids.some((i) => ids.includes(i)));
  if (!e) return null;
  const merged = uniq([...e.ids, ...ids]);
  if (merged.length !== e.ids.length) e.ids = merged;
  return e;
}

export function addPremium(db, rawIds, days = 0, now = Date.now()) {
  const ids = uniq(rawIds);
  const l = list(db);
  let e = l.find((x) => x.ids.some((i) => ids.includes(i)));
  const baru = !e;
  if (!e) {e = { ids: [], until: 0, addedAt: now }; l.push(e); }
  e.ids = uniq([...e.ids, ...ids]);
  if (!baru && !e.until && days > 0) return e;
  if (days > 0) e.until = (e.until > now ? e.until : now) + days * DAY;
  else e.until = 0;
  return e;
}

export function delPremium(db, rawIds) {
  const ids = uniq(rawIds);
  const l = list(db);
  const hapus= l.filter((x) => x.ids.some((i) => ids.includes(i)));
  db.premiumUsers = l.filter((x) => !hapus.includes(x));
  return hapus;
}

export function listPremium(db, now = Date.now()) {
  db.premiumUsers = list(db).filter((e) => aktif(e,now));
  return db.premiumUsers;
}

const forEachUser = (db, ids, fn) => {
  const set = new Set(ids);
  for (const [key, u] of Object.entries(db.users || {})) {
    if (u && typeof u === 'object' && set.has(digits(userPart(key)))) fn(u);
  }
};

export function applyToUsers(db, e, settings) {
  forEachUser(db, e.ids, (u) => {
    u.premium = true; 
    if (e.until) u.premiumUntil = e.until; else delete u.premiumUntil;
    if (!u.vip) u.limit = Math.max(Number.isFinite(u.limit) ? u.limit : 0, settings.limit?.premium || 0);
  });
}

export function revokeFromUsers(db, ids, settings) {
  const free = settings.limit?.free || 15;
  forEachUser(db, uniq(ids), (u) => {
    u.premium = false;
    delete u.premiumUntil;
    if (!u.vip) u.limit = Math.min(Number.isFinite(u.limit) ? u.limit : free, free);
  });
}

export function userIsPremium(u, now = Date.now()) {
  return !!u && u.premium === true && (!u.premiumUntil || u.premiumUntil > now);
}

export function fmtUntil(until, tz = 'Asia/Jakarta') {
  if (!until) return 'permanen';
  return new Date(until).toLocaleString('id-ID', {timeZone: tz, dateStyle: 'long', timeStyle: 'short' });
}

export function premiumInfoText(settings) {
  const p = settings.premium || {};
  const owner= digits(settings.ownerNumber?.[0]);
  const L = ['👑 *AKSES PREMIUM*','','Silahkan beli akses premium Ya Sayang.'];
  if (p.benefit?.length) L.push('', '*Keuntungan:*', ...p.benefit.map((b) => `•${b}`));
  if (p.harga?.length) L.push('', '*Harga:*', ...p.harga.map((h) => `•${h.label} —— ${h.harga}`));
  L.push('', '*Cara bayar:*');
  if (p.dana?.nomor) L.push(`• DANA: ${p.dana.nomor}${p.dana.atasNama ? ' a.n ' + p.dana.atasNama : ''}`);
  if (p.saweria) L.push(`• Saweria: ${p.saweria}`);
  L.push('', `Setelah bayar, kirim bukti pembayaran dan nomor kamu ke owner: wa.me/${owner}`, 'Premium diaktifkan setelah pembayaran dicek.');
  return L.join('\n');
}