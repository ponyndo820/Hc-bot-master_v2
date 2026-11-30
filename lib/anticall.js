/*
   * anticall.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
import settings from '../settings.js';

export function registerAnticall(sock, getDb = () => global.db) {
  sock.ev.on('call', async (calls) => {
    const botNumber = (sock.user?.id || '').split(':')[0].replace(/[^0-9]/g, '');
    console.log('[CALL]', botNumber, JSON.stringify(calls));
    if (!getDb()?.anticall?.[botNumber]) return;
    for (const call of calls) {
      if (call.status !== 'offer') continue;
      const caller = call.from;
      const ownerNumber = settings.ownerNumber[0];
      const ownerJid = ownerNumber + '@s.whatsapp.net';
      await sock.rejectCall(call.id, call.from).catch((e) => console.log('[ANTICALL] reject gagal:', e.message));
      const teksPesan = `Saat ini tidak dapat menerima panggilan. Jika @${caller.split('@')[0]} membutuhkan bantuan, segera hubungi owner @${ownerNumber}`;
      await sock.sendMessage(caller, { text: teksPesan, mentions: [caller, ownerJid] }).catch(() => {});
    }
  });
}