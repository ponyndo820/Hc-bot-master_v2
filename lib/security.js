/*
   * security.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
import net from 'net';
const URL_RE = /https?:\/\/[^\s]+/gi;

export function hostMatches(hostname, domains) {
  const h = String(hostname || '').toLowerCase().replace(/\.$/, '');
  if (!h || net.isIP(h) || h.includes(':')) return false;
  return domains.some((d) => h === d || h.endsWith('.' + d));
}

export function parseAllowedUrl(raw, domains) {
  try {
    const u = new URL(String(raw).replace(/[)\].,!?]+$/, ''));
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    if (u.username || u.password) return null;
    if (u.port && u.port !== '80' && u.port !== '443') return null;
    if (!hostMatches(u.hostname, domains)) return null;
    return u.href;
  } catch {
    return null;
  }
}

export function pickAllowedUrl(text, domains) {
  if (!text || typeof text !== 'string') return '';
  for (const cand of text.match(URL_RE) || []) {
    const ok = parseAllowedUrl(cand, domains);
    if (ok) return ok;
  }
  return '';
}

export const DOMAINS = {
  youtube: ['youtube.com', 'youtu.be', 'youtube-nocookie.com'],
  tiktok: ['tiktok.com'],
  instagram: ['instagram.com'],
};

export const userPart = (jid) => String(jid || '').split('@')[0].split(':')[0];

const digits = (v) => String(v || '').replace(/[^0-9]/g, '');

export function senderIdentities(m, extra = []) {
  const k = m?.key || {};
  const isGroup = String(k.remoteJid || '').endsWith('@g.us');
  const list = isGroup
    ? [k.participant, k.participantAlt]
    : [k.remoteJid, k.remoteJidAlt, k.participant, k.participantAlt];
  return [...list, ...extra].filter(Boolean).map(userPart);
}

export function isOwnerMsg(m, settings, extra = []) {
  const owners = new Set(
    [...(settings.ownerNumber || []), ...(settings.ownerLid || [])].map(digits).filter(Boolean)
  );
  if (!owners.size) return false;
  return senderIdentities(m, extra).some((id) => owners.has(digits(id)));
}
