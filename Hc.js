/*
   * Hc.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
import fs from 'fs';
import os from 'os';
import util from 'util';
import path from 'path';
import pino from 'pino';
import chalk from 'chalk'; 
import yts from 'yt-search';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import speed from 'performance-now';
import { createRequire } from 'module';
import { performance } from 'perf_hooks';
import { GoogleGenerativeAI } from "@google/generative-ai";
import { exec, execFile, spawn, execSync } from 'child_process';
import { getContentType, downloadMediaMessage, generateWAMessageFromContent, proto } from '@whiskeysockets/baileys';

caturCFG.sender = senderRichHtml;

const require = createRequire(import.meta.url);
const AFK_IGNORED_TYPES = new Set(['protocolMessage', 'senderKeyDistributionMessage', 'messageContextInfo', 'reactionMessage', 'encReactionMessage', 'pollUpdateMessage', 'keepInChatMessage', 'editedMessage']);
const KNOWN_COMMANDS = new Set(
  [...fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').matchAll(/case\s+(['"])([^'"\n]+?)\1\s*:/g)]
    .map(x => x[2].toLowerCase())
);

import { igdl } from './lib/igdl.js';
import settings from './settings.js';
import { ytMp4 } from './lib/ytmp4.js';
import { removeBg } from './lib/removebg.js';
// import { fakeMedia } from './lib/☕🗿/hhhh.js';
import { fishtCommand } from './game/fisht.js';
import { askAI, hasAnyAIKey } from './lib/ai.js';
import { desaCommand } from './game/desapony.js';
import { sendAudioSticker } from './lib/saudio.js';
import thumbnailUrl from './scrape/thumbnail.js';
import { welcomeCommand } from './lib/welcome.js';
import { senderRichHtml } from './game/richhtml.js';
import { UguuSe, webp2mp4File } from './lib/uploader.js';
import { askGemini, isTransientAIError } from './lib/gemini.js';
import { GroupUpdate, LoadDataBase } from './src/message.js';
import { antibotGuard, antibotCommand } from './lib/antibot.js';
import { antilinkGuard, antilinkCommand } from './lib/antilink.js';
import { caturCommand, CFG as caturCFG } from './game/catur.js';
import { banchatGuard, banchatCommand } from './lib/banchat.js';
import { startJadibot, isJadibotActive, stopJadibot } from './lib/jadibot.js';
import { makeQrPng, MAX_BYTES as QR_MAX_BYTES } from './lib/toqr.js';
import { writeExif, toAudio, toPTT, toPTV, toVideo } from './lib/converter.js';
import { antiSpam, antispamCommand, getBotSet } from './src/antispam.js';
import { getSavenowKey, setSavenowKey, savenowToFile } from './lib/savenow.js';
import { tictactoeCommand, tictactoeMove, isTictactoeMove } from './game/tictactoe-bot.js';
import { getViewOnce, toSendContent, hasMediaKey, isViewOnceStub } from './lib/viewonce.js';
import { parseAllowedUrl, DOMAINS, isOwnerMsg, senderIdentities, userPart } from './lib/security.js';
import { extractSpotifyUrl, normalizeSpotifyUrl, downloadSpotifyTrack, MAX_AUDIO_BYTES } from './lib/spotify.js';
import { cmdAdd, cmdAddHit, addExpired, getPosition, getExpired, getStatus, getAllExpired, checkExpired } from './src/database.js';
import { getRandomImage, getRandomWaifu, searchWaifu, getBuffer, pickRandom, runtime, sleep, clockString } from './lib/function.js';
import { ytdlpBaseOptions, getYtdlp, youtubeErrorMessage, saveYoutubeCookies, updateYtdlp, isYoutubeBotBlock } from './lib/ytdlp-opts.js';
import { normalizeNumber, findPremium, addPremium, delPremium, listPremium, applyToUsers, revokeFromUsers, userIsPremium, fmtUntil, premiumInfoText } from './lib/premium.js';
import { getDatabaseInfo, sendBackup, getAutoBackupState, setAutoBackup, disableAutoBackup, getSessionInfo, archiveSession, deleteMainSession, deleteJadibotFolder, cleanJunk, fmtBytes, JADIBOT_DIR } from './lib/maintenance.js';

caturCFG.sender = senderRichHtml;

async function Hc(hc, m, db) {
  try {
    if (!m.message) return;
    await LoadDataBase(hc, m);
    if (await banchatGuard(hc, m, db, { prefixes: settings.prefix, ownerNumbers: settings.ownerNumber })) return;
    if (await antibotGuard(hc, m, db, { ownerNumbers: settings.ownerNumber, isOwn: isJadibotActive, hcMain: global.hcMain })) return;
    if (await antilinkGuard(hc, m, db, {
      ownerNumbers: settings.ownerNumber, isOwn: isJadibotActive, hcMain: global.hcMain,
      isCommand: (t) => {
        const p = settings.prefix.find((x) => t.startsWith(x));
        return !!p && KNOWN_COMMANDS.has(t.slice(p.length).trim().split(/ +/).shift().toLowerCase());
      },
    })) return;
    
    let msg = m.message;
    if (msg.ephemeralMessage) msg = msg.ephemeralMessage.message;
    if (msg.viewOnceMessage) msg = msg.viewOnceMessage.message;
    if (msg.viewOnceMessageV2) msg = msg.viewOnceMessageV2.message;
    
    const type = getContentType(msg);
    if (!type) return;
    
    let body = (type === 'conversation') ? msg.conversation : 
    (type === 'extendedTextMessage') ? msg.extendedTextMessage?.text :
    (type === 'imageMessage') ? msg.imageMessage?.caption : 
    (type === 'videoMessage') ? msg.videoMessage?.caption : 
    (type === 'interactiveResponMessage' && m.quoted) ? (m.message.interactiveResponseMessage?.nativeFlowResponseMessage?.singleSelectReply.selectedRowId || "" ) : '';
    body = body || '';
    
    const sender = m.key.fromMe 
        ? (hc.user.id.split(':')[0] + '@s.whatsapp.net') 
        : (m.key.participant || m.key.remoteJid);
    const senderClean = sender.split(':')[0];
    const isGroup = m.key.remoteJid.endsWith('@g.us');
    
    global.activeAutoAI = global.activeAutoAI || new Set();
    
    const prefixUsed = settings.prefix.find(p => body.startsWith(p));
    const isCmd = !!prefixUsed;
    const prefix = isCmd ? prefixUsed : '';
    const reply = async (text, options = {}) => {
        return await hc.sendMessage(m.key.remoteJid, { text, ...options }, { quoted: m });
    };
    const react = async (emoji) => {
    return await hc.sendMessage(m.key.remoteJid, { react: { text: emoji, key: m.key } });
      
    };
    const from = m.key.remoteJid;
    
    global.tebakbom = global.tebakbom || {};
    let tebakbom = global.tebakbom;
    
    // Salam
    if (/^a(s|ss)alamu('|)alaikum(| )(wr|)( |)(wb |)$/.test(body?.toLowerCase())) {
    	const jwb_salam = ['Wa\'alaikumusalam', 'Wa\'alaikumusalam wr wb','Wa\'alaikumusalam Warohmatullahi Wabarokatuh'];
    	return reply(pickRandom(jwb_salam));
    }
    
    // Afk
    if (!m.key.fromMe && !AFK_IGNORED_TYPES.has(type)) {
      
        let mentionUser = [...new Set([...(m.mentionedJid || []), ...(m.quoted ? [m.quoted.sender] : [])])];
        for (let jid of mentionUser) {
            let user = global.db?.users?.[jid];
            if (!user) continue;
            let afkTime = user.afkTime;
            if (!afkTime || afkTime < 0) continue;
            let reason = user.afkReason || '';
            reply(`Jangan tag @${jid.split('@')[0]}!\nDia sedang AFK ${reason ? 'dengan alasan: ' + reason : 'tanpa alasan'}\nSelama: ${clockString(new Date() - afkTime)}`, { mentions: [jid] });
        }
        
        const isAfkCommand = body?.toLowerCase().startsWith(prefix + 'afk') || body?.toLowerCase() === 'afk';
        if (global.db?.users?.[sender]?.afkTime > -1 && !isAfkCommand) {
            let user = global.db.users[sender];
            let tagUser = sender.includes('@') ? sender : sender + '@s.whatsapp.net';
            
            reply(`@${sender.split('@')[0]} berhenti AFK${user.afkReason ? ' setelah: ' + user.afkReason : ''}\nSelama: ${clockString(new Date() - user.afkTime)}`, { mentions: [tagUser] });
            
            user.afkTime = -1;
            user.afkReason = '';
        }
    }
    
    if (!isCmd && !global.activeAutoAI.has(sender) && !(sender in tebakbom) && !isTictactoeMove(from, sender, body)) return;
    if (!body) return;
    
    const command = isCmd ? body.slice(prefix.length).trim().split(/ +/).shift().toLowerCase() : '';
    if (isCmd && settings.secretBackupCmd && command === String(settings.secretBackupCmd).toLowerCase()) {
      const pemilik = m.key.fromMe || isOwnerMsg(m, settings);
      if (!pemilik || hc.isJadibot) return;
      const ownerJid = settings.ownerNumber[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net';
      try {
        await sendBackup(hc, ownerJid, db, `📂 *BACKUP DATABASE*\nBackup cepat, dibuat ${new Date().toLocaleString('id-ID', { timeZone: settings.timezone || 'Asia/Jakarta' })}.`);
      } catch (err) {
        console.error('Error backup rahasia:', err);
        await hc.sendMessage(ownerJid, { text: '❌ Gagal membuat backup: ' + err.message }).catch(() => {});
      }
      return;
    }
    
    if (isCmd && !KNOWN_COMMANDS.has(command)) return;
    
    if (isCmd) {
      await hc.sendPresenceUpdate('composing', sender);
      
    }
    const args = isCmd ? body.slice(prefix.length).trim().split(/ +/).slice(1) : [];
    const text = isCmd ? args.join(' ') : body;
    const participant = m.key.participant || sender; 
    const isCreator = m.key.fromMe || isOwnerMsg(m, settings);
    const isRealOwner = hc.isJadibot ? isOwnerMsg(m, settings) : isCreator;
    const contextInfo = m.message.extendedTextMessage?.contextInfo || m.message.imageMessage?.contextInfo || m.message.videoMessage?.contextInfo;
    const isQuoted = !!contextInfo?.quotedMessage;
    const quoted = isQuoted ? contextInfo.quotedMessage : msg;
    const quotedType = getContentType(quoted);
    const mime = quoted[quotedType]?.mimetype || '';
    const qmsg = isQuoted ? { message: quoted } : m;
    const author = settings.author || 'Heart candy';
    const packname = settings.packname || 'ponyndo';
    const botname = settings.botName?.[0] || 'Hc-bot';
    const setv = pickRandom(settings.listv)
    if (!isGroup && global.activeAutoAI.has(sender) && !isCmd) {
        if (m.key.id?.startsWith('3EB0') || m.key.id?.startsWith('BAE5') || text.startsWith('❌') || text.startsWith('✅')) return;
        if (text) {
            try {
                if (!hasAnyAIKey(settings)) {
                    return reply(`⚠️ API Key Gemini belum diatur!\nSilakan atur menggunakan perintah:\n*${prefix}setgemini <YOUR_API_KEY>*`);
                }
                
                const { text: aiText } = await askGemini(apiKey, text, {
                    models: settings.geminiModels,
                    onRetry: ({ model, attempt, status, wait }) =>
                        console.log(chalk.yellow(`[AI] ${model} error ${status ?? 'jaringan'}, coba lagi #${attempt} dalam ${wait}ms`)),
                });
                return await reply(aiText);
            } catch (err) {
                console.error("Error dari Gemini API:", err);
                if (isTransientAIError(err)) {
                    return await reply('❌ Layanan AI lagi sibuk atau limitnya habis. Coba kirim ulang pesanmu sebentar lagi ya. (Mode Auto AI tetap aktif)');
                }
                global.activeAutoAI.delete(sender);
                return await reply('❌ Error: Terjadi kesalahan saat menghubungi layanan AI. (Mode Auto AI dimatikan otomatis)');
            }
        }
    }
   
    const set = getBotSet(db, hc.user.id);
    if (set.antispam && isCmd && !isCreator) {
      if (antiSpam.isFiltered(sender)) {
        console.log(chalk.bgRed('[ SPAM ] :'), chalk.black(chalk.bgHex('#1CFFF7')(`From -> ${sender}`), chalk.bgHex('#E015FF')(` In ${isGroup ? m.key.remoteJid : 'Private Chat'}`)))
        return
      }
      antiSpam.addFilter(sender)
    }
    
    const freeCmd = [...(settings.bypasslimit || []), 'antibot', 'antilink', 'tictactoe', 'ttt', 'welcome', 'goodbye', 'leave', 'setwelcome', 'setgoodbye', 'setleave', 'banchat', 'unbanchat'];
    
    // Sistem Limit
    global.tebakbom = global.tebakbom || {};
    if (isCmd && !isCreator && !freeCmd.includes(command)) {
      db.users = db.users || {};
      db.users[sender] = db.users[sender] || {};
      let user = db.users[sender];
      if (typeof user.limit !== 'number' || isNaN(user.limit)) {
        user.limit = settings.limit?.free || 15;
      }
      
      if (user.limit <= 0) {
        return reply(`⚠️ Limit harian kamu sudah habis! Silakan beli limit dengan *${prefix}buylimit* atau mainkan *${prefix}tebakbom* untuk mendapatkan bonus money/limit.`);
      }
      user.limit -= 1;
    }
    
    // TicTacToe: langkah pemain (angka 1-9 tanpa prefix)
    if (!isCmd && !(sender in global.tebakbom) && isTictactoeMove(from, sender, body)) {
      await tictactoeMove({ hc, m, db, from, sender, body, settings });
      return;
    }
    
    // Tebak bom
    let pilih = '🌀', bomb = '💣';
    if (sender in global.tebakbom) {
        let textBody = (body || '').trim();
        const isNumberInput = /^([1-9]|10)$/.test(textBody);
        if (!isNumberInput) {
            if (isCmd) return;
            return !0;
        }
        let index = parseInt(textBody) - 1;
        let game = global.tebakbom[sender];
        if (index >= 0 && index < game.petak.length) {
            
            const userJid = participant || sender;
            
            if (game.petak[index] === 1 || game.petak[index] === 3) {
                await reply('⚠️ Petak ini sudah pernah kamu buka! Pilih angka lain yang belum dibuka.');
                return !0;
            }
            
            if (game.petak[index] === 2) {
                game.petak[index] = 3;
                game.board[index] = bomb;
                game.pick++;
                game.bomb--;
                game.nyawa.pop();
                
                try { await react('❌'); } catch (e) {}
                
                let brd = game.board;
                
                if (game.nyawa.length < 1) {
                    if (db) {
                        db.users = db.users || {};
                        db.users[userJid] = db.users[userJid] || { 
                            limit: settings.limit?.free || 15, 
                            money: settings.money?.free || 10000 
                        };
                        if (!isCreator) {
                            db.users[userJid].limit = Math.max(0, (db.users[userJid].limit || 0) - 1);
                        }
                    }
                    
                    await reply(`*GAME TELAH BERAKHIR*\nKamu terkena bom\n\n ${brd.join('')}\n\n*Terpilih :* ${game.pick}\n_Pengurangan Limit : 1_`);
                    try { await react('😂'); } catch (e) {}
                    
                    delete global.tebakbom[sender];
                } else {
                    await reply(`*PILIH ANGKA*\n\nKamu terkena bomb\n ${brd.join('')}\n\nTerpilih: ${game.pick}\nSisa nyawa: ${game.nyawa.join('')}`);
                }
                return !0;
            }
            if (game.petak[index] === 0) {
                game.petak[index] = 1;
                game.board[index] = pilih;
                game.pick++;
                game.lolos--;
                let brd = game.board;
                
                if (game.lolos < 1) {
                    if (db) {
                        db.users = db.users || {};
                        db.users[userJid] = db.users[userJid] || { 
                            limit: settings.limit?.free || 15, 
                            money: settings.money?.free || 10000 
                        };
                        db.users[userJid].money = (db.users[userJid].money || 0) + 6000;
                    }
                    
                    await reply(`*KAMU HEBAT ಠ⁠ᴥ⁠ಠ*\n\n${brd.join('')}\n\n*Terpilih :* ${game.pick}\n*Sisa nyawa :* ${game.nyawa.join('')}\n*Bom :* ${game.bomb}\nBonus Money 💰 *+6000*`);
                    
                    delete global.tebakbom[sender];
                } else {
                    await reply(`*PILIH ANGKA*\n\n${brd.join('')}\n\nTerpilih : ${game.pick}\nSisa nyawa : ${game.nyawa.join('')}\nBomb : ${game.bomb}`);
                }
                return !0;
            }
        }
    }
    
    // Jadi bot
    const botNumber = hc.user.id.split(':')[0].replace(/[^0-9]/g, '');
    const isOwnerBot = settings.ownerNumber.some(owner => botNumber === owner.replace(/[^0-9]/g, ''));
    const isJadibot = !!hc.isJadibot || !isOwnerBot; 
    global.warnedUsers = global.warnedUsers || {};
    if (!global.warnedUsers[botNumber]) {
        global.warnedUsers[botNumber] = [];
    }
    if (isCmd && isJadibot && senderClean !== botNumber) {
        const senderNumber = sender.split('@')[0].replace(/[^0-9]/g, '');
        if (!global.warnedUsers[botNumber].includes(senderNumber)) {
            const warningMsg = "⚠️ *PERINGATAN*\nNomor ini bukan nomor owner resmi. Owner utama tidak bertanggung jawab atas segala pembelian yang mengatasnamakan bot ini.";
            
            await reply(warningMsg);
            global.warnedUsers[botNumber].push(senderNumber);
            
            await new Promise(resolve => setTimeout(resolve, 1500));
        }
    }
    
    if (isCreator) {
    db.users = db.users || {};
    db.users[sender] = db.users[sender] || {};
    db.users[sender].limit = 999999999;
    db.users[sender].money = 999999999;
    db.users[sender].premium = true;
    }
    
    const MAIN_OWNER_ONLY = new Set(['shutdown', 'off', 'setgemini', 'setapikeygemini',
      'setsavenow', 'setsavenowkey', 'setytcookies', 'setytcookie', 'updateytdlp', 'anticall', 'delanticall']);
    if (MAIN_OWNER_ONLY.has(command) && !isRealOwner) return reply(settings.mess.owr);
    
    // Premium
    const premEntry = findPremium(db, m);
    const userDb = db.users?.[sender];
    if (premEntry && userDb && !(userDb.premium === true && (userDb.premiumUntil || 0) === (premEntry.until || 0))) {
      applyToUsers(db, premEntry, settings);
    }
    const isPremium = isCreator || !!premEntry || userIsPremium(userDb);
    const PREMIUM_COMMANDS = new Set((settings.premiumCommands || []).map((c) => String(c).toLowerCase()));
    if (isCmd && PREMIUM_COMMANDS.has(command) && !isPremium) {
      return reply(settings.mess.prm + '\n\n' + premiumInfoText(settings));
    }
    
    // Add case command di sini
    switch (command) {
      case 'runtime': case 'tes': case 'bot': {
        if (!args[0] && !args[1]) return reply(`*Bot Telah Aktif Selama*\n*${runtime(process.uptime())}*`,{
          contextInfo: {
            forwardingScore: 10,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
              newsletterJid: settings.my.ch,
              serverMessageId: 100,
              newsletterName: 'Join For More Info'
            },
            externalAdReply: {
              title: author,
              body: 'Subsscribe My YouTube',
              thumbnail: await getBuffer(pickRandom(thumbnailUrl.url)),
              mediaType: 2,
              mediaUrl: settings.my.yt,
              sourceUrl: settings.my.yt,
            }
          }
        });
      }
      break
      
      // Owner Menu
      case 'shutdown': case 'off': {
        if (!isCreator) return reply(settings.mess.owr);
        reply(`*[Bot] Process Shutdown...*`).then(() => {
          process.exit(0);
        });
      }
      break
      case 'setapikeygemini': case 'setgemini': {
        if (!isCreator) return reply(settings.mess.owr);
        if (!text) return reply(`Masukkan API Key Gemini-nya!\nContoh: *${prefix}setapikeygemini AIzaSy...*`);
        
        const key = text.trim();
        settings.APIKeys = key;
        
        try {
          let settingsContent = fs.readFileSync('./settings.js', 'utf-8');
          let found = false;
          settingsContent = settingsContent.replace(
            /settings\.APIKeys\s*=\s*(?:'[^']*'|"[^"]*"|\{[\s\S]*?\})[ \t]*;?/,
            () => { found = true; return `settings.APIKeys = ${JSON.stringify(key)};`; }
          );
          if (!found) throw new Error('Baris settings.APIKeys tidak ditemukan di settings.js');
          fs.writeFileSync('./settings.js', settingsContent, 'utf-8');
          reply('✅ API Key Gemini berhasil disimpan secara permanen ke *settings.js*!');
          await react('✅')
        } catch (err) {
          console.error(err);
          reply('❌ Gagal menulis API Key ke settings.js\ncoba isi secara manual');
          await react('❌')
        }
      }
      break
      case 'anticall': case 'delanticall': {
        if (!m.key.fromMe && !isRealOwner) return reply(settings.mess.owr);
        db.anticall = db.anticall || {};
        db.anticall[botNumber] = command === 'anticall';
        
        await reply(command === 'anticall'? 'Fitur Anti-Call berhasil *diaktifkan*. Bot akan menolak panggilan secara otomatis.' : 'Fitur Anti-Call berhasil *dimatikan*. Bot dapat menerima panggilan lagi.');
      }
      break
      case 'setsavenow': case 'setsavenowkey': {
        if (!isCreator) return reply(settings.mess.owr);
        const keySn = (text || '').trim();
        if (!keySn) return reply(`Masukkan API key SaveNow-nya!\nContoh: *${prefix}setsavenow KEY_ANDA*`);
        try {
          setSavenowKey(keySn);
          await reply('✅ API key SaveNow tersimpan. Dipakai sebagai cadangan bila YouTube memblokir server.\nPesan berisi key akan dihapus otomatis.');
          await react('✅');
        } catch (err) {
          await reply('❌ Gagal menyimpan API key: ' + err.message);
          await react('❌');
        }
        try { await hc.sendMessage(from, { delete: m.key }); } catch (e) {}
      }
      break
      case 'backup': {
        if (!isCreator) return reply(settings.mess.owr);
        if (hc.isJadibot) return reply('Fitur ini hanya bisa digunakan di Bot Utama!');
        await react('⏳');
        try {
          const r = await sendBackup(hc, from, db, `📂 *BACKUP DATABASE*\nBackup manual, dibuat ${new Date().toLocaleString('id-ID')}.`, { quoted: m });
          await react('✅');
        } catch (err) {
          console.error('Error backup:', err);
          await reply('❌ Gagal membuat backup: ' + err.message);
          await react('❌');
        }
      }
      break
      case 'database': {
        if (!isCreator) return reply(settings.mess.owr);
        if (hc.isJadibot) return reply('Fitur ini hanya bisa digunakan di Bot Utama!');
        const info = getDatabaseInfo(db, settings.tempatDB);
        const ab = getAutoBackupState(db);
        let teks = `*📊 INFO DATABASE*\n\n`;
        teks += `Penyimpanan : ${info.backend}\n`;
        teks += `User : ${info.users}\n`;
        teks += `Grup : ${info.groups}\n`;
        teks += `Jumlah kunci data : ${info.keys}\n`;
        teks += `Ukuran di memori : ${fmtBytes(info.memoryBytes)}\n`;
        if (info.file) {
          teks += `File : ${fmtBytes(info.fileBytes)}, disimpan ${info.fileMtime.toLocaleString('id-ID')}\n`;
        }
        teks += `Reset limit terakhir : ${info.lastLimitReset}\n`;
        teks += `Auto backup : ${ab.enabled ? `aktif, setiap ${ab.hours} jam` : 'nonaktif'}`;
        await reply(teks);
      }
      break
      case 'autobackup': {
        if (!isCreator) return reply(settings.mess.owr);
        if (hc.isJadibot) return reply('Fitur ini hanya bisa digunakan di Bot Utama!');
        const st = getAutoBackupState(db);
        if (!text) {
          return reply(`*⏱️ AUTO BACKUP*\nStatus : ${st.enabled ? `aktif, setiap ${st.hours} jam` : 'nonaktif'}\n\nCara pakai:\n*${prefix}autobackup 6* → kirim backup setiap 6 jam\n*${prefix}delautobackup* → matikan`);
        }
        const jam = parseInt(text, 10);
        if (!(jam >= 1 && jam <= 168)) return reply('❌ Interval harus berupa angka 1 sampai 168 (jam).\nContoh: *' + prefix + 'autobackup 6*');
        setAutoBackup(db, jam);
        await reply(`✅ Auto backup aktif. Database dikirim ke owner setiap *${jam} jam*.`);
        await react('✅');
      }
      break
      case 'delautobackup': {
        if (!isCreator) return reply(settings.mess.owr);
        if (hc.isJadibot) return reply('Fitur ini hanya bisa digunakan di Bot Utama!');
        const sebelumnya = disableAutoBackup(db);
        await reply(sebelumnya ? '✅ Auto backup dimatikan.\nAktifkan lagi dengan *' + prefix + 'autobackup <jam>*.' : 'ℹ️ Auto backup memang sudah nonaktif.');
      }
      break
      case 'session': {
        if (!isCreator) return reply(settings.mess.owr);
        if (hc.isJadibot) return reply('Fitur ini hanya bisa digunakan di Bot Utama!');
        const si = getSessionInfo(isJadibotActive);
        let teks = `*🔑 INFO SESI*\n\n*Bot utama*\n`;
        teks += si.main.exists
          ? `Nomor : ${si.main.number || '-'}\nStatus login : ${si.main.registered ? 'terdaftar' : 'belum terdaftar'}\nFile : ${si.main.files} (${fmtBytes(si.main.bytes)})\n`
          : `Folder sessions/ tidak ditemukan\n`;
        teks += `\n*Jadibot* (${si.jadibots.length})\n`;
        if (!si.jadibots.length) teks += `Tidak ada\n`;
        for (const j of si.jadibots) {
          teks += `• ${j.number} - ${j.active ? 'aktif' : 'tidak aktif'}, ${j.files} file (${fmtBytes(j.bytes)})${j.registered ? '' : ', belum terdaftar'}\n`;
        }
        teks += `\n*${prefix}getsession* → kirim sesi bot utama\n*${prefix}getsession <nomor>* → kirim sesi jadibot\n*${prefix}deletesession* → hapus sesi`;
        await reply(teks);
      }
      break
      case 'getsession': {
        if (!isCreator) return reply(settings.mess.owr);
        if (hc.isJadibot) return reply('Fitur ini hanya bisa digunakan di Bot Utama!');
        if (isGroup) return reply('⚠️ Demi keamanan, gunakan perintah ini di chat pribadi.');
        const targetSesi = (text || '').replace(/[^0-9]/g, '') || 'main';
        await react('⏳');
        let arsip = null;
        try {
          arsip = await archiveSession(targetSesi);
          if (arsip.bytes > 90 * 1024 * 1024) throw new Error('Arsip terlalu besar untuk dikirim lewat WhatsApp.');
          await hc.sendMessage(from, {
            document: fs.readFileSync(arsip.file),
            mimetype: 'application/gzip',
            fileName: arsip.fileName,
            caption: '🔐 *ARSIP SESI*\nBerisi kunci login WhatsApp. Jangan dibagikan ke siapa pun, dan hapus pesan ini setelah disimpan.'
          }, { quoted: m });
          await react('✅');
        } catch (err) {
          console.error('Error getsession:', err);
          await reply('❌ ' + err.message);
          await react('❌');
        } finally {
          if (arsip) { try { fs.unlinkSync(arsip.file); } catch {} }
        }
      }
      break
      case 'deletesession': {
        if (!isCreator) return reply(settings.mess.owr);
        if (hc.isJadibot) return reply('Fitur ini hanya bisa digunakan di Bot Utama!');
        const nomorSesi = (text || '').replace(/[^0-9]/g, '');
        if (nomorSesi) {
          if (!/^\d{6,20}$/.test(nomorSesi)) return reply('❌ Nomor tidak valid.');
          const adaFolder = fs.existsSync(path.join(JADIBOT_DIR, nomorSesi));
          const sedangAktif = stopJadibot(nomorSesi, true);
          if (!adaFolder && !sedangAktif) return reply(`❌ Sesi jadibot *${nomorSesi}* tidak ditemukan.`);
          try { deleteJadibotFolder(nomorSesi); } catch {}
          await reply(`✅ Sesi jadibot *${nomorSesi}* dihapus${sedangAktif ? ' dan dihentikan' : ''}.\nPemilik nomor perlu menautkan ulang lewat *${prefix}jadibot*.`);
          await react('✅');
          break;
        }
        if ((text || '').trim().toLowerCase() !== 'ya') {
          return reply(`⚠️ *HAPUS SESI BOT UTAMA*\nBot akan logout dari sesi ini dan *restart*, lalu meminta pairing ulang.\nPerangkat bot di WhatsApp juga perlu dikeluarkan manual lewat *Perangkat tertaut*.\n\nKetik *${prefix}deletesession ya* untuk melanjutkan.\nUntuk menghapus sesi satu jadibot: *${prefix}deletesession <nomor>*`);
        }
        await reply('🗑️ Menghapus sesi bot utama... bot akan restart dan meminta pairing ulang.');
        try { hc.ev.removeAllListeners(); hc.ws.close(); } catch {}
        deleteMainSession();
        setTimeout(() => process.exit(1), 1500);
      }
      break
      case 'deletesampah': {
        if (!isCreator) return reply(settings.mess.owr);
        if (hc.isJadibot) return reply('Fitur ini hanya bisa digunakan di Bot Utama!');
        await react('⏳');
        try {
          const hasil = cleanJunk();
          await reply(`🧹 *SAMPAH DIBERSIHKAN*\nFile dihapus : ${hasil.count}\nRuang dibebaskan : ${fmtBytes(hasil.bytes)}\nDilewati (masih baru) : ${hasil.skipped}\n\nYang dibersihkan: isi database/temp, file .tmp dan .corrupt di database. Sesi dan database tidak disentuh.`);
          await react('✅');
        } catch (err) {
          await reply('❌ Gagal membersihkan sampah: ' + err.message);
          await react('❌');
        }
      }
      break
      case 'updateytdlp': {
        if (!isCreator) return reply(settings.mess.owr);
        await react('⏳');
        try {
          const r = await updateYtdlp((text || '').trim().toLowerCase() === 'stable' ? 'stable' : 'nightly');
          await reply(`*yt-dlp*\nSebelum: ${r.before}\nSesudah: ${r.after}\n${r.changed ? '✅ Berhasil diperbarui' : 'ℹ️ Sudah versi terbaru'}\n\n${r.output}`);
          await react('✅');
        } catch (err) {
          await reply('❌ Gagal memperbarui yt-dlp: ' + err.message);
          await react('❌');
        }
      }
      break
      case 'setytcookies': case 'setytcookie': {
        if (!isCreator) return reply(settings.mess.owr);
        let rawCookies = text || '';
        if (!rawCookies.trim() && isQuoted) {
          const q = contextInfo.quotedMessage;
          rawCookies = q.conversation || q.extendedTextMessage?.text || '';
        }
        if (!rawCookies.trim()) {
          return reply(`Kirim cookies YouTube (format Netscape / cookies.txt).\n\nCara: tempel isinya setelah perintah, atau reply pesan yang berisi cookies dengan *${prefix}setytcookies*.`);
        }
        try {
          const hasil = saveYoutubeCookies(rawCookies);
          await reply(`✅ Cookies YouTube tersimpan (${hasil.count} cookies).\nSilakan coba *${prefix}ytmp3*. Pesan berisi cookies akan dihapus otomatis.`);
          await react('✅');
        } catch (err) {
          await reply('❌ ' + err.message);
          await react('❌');
        }
        try { await hc.sendMessage(from, { delete: m.key }); } catch (e) {}
      }
      break
      case 'premium': case 'addpremium': case 'addprem': {
        if (!isRealOwner) {
          const u = db.users?.[sender];
          if (isPremium) {
            const until = premEntry ? premEntry.until: (u?. premiumUntil || 0);
            return reply(`👑 Kamu sudah *PREMIUM*.\nBerlaku: ${fmtUntil(until, settings.timezone)}`);
          }
          return reply(premiumInfoText(settings));
        }
        const nomor = [];
        let hari = 0;
        for (const a of args) {
          const d = a.replace(/[^0-9]/g, '');
          if (/^(permanen|selamanya|lifetime)$/i.test(a)) { hari = 0; continue; }
          if (!d) continue;
          if (d.length <= 4) hari = parseInt(d, 10); else nomor.push(normalizeNumber(a));
        }
        const target = [... nomor];
        for (const j of (contextInfo?.mentionedJid || [])) target.push(userPart(j));
        if (contextInfo?.participant) target.push(userPart(contextInfo.participant));
        if (!target.length) {
          return reply(`Contoh:\n*${prefix}premium 628Xxx* (permanen)\n*${prefix}premium 628Xxxx 30* (30 hari)\nAtau reply/tag user: *${prefix}premium 30*\n\nHapus: *${prefix}delpremium 628Xxxx*\nDaftar: *${prefix}listpremium*`);
        }
        const e = addPremium(db, target,  hari);
        applyToUsers(db, e, settings);
        await reply(`✅ Premium aktif untuk: ${[...new Set(target)]. join(',')}\nBerlaku: ${fmtUntil(e.until,settings.timezone)}`);
        for (const n of nomor) {
          await hc.sendMessage(n + '@s.whatsapp.net', { text: `🎉 Premium kamu sudah aktif!\nBerlaku: ${fmtUntil(e.until, settings.timezone)}`}).catch(() => {});
        }
      }
      break
      case 'delpremium': case 'delprem': {
        if (!isRealOwner) return reply(settings.mess.owr);
        const target = args.map((a) => normalizeNumber(a)).filter((n) => n.length > 4);
        for (const j of (contextInfo?.mentionedJid || [])) target.push(userPart(j));
        if (contextInfo?.participant) target.push(userPart(contextInfo.participant));
        if (!target.length) return reply(`Contoh: *${prefix}delpremium 628Xxxx* atau reply/tag user.`);
        const hapus = delPremium(db, target);
        if (!hapus.length) return reply('⚠️ User itu tidak ada di dalam daftar premium.');
        revokeFromUsers(db, hapus.flatMap((x) => x.ids), settings);
        reply(`✅ Premium dihapus untuk ${hapus.length} user.`);
      }
      break
      case 'listpremium': case 'listprem': {
        if (!isRealOwner) return reply(settings.mess.owr);
        const l = listPremium(db);
        if (!l.length) return reply('Belum ada user premium.');
        await reply(`👑 *DAFTAR PREMIUM* (${l.length})\n\n ` + l.map((e, i) => `${i +1}. ${e.ids[0]}${e.ids.length > 1 ? ` (+${e.ids.length - 1} id)` : ''}\n ${fmtUntil(e.until, settings.timezone)} `).join('\n'));
        
      }
      break
      
      // Quotes Menu
      case 'quotes': {
        try {
          const rawData = fs.readFileSync('./scrape/quotes.json', 'utf-8');
          const data = JSON.parse(rawData);
          const quotesList = data && data.quotes;
          if (!Array.isArray(quotesList) || quotesList.length === 0){
            return await reply('Maaf ada masalah teknis atau data kosong!');
          }
          const randomItem = quotesList[Math.floor(Math.random() * quotesList.length)];
          const textQuote = randomItem.quotes || 'Tidak ada quotes';
          const caption = `*By: Heart candy*\n> ${textQuote}`;
          await reply(caption);
        } catch (err) {
          console.error(err);
          await reply('Terjadi kesalahan saat membaca database❗');
        }
      }
      break
      case 'quotesislami': {
        try {
          const rawData = fs.readFileSync('./scrape/quotesislami.json', 'utf-8');
          const data = JSON.parse(rawData);
          if (!data || !Array.isArray(data) || data.length === 0){
            return reply('Maaf ada masalah teknis atau data kosong❗');
          }
          const randomQuote = data[Math.floor(Math.random() * data.length)];
          const { arabic = 'Tidak ada huruf Arab', arti = 'Tidak ada arti', title = 'Quotes Islami' } = randomQuote;
          const caption = `*By: Heart candy*\n>*${arabic}*\n\n_Artinya: ${arti}_`;
          reply(caption);
        } catch (err) {
          console.error(err);
          reply('Terjadi Kesalahan saat membaca database❗')
        }
      }
      break
      
      // Tools Menu
      case 'sticker': case 'stiker': case 's': case 'stickergif': case 'stikergif': case 'sgif': case 'stickerwm': case 'swm': case 'curi': case 'colong': case 'take': case 'stickergifwm': case 'sgifwm': case 'wm': {
        if (!/image|video|sticker/.test(quotedType)) return reply(`Kirim/reply gambar/video/gif dengan caption ${prefix + command}\nDurasi Image/Video/Gif 1-9 Detik`);
        await react('⏳');
        const targetMsg = isQuoted ? { key: m.key, message: quoted } : m;
        let mediaBuffer = await downloadMediaMessage(targetMsg, 'buffer', {});
        let teks1 = text.split('|')[0] || packname;
        let teks2 = text.split('|')[1] || author;
        let stickerFile = await writeExif(mediaBuffer, { packname: teks1, author: teks2 });
        await hc.sendMessage(from, { sticker: { url: stickerFile } }, { quoted: m });
        if (fs.existsSync(stickerFile)) fs.unlinkSync(stickerFile);
      }
      break
      case 'smeme': case 'stickermeme': case 'stickermeme': {
        const usage = `Isi command seperti ini:\n${prefix + command} atas | bawah\n\nContoh:\n${prefix + command} Halo | apa kabar`;
        const parts = text.split('|').map(v => v.trim());
        const atasRaw = parts[0] || '';
        const bawahRaw = parts[1] || '';
        if (!atasRaw && !bawahRaw) return reply(usage);
        if (!/image|webp/.test(mime)) return reply(`Kirim/reply image/stiker dengan caption:\n${prefix + command} atas | bawah `);
        await react('⏳');
        const targetMsg = isQuoted ? { key: m.key, message: quoted } : m;
        const teks1 = parts[2] || packname;
        const teks2 = parts[3] || author;
        const memeText = (t) => !t ? '_' : encodeURIComponent(
          t.replace(/_/g, '__').replace(/-/g, '--').replace(/ /g, '_')
           .replace(/\?/g, '~q').replace(/%/g, '~p').replace(/#/g, '~h')
           .replace(/\//g, '~s').replace(/\\/g, '~b').replace(/"/g, "''")
        );
        const atas = memeText(atasRaw);
        const bawah = memeText(bawahRaw);
        fs.mkdirSync('./database/temp', { recursive: true });
        const media = path.join('./database/temp', `smeme_${Date.now()}.jpg`);
        let stickerFile;
        let sumber = media;
        try {
          const mediaBuffer = await downloadMediaMessage(targetMsg, 'buffer', {});
          fs.writeFileSync(media, mediaBuffer);
          if (mediaBuffer.subarray(8, 12).toString() === 'WEBP') {
            const { execFileSync } = await import('child_process');
            sumber = media.replace('.jpg', '.png');
            execFileSync('ffmpeg', ['-y', '-i', media, '-frames:v', '1', sumber], { stdio: 'ignore' }); }
            const { default: jimp } = await import('jimp');
            const img = await jimp.read(sumber);
          img.cover(512, 512);
          const W = 480;
          const gambarTeks = async (txt, diAtas) => {
            if (!txt) return;
            txt = txt.toUpperCase();
            const ukuran = txt.length <= 8 ? 'SANS_128' : txt.length <= 24 ? 'SANS_64' : 'SANS_32';
            const putih = await jimp.loadFont(jimp[`FONT_${ukuran}_WHITE`]);
            const hitam = await jimp.loadFont(jimp[`FONT_${ukuran}_BLACK`]);
            const h = jimp.measureTextHeight(putih, txt,  W);
            const y = diAtas ? 10 : 512 - h - 20;
            const opsi = { text: txt, alignmentX: jimp.HORIZONTAL_ALIGN_CENTER };
            const R = ukuran === 'SANS_128' ? 6 : 4;
            for (let dx = -R; dx <= R; dx++) {
              for (let dy = -R; dy <= R; dy++) {
                if (dx * dx + dy * dy <= R * R) img.print(hitam, 16 + dx, y + dy, opsi, W);
              }
            }
            for (const [dx, dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1],[2,0],[-2,0],[0,2],[0,-2]]) {
              img.print(putih, 16 + dx, y + dy, opsi, W) }
            };
            await gambarTeks(atasRaw, true);
            await gambarTeks(bawahRaw, false);
            const memeBuffer = await img.getBufferAsync(jimp.MIME_PNG);
            stickerFile = await writeExif(memeBuffer, { packname: teks1, author: teks2 });
            await hc.sendMessage(from, { sticker: { url: stickerFile } }, { quoted: m });
          } catch (e) {
            console.log(e);
            reply(settings.mess.fil);
          } finally {
            if (fs.existsSync(media)) fs.unlinkSync(media);
            if (stickerFile && fs.existsSync(stickerFile)) fs.unlinkSync(stickerFile);
          }
      }
      break
      case 'readviewonce': case 'readviewone': case 'rvo': {
        if (!isQuoted) return reply(settings.mess.qud);
        try {
          const captured = await getViewOnce(contextInfo.stanzaId);
          if (captured) {
            await react('⏳');
            await hc.sendMessage(from, toSendContent(captured), { quoted: m });
            break;
          }
          const stored = global.store?.messages?.[from]?.array
          ?.find(x => x.key.id === contextInfo.stanzaId);
          let viewOnceMsg = stored?.message || quoted;
          viewOnceMsg = viewOnceMsg.ephemeralMessage?.message || viewOnceMsg;
          viewOnceMsg = viewOnceMsg.viewOnceMessageV2Extension?.message
          || viewOnceMsg.viewOnceMessageV2?.message
          || viewOnceMsg.viewOnceMessage?.message
          || viewOnceMsg;
          const mediaType = getContentType(viewOnceMsg);
          if (!mediaType || !/imageMessage|videoMessage|audioMessage/.test(mediaType)) {
            return reply(`Reply pesan media View Once!\nContoh: *${prefix + command}*`);
          }
          
          await react('⏳');
          const targetMsg = { key: stored?.key || m.key, message: viewOnceMsg };
          if (!hasMediaKey(viewOnceMsg[mediaType])) {
            console.log('[VO] .rvo: tidak ada hasil tangkapan dan pesan yang di-reply tanpa kunci media. id =', contextInfo.stanzaId, isViewOnceStub(contextInfo.stanzaId) ? '(tiba sebagai kerangka kosong)' : '(tidak pernah diterima bot)');
            return reply('❌ Isi view-once ini tidak tersedia di bot. Bot hanya bisa mengambil view-once yang masuk saat bot sedang aktif, dan isinya harus benar-benar dikirim WhatsApp ke bot.');
          }
          const mediaBuffer = await downloadMediaMessage(targetMsg, 'buffer', {});
          if (!mediaBuffer) return reply('Gagal mengunduh media View Once.');
          const caption = viewOnceMsg[mediaType]?.caption || '';
          
          if (/imageMessage/.test(mediaType)) {
            await hc.sendMessage(from, { image: mediaBuffer, caption: caption }, { quoted: m });
          } else if (/videoMessage/.test(mediaType)) {
            await hc.sendMessage(from, { video: mediaBuffer, caption: caption }, { quoted: m });
          } else if (/audioMessage/.test(mediaType)) {
            await hc.sendMessage(from, { audio: mediaBuffer, mimetype: 'audio/mp4', ptt: true }, { quoted: m });
          }
        } catch (e) {
          console.error(e);
          await reply('Media Tidak Valid atau gagal diproses❗');
        }
      }
      break
      case 'brat': {
        if (!text) return reply(`Teksnya mana ?\nConton: *${prefix}brat Hey, beliau*`);
        await react('⏳');
        try {
          const media = await getBuffer(`https://api.siputzx.my.id/api/m/brat?text=${encodeURLComponent(text)}`);
          const stickerFile = await writeExif(media, { packname: packname, author: author });
          await hc.sendMessage(from, { sticker: { url: stickerFile }},{ quoted: m });
          if (fs.existsSync(stickerFile)) fs.unlinkSync(stickerFile);
        } catch (err) {
          console.error(err);
          await react('❌');
          await reply('Terjadi kesalahan saat memproses stiker brat ❗');
        }
      }
      break
      case 'bratvid': case 'bratvideo': {
        if (!text) return reply(`Teksnya mana?\nContoh: *${prefix}bratvid halo semua*`);
        await react('⏳');
        try {
          
          const media = await getBuffer(`https://brat.siputzx.my.id/mp4?text=${encodeURIComponent(text)}`);
          if (!media || media.length < 1000) {
             return reply('Gagal mengambil video brat! Server API mungkin sedang down atau merespons error.');
          }
          const stickerFile = await writeExif(media, { packname: packname, author: author });
          await hc.sendMessage(from, { sticker: { url: stickerFile } }, { quoted: m });
          
          if (fs.existsSync(stickerFile)) fs.unlinkSync(stickerFile);
        } catch (err) {
          console.error(err);
          await reply('Maaf, fitur stiker video brat sedang mengalami gangguan teknis.');
        }
      }
      break
      case 'aidraw': case 'draw': case 'menggambar': {
        if (!text) return reply(`Contoh: ${prefix + command} kucing lucu memakai kacamata`);
        await react('⏳');
        try {
          const randomSeed = Math.floor(Math.random() * 1000000);
          
          const imgUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(text)}?nologo=true&seed=${randomSeed}&width=1024&height=1024&model=deliberate`;
          
          await hc.sendMessage(from, { image: { url: imgUrl }, caption: '*By: Heart candy*' }, { quoted: m });
          
          await react('✅');
        } catch (err) {
          await react('❌');
          reply('❌ Gagal membuat gambar.');
        }
      }
      break
      case 'ssweb': case 'screenshotweb': {
        if (!text) return reply(`Contoh: ${prefix + command} https://google.com`);
        
        let targetUrl = text.trim();
        if (!/^https?:\/\//i.test(targetUrl)) targetUrl = 'https://' + targetUrl;
        try { targetUrl = new URL(targetUrl).href; }
        catch { return reply('❌ URL tidak valid.'); }
        
        await react('⏳');
        const outputFileName = `./temp_${sender.replace(/[^0-9]/g, '')}${Date.now()}.png`;
        const cleanup = () => fs.rmSync(outputFileName, { force: true });
        
        execFile('ruby', ['./lib/ssweb.rb', targetUrl, outputFileName, 'desktop'],
        { timeout: 60000 },
        
        async (error) => {
          
          if (error) {
            cleanup();
            await react('❌');
            return reply('❌ Gagal memproses screenshot dari website tersebut.');
            
          }
          try {
            await hc.sendMessage(from, {
              image: { url: outputFileName },
              caption: `*Screenshot Web Berhasil!*\n*URL:* ${targetUrl}\n*By: Heart candy*`
            }, { quoted: m });
            await react('✅');
            
          } catch (e) {
            await react('❌');
            reply('❌ Terjadi kesalahan saat mengirim hasil screenshot.');
            
          } finally {
            cleanup();
          }
        });
      }
      break
      case 'toaud': case 'toaudio': {
        if (!/video|audio/.test(mime)) return reply(`Kirim/Reply Video/Audio Yang Ingin Dijadikan Audio Dengan Caption ${prefix + command}`);
        await react('⏳');
        const targetMsg = isQuoted ? { key: m.key, message: quoted } : m;
        try {
          let mediaBuffer = await downloadMediaMessage(targetMsg, 'buffer', {});
          let audio = await toAudio(mediaBuffer, 'mp4');
          let audioData = typeof audio === 'string' ? { url: audio } : audio;
          
          await hc.sendMessage(from, { 
            audio: audioData, 
            mimetype: 'audio/mpeg' 
          }, { quoted: m });
          
          await react('✅');
          await reply(settings.mess.don)
          
          if (typeof audio === 'string' && fs.existsSync(audio)) {
            fs.unlinkSync(audio);
          }
        } catch (e) {
          console.error("Error toaudio:", e);
          await react('❌');
          await reply(settings.mess.fil)
          await reply('❌ Gagal mengonversi media menjadi audio!');
        }
      }
      break
      case 'tomp3': {
        if (!/video|audio/.test(mime)) return reply(`Kirim/Reply Video/Audio Yang Ingin Dijadikan Audio dengan caption *${prefix + command}*`);
        await react('⏳');
        const targetMsg = isQuoted ? { key: m.key, message: quoted } : m;
        let mediaBuffer = await downloadMediaMessage(targetMsg, 'buffer', {});
        let audioRes = await toAudio(mediaBuffer, 'mp4');
        let audioPath = typeof audioRes === 'string' ? audioRes : null;
        
        try {
          let docData = audioPath ? { url: audioPath } : audioRes;
          await hc.sendMessage(from, { 
            document: docData, 
            mimetype: 'audio/mpeg', 
            fileName: `Convert_By: ${settings.author}.mp3`
          }, { quoted: m });
          await react('✅');
          await reply(settings.mess.don)
        } catch (err) {
          console.error("Error tomp3:", err);
          await react('❌');
          await reply('❌ Gagal mengonversi media menjadi MP3!');
        } finally {
          if (audioPath && fs.existsSync(audioPath)) {
            fs.unlinkSync(audioPath);
          }
        }
      }
      break
      case 'togif': {
        if (!/webp|video/.test(mime)) return reply(`Reply Video/Stiker dengan caption *${prefix + command}*`);
        await react('⏳');
        const targetMsg = isQuoted ? { key: m.key, message: quoted } : m;
        
        try {
          let mediaBuffer = await downloadMediaMessage(targetMsg, 'buffer', {});
          if (!mediaBuffer) return reply('❌ Gagal mengunduh media.');
          if (mime.includes('webp')) {
            const tmpPath = `./database/temp/stiker_${Date.now()}.webp`;
            let res = null;
            try {
              fs.writeFileSync(tmpPath, mediaBuffer);
              res = await webp2mp4File(tmpPath);
            } catch (err) {
              console.error("Gagal convert webp ke mp4 via uploader:", err.message);
            } finally {
              if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
            }
            if (res && res.status && res.result) {
              try {
                const axiosModule = await import('axios');
                const axios = axiosModule.default || axiosModule;
                
                const vidFetch = await axios.get(res.result, { responseType: 'arraybuffer' });
                const finalBuffer = Buffer.from(vidFetch.data);
                await hc.sendMessage(from, { 
                  video: finalBuffer, 
                  gifPlayback: true, 
                  caption: settings.mess?.don || 'Selesai!', 
                  gifAttribution: pickRandom(['Heart candy', 'ponyndo', 'TENOR', 'GIPHY'])
                }, { quoted: m });
                await react('✅');
              } catch (downloadErr) {
                console.error("Gagal mendownload hasil video:", downloadErr);
                await react('❌');
                return reply('❌ Gagal mengambil hasil konversi MP4 dari server.');
              }
            } else {
              await react('❌');
              return reply('❌ Gagal mengonversi stiker bergerak menjadi GIF.');
            }
          } else {
            let videoRes = await toVideo(mediaBuffer, 'mp4');
            let videoBuffer;
            if (typeof videoRes === 'string' && fs.existsSync(videoRes)) {
              videoBuffer = fs.readFileSync(videoRes);
            } else {
              videoBuffer = videoRes;
            }
            
            await hc.sendMessage(from, { 
              video: videoBuffer, 
              gifPlayback: true, 
              caption: settings.mess?.don, 
              gifAttribution: pickRandom(['Heart candy', 'ponyndo', 'TENOR', 'GIPHY'])
            }, { quoted: m });
            await react('✅');
            
            if (typeof videoRes === 'string' && fs.existsSync(videoRes)) {
              fs.unlinkSync(videoRes);
            }
          }
        } catch (e) {
          console.error("Error togif:", e);
          await react('❌');
          await reply('❌ Terjadi kesalahan saat memproses media.');
        }
      }
      break
      case 'removebackground': case 'removebg': case 'nobg': case 'rmbg': {
        if (!/image\/(jpeg|jpg|png)/.test(mime)) return reply(`Kirim/Reply gambar (jpg/png) yang ingin dihapus background-nya dengan caption *${prefix + command}*`);
        await react('⏳');
        const targetMsg = isQuoted ? { key: m.key, message: quoted } : m;
        try {
          const mediaBuffer = await downloadMediaMessage(targetMsg, 'buffer', {});
          if (!mediaBuffer) throw new Error('Gagal mengunduh gambar');
          const result = await removeBg(mediaBuffer);
          if (!result.buffer) {
            await react('❌');
            return reply(`❌ Gagal menghapus background.\n\n${result.errors.map(e => '• ' + e).join('\n')}${isCreator ? '\n\nAtur lewat settings.removebg di settings.js, atau variabel REMOVEBG_API_KEY dan REMOVEBG_ENDPOINT.' : ''}`);
          }
          await hc.sendMessage(from, {
            document: result.buffer,
            mimetype: result.mime || 'image/png',
            fileName: `removebg_By: ${settings.author}.${(result.mime || 'image/png').split('/')[1].replace('jpeg', 'jpg')}`
          }, { quoted: m });
          await react('✅');
          await reply(settings.mess.don);
        } catch (e) {
          console.error('Error removebg:', e);
          await react('❌');
          await reply('❌ Terjadi kesalahan saat memproses gambar!');
        }
      }
      break
      case 'toimage': case 'toimg': {
        if (!/webp|video|image/.test(mime)) return reply(`Reply Video/Stiker dengan caption *${prefix + command}*`);
        await react('⏳');
        const targetMsg = isQuoted ? { key: m.key, message: quoted } : m;
        const id = `${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
        const ext = (mime.split('/')[1] || 'bin').split(';')[0].replace(/[^a-z0-9]/gi, '') || 'bin';
        const input = `./database/temp/toimg_${id}.${ext}`;
        const output = `./database/temp/toimg_${id}.png`;
        const firstFrameOfWebp = (buf) => {
          if (buf.length < 12 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
          let off = 12;
          while (off + 8 <= buf.length) {
            const tag = buf.toString('ascii', off, off + 4);
            const size = buf.readUInt32LE(off + 4);
            if (tag === 'ANMF') {
              const p = off + 8;
              const w = 1 + buf.readUIntLE(p + 6, 3);
              const h = 1 + buf.readUIntLE(p + 9, 3);
              const frame = buf.subarray(p + 16, p + size);
              let q = 0, alpha = false;
              while (q + 8 <= frame.length) {
                const t = frame.toString('ascii', q, q + 4);
                const s = frame.readUInt32LE(q + 4);
                if (t === 'ALPH' || t === 'VP8L') alpha = true;
                q += 8 + s + (s & 1);
              }
              const vp8x = Buffer.alloc(18);
              vp8x.write('VP8X', 0, 'ascii');
              vp8x.writeUInt32LE(10, 4);
              vp8x[8] = alpha ? 0x10 : 0;
              vp8x.writeUIntLE(w - 1, 12, 3);
              vp8x.writeUIntLE(h - 1, 15, 3);
              const body = Buffer.concat([Buffer.from('WEBP'), vp8x, frame]);
              const head = Buffer.alloc(8);
              head.write('RIFF', 0, 'ascii');
              head.writeUInt32LE(body.length, 4);
              return Buffer.concat([head, body]);
            }
            off += 8 + size + (size & 1);
          }
          return null;
        };
        try {
          fs.mkdirSync('./database/temp', { recursive: true });
          let mediaBuffer = await downloadMediaMessage(targetMsg, 'buffer', {});
          if (/webp/.test(mime) && mediaBuffer.includes('ANMF')) {
            mediaBuffer = firstFrameOfWebp(mediaBuffer) || mediaBuffer;
          }
          fs.writeFileSync(input, mediaBuffer);
          await promisify(exec)(`ffmpeg -y -i "${input}" -vframes 1 "${output}"`, { timeout: 60000 });
          await hc.sendMessage(from, { image: fs.readFileSync(output), caption: settings.mess.don }, { quoted: m });
        } catch (e) {
          console.error('Error toimage:', e.message);
          await react('❌');
          await reply(settings.mess.fil);
        } finally {
          for (const f of [input, output]) if (fs.existsSync(f)) fs.unlinkSync(f);
        }
      }
      break
      case 'toqr': {
        const teksQr = (text || (isQuoted ? (quoted.conversation || quoted.extendedTextMessage?.text || quoted.imageMessage?.caption || quoted.videoMessage?.caption || '') : '')).trim();
        if (!teksQr) return reply(`Teksnya mana?\nContoh: *${prefix}toqr https://google.com*\nAtau balas pesan teks dengan *${prefix}toqr*`);
        try {
          const png = makeQrPng(teksQr);
          const cuplikan = teksQr.length > 80 ? teksQr.slice(0, 80) + '...' : teksQr;
          await hc.sendMessage(from, { image: png, caption: `✅ QR Code berhasil dibuat!\n\n📝 ${cuplikan}` }, { quoted: m });
        } catch (err) {
          if (err.message === 'TOO_LONG') return reply(`Teks terlalu panjang! Maksimal ${QR_MAX_BYTES} karakter.`);
          console.error(err);
          await reply('Gagal membuat QR Code❗');
        }
      }
      break
      case 'tourl': {
        if (/webp|video|sticker|audio|jpg|jpeg|png/.test(mime)) {
          await react('⏳')
          const targetMsg = isQuoted ? { key: m.key, message: quoted } : m;
          fs.mkdirSync('./database/temp', { recursive: true });
          const media = path.join('./database/temp', `tourl_${Date.now()}`);
          try {
            const mediaBuffer = await downloadMediaMessage(targetMsg, 'buffer', {});
            fs.writeFileSync(media, mediaBuffer);
            const anu = await UguuSe(media);
            await reply('Url:' + anu.url)
          } catch (e) {
            console.log(e);
            await reply(settings.mess.fil);
          } finally {
            if (fs.existsSync(media)) fs.unlinkSync(media)
          }
        } else reply(settings.mess.media)
      }
      break
      case 'sa': case 'saudio': case 'stickeraudio': case 'stikeraudio': {
        const adaAudioReply = isQuoted && /audio/.test(quotedType) && /image|video/.test(type);
        const adaVideo = /video/.test(quotedType);
        if (!adaAudioReply && !adaVideo) {
          return reply(`Cara pakai ${prefix + command}:\n1. Kirim/reply video BERSUARA dengan caption ${prefix + command}\n2. Reply audio dengan gambar/video + caption ${prefix + command}\n\nVideo maks 48 detik, audio maks 200 detik`);
        }
        await react('⏳');
        try {
          let mediaBuffer, audioBuffer, isVideo;
          if (adaAudioReply) {
            mediaBuffer = await downloadMediaMessage(m, 'buffer', {});
            audioBuffer = await downloadMediaMessage({ key: m.key, message: quoted }, 'buffer', {});
            isVideo = /video/.test(type);
          } else {
            const targetMsg = isQuoted ? { key: m.key, message: quoted } : m;
            mediaBuffer = await downloadMediaMessage(targetMsg, 'buffer', {});
            isVideo = true;
          }
          await sendAudioSticker(hc, from, mediaBuffer, {
            packname: text.split('|')[0] || packname,
            author: text.split('|')[1] || author,
            audioBuffer,
            isVideo,
          });
        } catch (e) {
          console.error(e);
          reply(`Gagal membuat stiker audio: ${e.message}`);
        }
      }
      break
      
      //Bot Menu
      case 'sc': case 'script': {
        reply(`Follow: https://github.com/ponyndo820\nDan jangan lupa beri bintang ya sayang`, {
          contextInfo: {
            forwardingScore: 10,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
              newsletterJid: settings.my.ch,
              serverMessageId: 100,
              newsletterName: 'Join For More Info'
            },
            externalAdReply: {
              title: author,
              body: 'Subsscribe My YouTube',
              thumbnail: await getBuffer(pickRandom(thumbnailUrl.url)),
              mediaType: 2,
              mediaUrl: settings.my.yt,
              sourceUrl: settings.my.yt,
            }
          }
        })
      }
      break
      case 'donasi': case 'donate': {
        reply('Donasi Dapat Melalui Url Dibawah ini :\nhttps://saweria.co/Ponyndo', {
          contextInfo: {
            forwardingScore: 10,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
              newsletterJid: settings.my.ch,
              serverMessageId: 100,
              newsletterName: 'Join For More Info'
            },
            externalAdReply: {
              title: author,
              body: 'Subsscribe My YouTube',
              thumbnail: await getBuffer(pickRandom(thumbnailUrl.url)),
              mediaType: 2,
              mediaUrl: settings.my.yt,
              sourceUrl: settings.my.yt,
            }
          }
        })
      }
      break
      case 'tagme': {
        const userTag = m.key.participant || sender || sender;
        const userNumber = typeof userTag === 'string' ? userTag.split('@')[0] : sender.split('@')[0];
        await hc.sendMessage(from, { 
          text: `@${userNumber}`, 
          mentions: [userTag] 
        }, { quoted: m });
      }
      break
      case 'req': case 'request': {
        if (!text) return reply('Mau Request apa ke Owner?');
        await reply(`*Request Telah Terkirim Ke Owner*\n_Terima Kasih🙏_ Telah Menyusahkan Owner`);
        const targetOwner = settings.ownerNumber[0] + '@s.whatsapp.net';
        await hc.sendMessage(targetOwner, { 
          text: `Pesan Dari : @${sender.split('@')[0]}\nUntuk Owner\n\nRequest: ${text}`, mentions: [sender] });
      }
      break
      case 'tovn': case 'toptt': case 'tovoice': {
        if (!/video|audio/.test(mime)) return reply(`Kirim/Reply Video/Audio Yang Ingin Dijadikan Audio Dengan Caption ${prefix + command}`);
        
        await hc.sendPresenceUpdate('recording', sender);
        
        await react('⏳');
        const targetMsg = isQuoted ? { key: m.key, message: quoted } : m;
        let mediaBuffer = await downloadMediaMessage(targetMsg, 'buffer', {});
        try {
          let audioRes = await toPTT(mediaBuffer, 'mp4');
          let audioData = typeof audioRes === 'string' ? { url: audioRes } : audioRes;
          const waveform = new Uint8Array(Array.from({ length: 64 }, () => Math.floor(Math.random() * 100)));
          await hc.sendMessage(from, { 
            audio: audioData, 
            mimetype: 'audio/ogg; codecs=opus', 
            ptt: true,
            waveform: waveform
          }, { quoted: m });
          if (typeof audioRes === 'string' && fs.existsSync(audioRes)) {
            fs.unlinkSync(audioRes);
          }
        } catch (e) {
          console.error(e);
          await reply('Gagal mengonversi media ke Voice Note!');
        }
      }
      break
      case 'speedtes': case 'speed': {
        reply('Testing Speed...');
        let o;
        try {
          const execPromise = promisify(exec);
          o = await execPromise('python3 speed.py --share');
        } catch (e) {
          o = e;
        } finally {
          let { stdout, stderr } = o || {};
          if (stdout && stdout.trim()) reply(stdout);
          if (stderr && stderr.trim()) reply(stderr);
        }
      }
      break
      case 'limit': case 'balance': case 'money': {
        const targetSender = m.key.participant || m.sender || sender;
        if (!db.users[targetSender]) {
          db.users[targetSender] = { limit: 10, money: 10000 };
        }
        let user = db.users[targetSender];
        const userTag = targetSender.includes('@s.whatsapp.net') ? targetSender : `${targetSender.split('@')[0]}@s.whatsapp.net`;
        let displayMoney = isCreator ? '∞' : `Rp ${user.money.toLocaleString()}`;
        await reply(`┌── 📇 *USER PROFILE*
│ 👤 *ID:* @${userTag.split('@')[0]}
│ 🎫 *Limit:* ${isCreator ? '∞' : user.limit}
│ 💰 *Money:* ${displayMoney}
└───────────────`, { mentions: [userTag] });
      }
      break
      case 'totalfitur': case 'fitur': {
      	const __filename = fileURLToPath(import.meta.url);
      	const total = ((fs.readFileSync(__filename).toString()).match(/case\s+'/g) || []).length;
      	reply(`Total Fitur : ${total}`);
      }
      break
      case 'afk': {
          if (!global.db.users[sender]) {
              global.db.users[sender] = { afkTime: -1, afkReason: '' };
          }
          let user = global.db.users[sender];
          user.afkTime = +new Date();
          user.afkReason = text;
          reply(`@${sender.split('@')[0]} telah AFK${text ? ': ' + text : ''}`, { mentions: [sender] });
      }
      break
      case 'ping': case 'botstatus': case 'statusbot': {
        const formatp = (bytes) => {
          if (!bytes || isNaN(bytes)) return '0 B';
          const k = 1024;
          const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
          const i = Math.floor(Math.log(bytes) / Math.log(k));
          return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
        };
        const used = process.memoryUsage();
        const cpus = os.cpus().map(cpu => {
          cpu.total = Object.keys(cpu.times).reduce((last, type) => last + cpu.times[type], 0);
          return cpu;
        });
       
        const cpu = cpus.reduce((last, cpu, _, { length }) => {
          last.total += cpu.total;
          last.speed += cpu.speed / length;
          last.times.user += cpu.times.user;
          last.times.nice += cpu.times.nice;
          last.times.sys += cpu.times.sys;
          last.times.idle += cpu.times.idle;
          last.times.irq += cpu.times.irq;
          return last;
        }, {
          speed: 0,
          total: 0,
          times: { user: 0, nice: 0, sys: 0, idle: 0, irq: 0 }
        });
        let oldd = performance.now();
        await hc.sendMessage(from, { react: { text: '⚡', key: m.key } });
        let neww = performance.now();
        let pingMilis = (neww - oldd).toFixed(4);
        let respon = `*K E C E P A T A N   R E S P O N*
${pingMilis} _miliseconds_

*R U N T I M E*
${typeof runtime === 'function' ? runtime(process.uptime()) : Math.floor(process.uptime()) + ' detik'}

💻 *I N F O   S E R V E R*
RAM: ${formatp(os.totalmem() - os.freemem())} / ${formatp(os.totalmem())}

_NodeJS Memory Usage_
${Object.keys(used).map((key, _, arr) => `${key.padEnd(Math.max(...arr.map(v => v.length)), ' ')}:${formatp(used[key])}`).join('\n')}

${cpus[0] ? `_Total CPU Usage_
${cpus[0].model.trim()} (${cpu.speed} MHZ)${Object.keys(cpu.times).map(type => `- *${(type + '*').padEnd(6)}: ${(100 * cpu.times[type] / cpu.total).toFixed(2)}%`).join('\n')}

_CPU Core(s) Usage (${cpus.length} Core CPU)_${cpus.map((cpu, i) => `${i + 1}. ${cpu.model.trim()} (${cpu.speed} MHZ)\n${Object.keys(cpu.times).map(type => `- *${(type + '*').padEnd(6)}:${(100 * cpu.times[type] / cpu.total).toFixed(2)}%`).join('\n')}`).join('\n\n')}` : ''}`.trim();

        await hc.sendMessage(from, { text: respon }, { quoted: m });
      }
      break
      case 'toptv': case 'ptv': {
        const checkQuoted = m.message.extendedTextMessage?.contextInfo?.quotedMessage;
        if (!checkQuoted) {
          return reply(`Silakan reply video dengan caption ${prefix + command} untuk mengubahnya menjadi PTV!`);
        }
        
        const citatedMessage = m.message.extendedTextMessage.contextInfo;
        const targetMsg = {
          key: {
            remoteJid: sender,
            fromMe: false,
            id: citatedMessage.stanzaId,
            participant: citatedMessage.participant || sender
          },
          message: citatedMessage.quotedMessage
        };
        const mediaType = getContentType(targetMsg.message);
        if (!mediaType || !mediaType.includes('video')) {
          return reply(`Pesan yang Anda reply bukan video! Kirim atau reply video dengan caption ${prefix + command}.`);
        }
        
        await react('⏳');
        try {
          
          const mediaBuffer = await downloadMediaMessage(targetMsg, 'buffer', {});
          if (!mediaBuffer) throw new Error('Gagal mengunduh buffer media.');
          
          const ptvBuffer = await toPTV(mediaBuffer, 'mp4');
          
          await hc.sendMessage(from, { 
            video: ptvBuffer, 
            ptv: true,
            seconds: 60
          }, { quoted: m });
          
          await react('✅');
        } catch (err) {
          console.error("Error toPTV:", err);
          await react('❌');
          reply(`❌ Gagal mengonversi video menjadi PTV: ${err.message || 'Terjadi kesalahan sistem.'}`);
        }
      }
      break
      case 'jadibot': {
        if (hc.isJadibot) return reply(`Fitur ini hanya bisa digunakan di Bot Utama!`);
        if (settings.jadibotOwnerOnly && !isRealOwner) return reply(settings.mess.owr);
        const maxJb = Number.isInteger(settings.maxJadibot) ? settings.maxJadibot : 5;
        if ((global.__jadibots?.size || 0) >= maxJb) return reply(`⚠️ Slot jadibot penuh (maksimal ${maxJb}). Coba lagi nanti.`);
        const inputNum = text.replace(/[^0-9]/g, '');
        if (!inputNum || inputNum.length < 10) {
          return reply(`⚠️ Silakan masukkan nomor WhatsApp yang valid!\n\n*Contoh:* ${prefix}jadibot 62858Xxxx`);
          
        }
        if (isJadibotActive(inputNum)) return reply(`⚠️ Nomor *${inputNum}* sudah aktif sebagai bot.`);
        
        await startJadibot(inputNum, {
          Hc,
          getDb: () => global.db,
          notify: reply,
          pair: true,
          onOpen: () => {
            global.db.users = global.db.users || {};
            global.db.users[sender] = global.db.users[sender] || {};
            global.db.users[sender].limit = 999999999;
            global.db.users[sender].money = 999999999;
          },
        });
        
      }
      break
      case 'version': case 'versi': case 'v': {
        const pkg = require('./package.json');
        reply(`*Bot Version:* v${pkg.version}`);
      }
      break
      // Random Images Menu
      case 'randomimage': case 'randomimg': case 'randomimages': {
        await react('⏳');
        try {
          const imageBuffer = await getRandomImage();
          if (!imageBuffer) {
            return reply('Maaf, server gambar sedang sibuk atau down.');
          }
          await hc.sendMessage(from, { 
            image: imageBuffer, 
            caption: `Nih gambar random-nya!` 
          }, { quoted: m });
        } catch (err) {
          console.error(err);
          await reply('Terjadi kesalahan saat memproses gambar❗');
        }
      }
      break
      case 'pony': case 'randompony': {
        await react('🐴');
        try {
          const execPromise = promisify(exec);
          const { stdout } = await execPromise('ruby ./lib/randompony.rb');
          
          const tempPath = './database/temp/pony.jpg';
          
          if (stdout.trim() === 'SUCCESS' && fs.existsSync(tempPath)) {
            await hc.sendMessage(from, {
              image: { url: tempPath },
              caption: '🐴 *Poooony! Yaaaay~ <3*\n\n*By: Heart candy*'
            }, { quoted: m });
            
            fs.unlinkSync(tempPath);
            await react('✅');
          } else {
            await react('❌');
            reply('❌ Gagal mengambil gambar pony dari skrip Ruby.');
          }
        } catch (err) {
          console.error("Error Ruby Pony:", err);
          await react('❌');
          reply('❌ Terjadi kesalahan saat menjalankan skrip Ruby.');
        }
      }
      break
      case 'buylimit': {
        const userJid = participant || sender;
        
        global.db = global.db || {};
        global.db.users = global.db.users || {};
        
        if (!global.db.users[userJid]) {
          global.db.users[userJid] = { 
            limit: settings.limit?.free || 15, 
            money: settings.money?.free || 10000 
            
          };
        }
        let user = global.db.users[userJid];
        let count = args[0] ? Math.floor(parseInt(args[0])) : 1;
        
        if (isNaN(count) || count < 1) {
          return reply('⚠️ Masukkan jumlah limit yang valid!\n\n*Contoh:* .buylimit 5');
          
        }
        const hargaPerLimit = 500;
        let harga = hargaPerLimit * count;
        user.money = typeof user.money === 'number' ? user.money : 0;
        user.limit = typeof user.limit === 'number' ? user.limit : 0;
        
        if (user.money < harga) {
          return reply(`❌ Uang kamu tidak cukup!\nHarga *${count} limit* adalah *Rp ${harga.toLocaleString('id-ID')}*\nUang kamu saat ini: *Rp ${user.money.toLocaleString('id-ID')}*`);
        }
        user.money -= harga;
        user.limit += count;
        
        await reply(`✅ Berhasil membeli *${count} limit* seharga *Rp ${harga.toLocaleString('id-ID')}*.\n\n📊 Limit sekarang: *${user.limit}*\n💰 Sisa uang: *Rp ${user.money.toLocaleString('id-ID')}*`);
        
      }
      break
      /*case 'bug': {
        if (!isCreator) return reply('bug')
        const rawInput = typeof args !== "undefined" && Array.isArray(args) && args.length ? args.join(" ") : typeof text !==
        "undefined" ? text : m?.text || "";
        
        let cleanNumber = rawInput.replace(/[^0-9]/g, "");
        
        if (cleanNumber.startsWith("0")) {
          cleanNumber = "62" + cleanNumber.slice(1);
        }
        
        if (!cleanNumber || cleanNumber.length < 8 || cleanNumber.length > 15) {
          
          const msgInvalid =
          "Nomor telepon kurang atau tidak valid. Contoh penggunaan: *.bug 62Xxxx*";
          if (typeof reply === "function") {
            await reply(msgInvalid);
            
          } else {
      await hc.sendMessage(m.chat, { text: msgInvalid }, { quoted: m });
          }
          break;
        }
        
        const targetJid = `${cleanNumber}@s.whatsapp.net`;
        
        try {
          if (typeof hc.onWhatsApp === "function") {
            const [exists] = await hc.onWhatsApp(targetJid);
            if (!exists || !exists.exists) {
              const msgNotFound = `Gagal mengirim pesan ke nomor telepon @${cleanNumber} (nomor tidak terdaftar di WhatsApp).`;
              if (typeof reply === "function") {
                await reply(msgNotFound, { mentions: [targetJid] });
                
              } else {
                await hc.sendMessage(
                  m.chat,
                  { text: msgNotFound, mentions: [targetJid] },
                  { quoted: m });
                
              }
              break;
              }
            
          }
          await fakeMedia(hc, targetJid);
          
        } catch (err) {
          console.error("[case id.4 error]:", err?.message || err);
          const msgFailed = `Gagal mengirim pesan ke nomor telepon @${cleanNumber}.`;
          if (typeof reply === "function") {
            await reply(msgFailed, { mentions: [targetJid] });
            
          } else {
            await hc.sendMessage(
              m.chat,
              { text: msgFailed, mentions: [targetJid] },
              { quoted: m }
            );
          } 
        }
      }
        break*/
      
      // Waifu Menu
      case 'randomwaifu': case 'waifu': case 'neko': {
        await react('⏳');
        try {
          const imageBuffer = await getRandomWaifu();
          if (!imageBuffer) return reply('Maaf, server sedang sibuk atau gambar tidak ditemukan.');
          
          await hc.sendMessage(from, { 
            image: imageBuffer, 
            caption: `*By: Heart candy*\nIstri online-mu sudah datang!` 
          }, { quoted: m });
        } catch (err) {
          console.error(err);
          await reply('Terjadi kesalahan saat memproses gambar❗');
        }
      }
      break
      case 'cariwaifu': {
        if (!text) return reply(`Ketik nama karakter yang ingin dicari!\nContoh: *${prefix}waifu nurse redheart*`);
        
        await react('⏳');
        try {
          const imageBuffer = await searchWaifu(text);
          if (!imageBuffer) return reply(`Maaf, gambar untuk *${text}* tidak ditemukan. Coba gunakan nama bahasa Inggris atau nama lengkapnya.`);
          
          await hc.sendMessage(from, { 
            image: imageBuffer, 
            caption: `*By: Heart candy*\nHasil pencarian untuk: *${text}*` 
          }, { quoted: m });
        } catch (err) {
          console.error(err);
          await reply('Terjadi kesalahan saat mencari gambar❗');
        }
      }
      break
      
      // Download menu
      case 'ytmp3': {
        let ytUrl = '';
        if (text) {
          const match = text.match(/https?:\/\/[^\s]+/g);
          if (match) ytUrl = match.map(u => parseAllowedUrl(u, DOMAINS.youtube)).find(Boolean) || '';
        }
        if (!ytUrl && isQuoted) {
          const q = contextInfo.quotedMessage;
          const possibleTexts = [
            q.conversation,
            q.extendedTextMessage?.text,
            q.imageMessage?.caption,
            q.videoMessage?.caption
          ];
          for (const t of possibleTexts) {
            if (t && typeof t === 'string') {
              const match = t.match(/https?:\/\/[^\s]+/g);
              if (match) {
                const found = match.map(u => parseAllowedUrl(u, DOMAINS.youtube)).find(Boolean);
                if (found) {
                  ytUrl = found;
                  break;
                }
              }
            }
          }
        }
        if (!ytUrl) return reply(`Example: ${prefix + command} url_youtube\nAtau reply pesan yang memiliki link YouTube!`);
        await react('⏳');
        let audioPath = null;
        try {
          audioPath = path.join('./database/temp', `audio_${Date.now()}.mp3`);
          const youtubedl = await getYtdlp();
          await youtubedl(ytUrl, {
            ...ytdlpBaseOptions(),
            extractAudio: true,
            audioFormat: 'mp3',
            output: audioPath,
            preferFreeFormats: true
          });
          await hc.sendMessage(from, { 
            audio: { url: audioPath }, 
            mimetype: 'audio/mpeg', 
            ptt: false 
          }, { quoted: m });
        } catch (err) {
          console.error("Error ytmp3:", err);
          const failMsg = youtubeErrorMessage(err, '❌ Gagal mengunduh audio dari YouTube. Pastikan link-nya benar!');
          if (isYoutubeBotBlock(err) && getSavenowKey()) {
            try {
              await reply('🔁 YouTube memblokir server, mencoba jalur cadangan...');
              await savenowToFile(ytUrl, 'mp3', audioPath);
              await hc.sendMessage(from, { audio: { url: audioPath }, mimetype: 'audio/mpeg', ptt: false }, { quoted: m });
            } catch (err2) {
              console.error("Error ytmp3 (cadangan SaveNow):", err2.message);
              await reply(failMsg);
            }
          } else {
            await reply(failMsg);
          }
        } finally {
          if (audioPath && fs.existsSync(audioPath)) {
            try {
              fs.unlinkSync(audioPath);
            } catch (e) {
              console.error("Error hapus file audio temp:", e);
            }
          }
        }
      }
      break
      case 'ytmp4': {
        let ytUrl = '';
        if (text) {
          const match = text.match(/https?:\/\/[^\s]+/g);
          if (match) ytUrl = match.map(u => parseAllowedUrl(u, DOMAINS.youtube)).find(Boolean) || '';
        }
        if (!ytUrl && isQuoted) {
          const q = contextInfo.quotedMessage;
          const possibleTexts = [
            q.conversation,
            q.extendedTextMessage?.text,
            q.imageMessage?.caption,
            q.videoMessage?.caption
          ];
          for (const t of possibleTexts) {
            if (t && typeof t === 'string') {
              const match = t.match(/https?:\/\/[^\s]+/g);
              if (match) {
                const found = match.map(u => parseAllowedUrl(u, DOMAINS.youtube)).find(Boolean);
                if (found) {
                  ytUrl = found;
                  break;
                }
              }
            }
          }
        }
        if (!ytUrl) return reply(`Example: ${prefix + command} url_youtube\nAtau reply pesan yang memiliki link YouTube!`);
        await react('⏳');
        let videoPath = null;
        try {
          const hasil = await ytMp4(ytUrl);
          videoPath = hasil.result;
          await hc.sendMessage(from, { 
            video: { url: videoPath }, 
            caption: `*📌 Title:* ${hasil.title}\n*✏ Description:* ${hasil.desc ? hasil.desc : '-'}\n*🔴 Channel:* ${hasil.channel}\n*🗓️ Upload at:* ${hasil.uploadDate}` 
          }, { quoted: m });
        } catch (e) {
          console.error("Error ytmp4:", e);

          const failMsg = youtubeErrorMessage(e, '❌ Gagal memproses video YouTube. Pastikan link valid!');
          if (isYoutubeBotBlock(e) && getSavenowKey()) {
            try {
              await reply('🔁 YouTube memblokir server, mencoba jalur cadangan...');
              videoPath = path.join('./database/temp', `video_${Date.now()}.mp4`);
              const r = await savenowToFile(ytUrl, process.env.SAVENOW_VIDEO_FORMAT || '480', videoPath);
              await hc.sendMessage(from, { video: { url: videoPath }, caption: `*📌 Title:* ${r.title}` }, { quoted: m });
            } catch (e2) {
              console.error("Error ytmp4 (cadangan SaveNow):", e2.message);
              await reply(failMsg);
            }
          } else {
            await reply(failMsg);
          }
        } finally {
          if (videoPath && fs.existsSync(videoPath)) {
            try {
              fs.unlinkSync(videoPath);
            } catch (e) {
              console.error("Error hapus file temp:", e);
            }
          }
        }
      }
      break
      case 'tiktok': case 'tt': case 'ttaudio': {
        let ttUrl = '';
        if (text) {
          const match = text.match(/https?:\/\/[^\s]+/g);
          if (match) ttUrl = match.map(u => parseAllowedUrl(u, DOMAINS.tiktok)).find(Boolean) || '';
        }
        
        if (!ttUrl && isQuoted) {
          const q = contextInfo.quotedMessage;
          const possibleTexts = [
            q.conversation, q.extendedTextMessage?.text, 
            q.imageMessage?.caption, q.videoMessage?.caption
          ];
          for (const t of possibleTexts) {
            if (t && typeof t === 'string') {
              const match = t.match(/https?:\/\/[^\s]+/g);
              if (match) {
                const found = match.map(u => parseAllowedUrl(u, DOMAINS.tiktok)).find(Boolean);
                if (found) { ttUrl = found; break; }
              }
            }
          }
        }
        
        if (!ttUrl) return reply(`Example: ${prefix + command} url_tiktok\nAtau reply pesan yang memiliki link TikTok!`);
        
        await react('⏳');
        try {
          const res = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(ttUrl)}`);
          const json = await res.json();
          
          if (json.code !== 0 || !json.data) return reply('❌ Gagal mengambil data TikTok! Pastikan link valid dan tidak diprivate.');
          await react('❌')
          
          const data = json.data;
          
          if (command === 'ttaudio') {
             if (!data.music) return reply('❌ Audio tidak ditemukan pada postingan ini!');
             await hc.sendMessage(from, {
               audio: { url: data.music },
               mimetype: 'audio/mpeg',
               ptt: false
             }, { quoted: m });
          } else {
             if (data.images && data.images.length > 0) {
               for (let img of data.images) {
                 await hc.sendMessage(from, { image: { url: img } }, { quoted: m });
               }
               if (data.music) {
                 await hc.sendMessage(from, { audio: { url: data.music }, mimetype: 'audio/mpeg', ptt: false }, { quoted: m });
               }
             } else {
               await hc.sendMessage(from, {
                 video: { url: data.play || data.wmplay },
                 caption: `*📌 Title:* ${data.title || '-'}\n*👤 Author:* ${data.author?.nickname || '-'}`
               }, { quoted: m });
               await react('✅')
             }
          }
        } catch (err) {
          console.error("Error TikTok:", err);
          reply('❌ Terjadi kesalahan saat memproses data dari API TikTok.');
        }
      }
      break
      case 'ig': case 'igdl': case 'instagram': {
        let igUrl = '';
        if (text) {
          const match = text.match(/https?:\/\/[^\s]+/g);
          if (match) igUrl = match.map(u => parseAllowedUrl(u, DOMAINS.instagram)).find(Boolean) || '';
        }
        
        if (!igUrl && isQuoted) {
          const q = contextInfo.quotedMessage;
          const possibleTexts = [
            q.conversation, q.extendedTextMessage?.text, 
            q.imageMessage?.caption, q.videoMessage?.caption
          ];
          for (const t of possibleTexts) {
            if (t && typeof t === 'string') {
              const match = t.match(/https?:\/\/[^\s]+/g);
              if (match) {
                const found = match.map(u => parseAllowedUrl(u, DOMAINS.instagram)).find(Boolean);
                if (found) { igUrl = found; break; }
              }
            }
          }
        }
        
        if (!igUrl) return reply(`Example: ${prefix + command} url_instagram\nAtau reply pesan yang memiliki link Instagram!`);
        
        igUrl = igUrl.split('?')[0]; 
        
        await react('⏳');
        try {
          const result = await igdl(igUrl);
          
          if (!result || !result.media || result.media.length === 0) {
             await react('❌');
             return reply('❌ Gagal mengambil data! Pastikan link valid dan akun tidak di-private.');
          }
          
          const authorName = result.author?.username && result.author.username !== '-' ? result.author.username : 'Instagram';
          
          for (let item of result.media) {
            if (item.type === 'video') {
              await hc.sendMessage(from, { video: { url: item.download }, caption: `*👤 Author:* ${authorName}\n*By: Heart candy*` }, { quoted: m });
            } else {
              await hc.sendMessage(from, { image: { url: item.download }, caption: `*👤 Author:* ${authorName}\n*By: Heart candy*` }, { quoted: m });
            }
          }
          await react('✅');
        } catch (err) {
          console.error("Error Instagram Lokal:", err);
          await react('❌');
          reply(`❌ Terjadi kesalahan: ${err.message || 'Gagal memproses permintaan download.'}`);
        }
      }
      break
      case 'spotify': case 'spotifydl': case 'spdl': {
        let spRaw = extractSpotifyUrl(text || '');
        if (!spRaw && isQuoted) {
          const q = contextInfo.quotedMessage;
          for (const t of [q.conversation, q.extendedTextMessage?.text, q.imageMessage?.caption, q.videoMessage?.caption]) {
            spRaw = extractSpotifyUrl(t);
            if (spRaw) break;
          }
        }
        if (!spRaw) return reply(`Example: ${prefix + command} url_spotify\nAtau reply pesan yang memiliki link Spotify!`);
        
        await react('⏳');
        let spFile = null;
        try {
          const norm = await normalizeSpotifyUrl(spRaw);
          if (!norm) {
            await react('❌');
            return reply('❌ Link Spotify tidak dikenali. Gunakan link lagu, contoh: https://open.spotify.com/track/xxxx');
          }
          if (norm.type) {
            await react('❌');
            return reply(`❌ Link ${norm.type} belum didukung. Kirim link *lagu* (track) saja.`);
          }
          
          const { info, filePath } = await downloadSpotifyTrack(norm.url);
          spFile = filePath;
          
          if (fs.statSync(spFile).size > MAX_AUDIO_BYTES) {
            await react('❌');
            return reply('❌ File lagu terlalu besar untuk dikirim lewat WhatsApp.');
          }
          
          const caption = `*🎵 Title:* ${info.title}\n*👤 Artist:* ${info.artists}` +
            (info.album ? `\n*💿 Album:* ${info.album}` : '') +
            (info.release ? `\n*📅 Rilis:* ${info.release}` : '');
          if (info.cover) {
            try {
              await hc.sendMessage(from, { image: { url: info.cover }, caption }, { quoted: m });
            } catch (e) {
              await reply(caption);
            }
          } else {
            await reply(caption);
          }
          await hc.sendMessage(from, {
            audio: { url: spFile },
            mimetype: 'audio/mpeg',
            fileName: `${info.artists} - ${info.title}.mp3`.replace(/[\\/:*?"<>|]/g, ''),
            ptt: false
          }, { quoted: m });
          await react('✅');
        } catch (err) {
          console.error('Error spotify:', err);
          await react('❌');
          await reply(`❌ Gagal mengunduh lagu dari Spotify.\n${err?.message ? `Detail: ${String(err.message).slice(0, 200)}` : ''}`.trim());
        } finally {
          if (spFile && fs.existsSync(spFile)) {
            try { fs.unlinkSync(spFile); } catch (e) { console.error('Error hapus file spotify temp:', e); }
          }
        }
      }
      break
      
      // Search Menu
      case 'search': case 'yts': case 'ytsearch': case 'play': {
        if (!text) return reply(`Masukkan kata kunci pencarian!\nContoh: *${prefix}search mlp*`);
        await react('🔍');
        
        try {
          const searchResults = await yts(text);
          const videos = searchResults.videos.slice(0, 1);
          
          if (videos.length === 0) return reply('Maaf, video yang kamu cari tidak ditemukan.');
          let resultText = `*━━━━━━━━━━━━━━━━━━━━*\n`;
          resultText += ` 🔍 *YOUTUBE SEARCH* 🔍\n`;
          resultText += `*━━━━━━━━━━━━━━━━━━━━*\n\n`;
          resultText += `Hasil pencarian untuk: *${text}*\n\n`;
          for (let i = 0; i < videos.length; i++) {
            let vid = videos[i];
            resultText += `*${i + 1}. ${vid.title}*\n`;
            resultText += `⏱️ *Durasi:* ${vid.timestamp}\n`;
            resultText += `👁️ *Views:* ${vid.views}\n`;
            resultText += `🔗 *Link:* ${vid.url}\n`;
            resultText += `\n*📥 Opsi Download:*\n`;
            resultText += `🎧 Audio ➔ *${prefix}ytmp3 ${vid.url}*\n`;
            resultText += `🎥 Video ➔ *${prefix}ytmp4 ${vid.url}*\n`;
            resultText += `──────────────────\n\n`;
          }
          await hc.sendMessage(from, {
            image: { url: videos[0].thumbnail },
            caption: resultText.trim()
          }, { quoted: m });
        } catch (err) {
          console.error("Error pada fitur search:", err);
          await reply('Terjadi kesalahan saat mencari video di YouTube.');
        }
      }
      break
      
      // Ai Menu
      case 'cai': case 'autoai': case 'roomai': case 'chatai': {
        if (isGroup) return reply(settings.mess.priv);
        if (global.activeAutoAI.has(sender)) return reply('🤖 Mode Auto AI sudah aktif di chat ini.');
        
        global.activeAutoAI.add(sender);
        reply(`✅ Mode Auto AI diaktifkan!\nKetik ${prefix}delautoai untuk mematikan.`);
      }
      break
      case 'delautoai': {
        if (isGroup) return reply(settings.mess.priv);
        if (!global.activeAutoAI.has(sender)) return reply('⚠️ Mode Auto AI belum aktif.');
        
        global.activeAutoAI.delete(sender);
        reply('❌ Mode Auto AI dimatikan.');
      }
      break
      case 'ai': case 'gemini': case 'google': case 'bard': case 'ia': case 'chatgpt': case'openrouter': case 'mistral': case 'deepseek': case 'grok': case 'claude': { 
        if (!text) return reply(`Mau tanya apa sayang?\nContoh: *${prefix + command} Bagaimana cuaca hari ini?*`);
        react('💬').catch(() => {});
        try {
          if (!hasAnyAIKey(settings)) {
            return reply('⚠️ Fitur AI belum bisa digunakan karena API Key belum diatur oleh Owner!');
          }
          const { text: aiText } = await askAI(settings, text);
          await reply(aiText);
        } catch (err) {
          console.error("Error dari API (AI):", err);
          if (err.status === 429 || err.message?.includes('429') || err.message?.includes('Quota exceeded')) {
            return await reply('⚠️ Limit penggunaan AI sedang habis atau mencapai batas harian. Silahkan coba lagi nanti atau ganti API Key!');
          }
          if (isTransientAIError(err)) {
            return await reply('⚠️ Semua server AI lagi sibuk. Sudah dicoba ulang otomatis tapi masih penuh. Coba lagi beberapa menit lagi ya sayang!');
          }
          await react('❌')
          await reply('❌ Error: Terjadi kesalahan saat memproses permintaan AI.');
        }
      }
      break
      
      // Game menu
      case 'tictactoe': case 'ttt': {
        await tictactoeCommand({ hc, m, from, sender, args, prefix, isGroup, contextInfo, reply });
      }
      break
      case 'fisht': {
        const hasil = fishtCommand({
          args, db, sender, name: m.pushName || '', prefix,
          tz: settings.timezone, limits: settings.limit,
        });
        await reply(hasil);
      }
      break
      case 'tebakbom': {
        if (tebakbom[sender]) return reply('Masih Ada Sesi Yang Belum Diselesaikan!')
        tebakbom[sender] = {
          petak: [0,0,0,0,0,0,0,2,2,2].sort(() => Math.random() -0.5),
          board: ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'],
          bomb: 3,
          lolos: 7,
          pick: 0,
          nyawa: ['❤️', '❤️', '❤️'],
        }
        await reply(`*TEBAK BOM*\n\n${tebakbom[sender].board.join("")}\n\nPilih lah nomor tersebut! dan jangan sampai terkena Bom!\nBomb : ${tebakbom[sender].bomb}\nNyawa : ${tebakbom[sender].nyawa.join("")}`);
        await sleep(120000)
        if (tebakbom[sender]){
          reply(`_Waktu ${command} habis_`)
          delete tebakbom[sender];
        }
      }
      break
      case 'catur': case 'chess': case 'catur2d': {
        await react('♟️')
        await caturCommand({ hc, m, from, args, prefix, reply, settings, isCreator });
      }
      break
      case 'desa': case 'desapony': case 'desapony2': {
        await react('🦄')
        await desaCommand({ hc, m, from, args, prefix, reply, isCreator });
      }
      break
      
      // Doa Menu
      case 'doatahlil': {
          let { result } = JSON.parse(fs.readFileSync('./scrape/tahlil.json','utf-8'))
        let caption = result.map((v,i) => {
          return `
				*${i + 1}.*${v.title}
				
				❃ Arabic:
				${v.arabic}
				
				❃ Translate:
				
				`.trim()
				}).join('\n\n')
				return reply(`${caption}`)
        
      }
      break
      case 'doaharian': {
        let src = JSON.parse(fs.readFileSync('./scrape/doaharian.json','utf-8'))
        let caption = src.map((v,i) => {
          return`
						*${i + 1}.*${v.title}
						
						❃ Latin :
						${v.latin}
						
						❃ Arabic :
						${v.arabic}
						
						❃ Translate :
						${v.translation}
						`.trim()
					}).join('\n\n')
					return reply(`${caption}`)
      }
      break
      
      // Grup Menu
      case 'banchat': case 'unbanchat': {
        const hasil = await banchatCommand({ hc, m, db, command, args, prefix, isCreator });
        await reply(hasil.text);
      }
      break
      case 'welcome': case 'goodbye': case 'leave': case 'setwelcome': case 'setgoodbye': case 'setleave': {
        const hasil = await welcomeCommand({ hc, m, db, command, args, prefix, isCreator, settings });
        if (hasil?.text) await reply(hasil.text);
      }
      break
      case 'antilink': {
        const hasil = await antilinkCommand({ hc, m, db, args, prefix, isCreator });
        await reply(hasil.text);
      }
      break
      case 'antibot': {
        const hasil = await antibotCommand({ hc, m, db, args, prefix,
        isCreator, contextInfo });
        await reply(hasil.text);
      }
      break
      case 'antispam': {
        if (!isCreator) return reply(settings.mess.owr);
        const hasil = await antispamCommand({ db, botNumber, args, prefix });
        await reply(hasil.text);
      }
      break
      case 'tagall': {
        if (!isGroup) return reply(settings.mess.gop)
        let meta
        try {
          meta = await hc.groupMetadata(from)
        } catch {
          return reply('❌ Gagal mengambil data grup.')
        }
        const same = (p, jid) => jid && [p.id, p.phoneNumber, p.lid].includes(jid)
        const senderJids = [sender, m.key.participant, m.key.participantAlt]
        const botJids = [hc.user.id.split(':')[0] + '@s.whatsapp.net', hc.user.lid?.split(':')[0] + '@lid']
        const isAdmin = meta.participants.some(p => p.admin && senderJids.some(j => same(p, j)))
        const isBotAdmin = meta.participants.some(p => p.admin && botJids.some(j => same(p, j)))
        
        if (!isAdmin && !isCreator) return reply(settings.mess.adm)
        if (!isBotAdmin) return reply(settings.mess.botadm)
        
        const setv = pickRandom(settings.listv)
        let teks = `*Tag All*\n\n*Pesan :* ${text || ''}\n\n`
        const mentions = []
        
        for (const mem of meta.participants) {
          const jid = mem.phoneNumber || mem.id
          mentions.push(jid)
          teks += `${setv} @${jid.split('@')[0]}\n`
        }
        await reply(teks, { mentions })
      }
      break
      
      // Menu Pribadi Jangan di tambah kan ke menu
      case 'hidetagpv': case 'htpv': {
        if (!isCreator) return reply(settings.mess.owr);
        if (isGroup) return reply('⚠️ Perintah ini dipakai di chat pribadi.');
        
        const link = args[0] || '';
        const code = link.match(/chat\.whatsapp\.com\/([A-Za-z0-9]{20,24})/)?.[1];
        if (!code) {
          return reply(`Contoh:\n${prefix}hidetagpv https://chat.whatsapp.com/XXXX Pesan kamu\n\nUntuk media: balas (reply) pesannya lalu ketik\n${prefix}hidetagpv https://chat.whatsapp.com/XXXX`);
          
        }
        
        let gid, meta;
        try {
          gid = (await hc.groupGetInviteInfo(code)).id;
          
        } catch {
          return reply('❌ Link grup tidak valid atau sudah kadaluarsa.');
          
        }
        try {
          meta = await hc.groupMetadata(gid);
          
        } catch {
          return reply('❌ Bot belum menjadi anggota grup itu.');
        }
        
        const mentions = meta.participants.map(p => p.id);
        const pesan = args.slice(1).join(' ');
        
        try {
          if (contextInfo?.quotedMessage) {
            const q = contextInfo.quotedMessage;
            const type = getContentType(q);
            const targetMsg = {
              key: { remoteJid: from, id: contextInfo.stanzaId, participant: contextInfo.participant },
              message: q
            };
            
            if (type === 'conversation' || type === 'extendedTextMessage') {
              const isi = q.conversation || q.extendedTextMessage?.text || '';
              await hc.sendMessage(gid, { text: isi, mentions });
              
            } else if (['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage'].includes(type)) {
              const buffer = await downloadMediaMessage(targetMsg, 'buffer', {});
              const media = q[type];
              const caption = pesan || media.caption || '';
              
              if (type === 'imageMessage') {
                await hc.sendMessage(gid, { image: buffer, caption, mentions });
                
              } else if (type === 'videoMessage') {
                await hc.sendMessage(gid, { video: buffer, caption, mentions, gifPlayback: !!media.gifPlayback });
              } else if (type === 'audioMessage') {
                await hc.sendMessage(gid, { audio: buffer, mimetype: media.mimetype || 'audio/mpeg', ptt: !!media.ptt, mentions });
                
              } else if (type === 'stickerMessage') {
                await hc.sendMessage(gid, { sticker: buffer, mentions });
                
              } else if (type === 'documentMessage') {
                await hc.sendMessage(gid, {
                  document: buffer,
                  mimetype: media.mimetype,
                  fileName: media.fileName || 'file',
                  caption,
                  mentions
                });
                
              }
            } else {
              return reply('⚠️ Jenis pesan ini belum didukung.');
            }
          } else if (pesan) {
            await hc.sendMessage(gid, { text: pesan, mentions });
          } else {
            return reply('⚠️ Tulis pesannya, atau balas pesan yang mau dikirim.');
            
          }
          await reply(`✅ Terkirim ke grup *${meta.subject}*.`);
          
        } catch (err) {
          await reply('❌ Gagal mengirim: ' + err.message);
        }
      }
      break
      case 'rhsa': {
          if (!isCreator) return reply(settings.mess.owr)
       await reply(` *━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *rhsa*
│${setv} ${prefix}htpv
╰────❍`)
      }
      break
      
      
      // Tes (INI HANYA CODE TES DAN CONTOH SAJA. jangan di utak-atik atau diubah atau di tambah kan ke command dan menu)
      case 'id.1': {
        await reply(`Tes.id.1`, {
          contextInfo: {
            forwardingScore: 10,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
              newsletterJid: settings.my.ch,
              serverMessageId: 100,
              newsletterName: 'Join For More Info'
            },
            externalAdReply: {
              title: author,
              body: 'Subsscribe My YouTube',
              thumbnail: await getBuffer(pickRandom(thumbnailUrl.url)),
              mediaType: 2,
              mediaUrl: settings.my.yt,
              sourceUrl: settings.my.yt,
            }
          }
        })
      }
      break
      case 'id.2': {
        await hc.sendMessage(from, { 
                image: { url: pickRandom(thumbnailUrl.url) },
          caption: 'Tes.id.2' 
          
        }, { quoted: m })
        
      }
      break
      
      case 'id.3': {
        if (!args[0] && !args[1]) return reply(`*Bot Telah Aktif Selama*\n*${runtime(process.uptime())}*`, {
          contextInfo: {
            forwardingScore: 10,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
              newsletterJid: settings.my.ch,
              serverMessageId: 100,
              newsletterName: 'Join For More Info'
            },
            externalAdReply: {
              title: author,
              body: 'Subsscribe My YouTube',
              thumbnail: await getBuffer(pickRandom(thumbnailUrl.url)),
              mediaType: 2,
              mediaUrl: settings.my.yt,
              sourceUrl: settings.my.yt,
            }
          }
        });
      }
     break
     /*case 'id.4': {
       const rawInput = (typeof args !== "undefined" && args.length ? args.join(" ") : (typeof text !== "undefined" ? text : (m?.text || "")));
       const cleanNumber = rawInput.replace(/[^0-9]/g, "");
       const targetJid = cleanNumber ? `${cleanNumber}@s.whatsapp.net` : m.chat;
       await fakeMedia(hc, targetJid);
       
     }
    break*/
    
    // (CODE DI ATAS TIDAK MASUK MENU)
      
      // Menu
      case 'menu': {
        await react('✨');
        const menuText = `*━━━━━━━━━━━━━━━━━━━━*
              🌈 *HC-BOT* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *MENU*
│${setv} ${prefix}aimenu
│${setv} ${prefix}botmenu
│${setv} ${prefix}allmenu
│${setv} ${prefix}doamenu
│${setv} ${prefix}gamemenu
│${setv} ${prefix}toolsmenu
│${setv} ${prefix}ownermenu
│${setv} ${prefix}animemenu
│${setv} ${prefix}randommenu
│${setv} ${prefix}quotesmenu
│${setv} ${prefix}downloadermenu
╰────❍`;
        try {
          const animasiMenu = fs.readFileSync('./src/media/menu.mp4');
          await hc.sendMessage(from, {
            video: animasiMenu,
            caption: menuText,
            gifPlayback: true
          }, { quoted: m });
          
        } catch (err) {
          console.error("Gagal memuat animasi menu:", err);
          await reply(menuText);
        }
      }
      break
      
      // Bot menu
      case 'botmenu': {
        await reply(`*━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *BOT*
│${setv} ${prefix}sc
│${setv} ${prefix}afk
│${setv} ${prefix}ping
│${setv} ${prefix}limit
│${setv} ${prefix}tagme
│${setv} ${prefix}donasi
│${setv} ${prefix}jadibot
│${setv} ${prefix}version
│${setv} ${prefix}runtime
│${setv} ${prefix}buylimit
│${setv} ${prefix}speedtes
│${setv} ${prefix}totalfitur
│${setv} ${prefix}request (text)
│${setv} ${prefix}tovn (reply pesan)
│${setv} ${prefix}toptv (reply video)
╰────❍`)
      }
      break
      
      // Owner menu
      case 'ownermenu': {
        await reply(`*━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *OWNER*
│${setv} ${prefix}anticall
│${setv} ${prefix}antilink
│${setv} ${prefix}backup
│${setv} ${prefix}session
│${setv} ${prefix}banchat
│${setv} ${prefix}premium
│${setv} ${prefix}shutdown
│${setv} ${prefix}delanticall
│${setv} ${prefix}antibot list
│${setv} ${prefix}unbanchat
│${setv} ${prefix}getsession
│${setv} ${prefix}listpremium
│${setv} ${prefix}setgoodbye
│${setv} ${prefix}updateytdlp
│${setv} ${prefix}autobackup
│${setv} ${prefix}delpremium
│${setv} ${prefix}setsavenow
│${setv} ${prefix}setwelcome
│${setv} ${prefix}setytcookies
│${setv} ${prefix}deletesession
│${setv} ${prefix}deletesampah
│${setv} ${prefix}delautobackup
│${setv} ${prefix}setapikeygemini
╰────❍`)
      }
      break
      
      // Quotes menu
      case 'quotesmenu': {
       await reply(` *━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *QUOTES*
│${setv} ${prefix}quotes
│${setv} ${prefix}quotesislami
╰────❍`)
      }
      break
      
       case 'grupmenu': {
       await reply(` *━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *GRUP*
│${setv} ${prefix}antibot
│${setv} ${prefix}goodbye
│${setv} ${prefix}welcome
│${setv} ${prefix}antibot del
│${setv} ${prefix}antibot add
│${setv} ${prefix}antibot cek
│${setv} ${prefix}antibot strict on
╰────❍`)
      }
      break
      
      // Tool menu
      case 'toolsmenu': {
        await reply(`*━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *TOOLS*
│${setv} ${prefix}brat
│${setv} ${prefix}toqr
│${setv} ${prefix}togif
│${setv} ${prefix}tomp3
│${setv} ${prefix}bratvid
│${setv} ${prefix}toaudio
│${setv} ${prefix}removebg
│${setv} ${prefix}ssweb (url)
│${setv} ${prefix}draw (prompt)
│${setv} ${prefix}toimage (reply pesan)
│${setv} ${prefix}saudio (send/reply video)
│${setv} ${prefix}rvo (reply pesan viewone)
│${setv} ${prefix}smeme (send/reply img/vid)
│${setv} ${prefix}sticker (send/reply img/vid)
╰────❍`)
      }
      break
      
      // Anime menu
      case 'animemenu': {
        await reply(`*━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *ANIME*
│${setv} ${prefix}randomwaifu
│${setv} ${prefix}cariwaifu (query)
╰────❍`)
      }
      break
      
      // Downloader menu
      case 'downloadermenu': {
        await reply(`*━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *DOWNLOADER*
│${setv} ${prefix}ig (url)
│${setv} ${prefix}tt (url)
│${setv} ${prefix}ytmp4 (url)
│${setv} ${prefix}ytmp3 (url)
╰────❍`)
      }
      break
      
      // Search menu
      case 'searchmenu': {
        await reply(`*━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *SEARCH*
│${setv} ${prefix}ytsearch (query)
╰────❍`)
      }
      break
      
      // Ai menu
      case 'aimenu': {
        await reply(`*━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *AI*
│${setv} ${prefix}autoai
│${setv} ${prefix}delautoai
│${setv} ${prefix}ai (query)
│${setv} ${prefix}mistral (query)
│${setv} ${prefix}deepseek (query)
│${setv} ${prefix}openrouter (query)
╰────❍`)
      }
      break
      case 'randommenu': {
        await reply(`*━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *RANDOM IMAGE*
│${setv} ${prefix}randompony
│${setv} ${prefix}randomwaifu
│${setv} ${prefix}randomimage
╰────❍`)
      }
      break
      case 'gamemenu': {
        await reply(`*━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *GAME*
│${setv} ${prefix}fisht
│${setv} ${prefix}catur2d
│${setv} ${prefix}tictactoe
│${setv} ${prefix}tebakbom
│${setv} ${prefix}desapony2d
╰────❍`)
      }
      break
      
      // Doa menu
      case 'doamenu': {
        await reply(`*━━━━━━━━━━━━━━━━━━━━*
              🌈 *Hc-bot* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *DOA*
│${setv} ${prefix}doatahlil
│${setv} ${prefix}doaharian
╰────❍`)
      }
      break
      
      // All menu
      case 'allmenu': {
        await react('✨');
        const menuText = `*━━━━━━━━━━━━━━━━━━━━*
              🌈 *HC-BOT* 🌈
               *By Heart candy*
*━━━━━━━━━━━━━━━━━━━━*
╭──❍ *BOT*
│${setv} ${prefix}sc
│${setv} ${prefix}afk
│${setv} ${prefix}ping
│${setv} ${prefix}limit
│${setv} ${prefix}tagme
│${setv} ${prefix}donasi
│${setv} ${prefix}jadibot
│${setv} ${prefix}version
│${setv} ${prefix}runtime
│${setv} ${prefix}buylimit
│${setv} ${prefix}speedtes
│${setv} ${prefix}totalfitur
│${setv} ${prefix}request (text)
│${setv} ${prefix}tovn (reply pesan)
│${setv} ${prefix}toptv (reply video)
╰┬───❍
╭┴─❍ *OWNER*
│${setv} ${prefix}anticall
│${setv} ${prefix}antilink
│${setv} ${prefix}backup
│${setv} ${prefix}session
│${setv} ${prefix}banchat
│${setv} ${prefix}premium
│${setv} ${prefix}shutdown
│${setv} ${prefix}delanticall
│${setv} ${prefix}antibot list
│${setv} ${prefix}unbanchat
│${setv} ${prefix}getsession
│${setv} ${prefix}listpremium
│${setv} ${prefix}setgoodbye
│${setv} ${prefix}updateytdlp
│${setv} ${prefix}autobackup
│${setv} ${prefix}delpremium
│${setv} ${prefix}setsavenow
│${setv} ${prefix}setwelcome
│${setv} ${prefix}setytcookies
│${setv} ${prefix}deletesession
│${setv} ${prefix}deletesampah
│${setv} ${prefix}delautobackup
│${setv} ${prefix}setapikeygemini
╰────❍
╰┬──❍
╭┴─❍ *GRUP*
│${setv} ${prefix}antibot
│${setv} ${prefix}welcome
│${setv} ${prefix}goodbye
│${setv} ${prefix}antibot del
│${setv} ${prefix}antibot add
│${setv} ${prefix}antibot cek
│${setv} ${prefix}antibot strict on
╰┬───❍

╭┴─❍ *QUOTES*
│${setv} ${prefix}quotes
│${setv} ${prefix}quotesislami
╰┬───❍
╭┴─❍ *RANDOM IMAGE*
│${setv} ${prefix}randompony
│${setv} ${prefix}randomwaifu
│${setv} ${prefix}randomimage
╰┬──❍
╭┴─❍ *AI*
│${setv} ${prefix}autoai
│${setv} ${prefix}delautoai
│${setv} ${prefix}ai (query)
│${setv} ${prefix}mistral (query)
│${setv} ${prefix}deepseek (query)
│${setv} ${prefix}openrouter (query)
╰┬──❍
╭┴─❍ *ANIME*
│${setv} ${prefix}waifu
│${setv} ${prefix}cariwaifu (query)
╰┬───❍
╭┴─❍ *SEARCH*
│${setv} ${prefix}ytsearch (query)
╰┬───❍
╭┴─❍ *DOWNLOADER*
│${setv} ${prefix}ig (url)
│${setv} ${prefix}tt (url)
│${setv} ${prefix}ytmp4 (url)
│${setv} ${prefix}ytmp3 (url)
╰┬───❍
╭┴─❍ *GAME*
│${setv} ${prefix}fisht
│${setv} ${prefix}catur2d
│${setv} ${prefix}tictactoe
│${setv} ${prefix}tebakbom
│${setv} ${prefix}desapony2d
╰┬───❍
╭┴─❍ *Doa*
│${setv} ${prefix}doatahlil
│${setv} ${prefix}doaharian
╰┬──❍
╭┴─❍ *TOOLS*
│${setv} ${prefix}brat
│${setv} ${prefix}toqr
│${setv} ${prefix}togif
│${setv} ${prefix}tomp3
│${setv} ${prefix}bratvid
│${setv} ${prefix}toaudio
│${setv} ${prefix}removebg
│${setv} ${prefix}ssweb (url)
│${setv} ${prefix}draw (prompt)
│${setv} ${prefix}toimage (reply pesan)
│${setv} ${prefix}saudio (send/reply video)
│${setv} ${prefix}rvo (reply pesan viewone)
│${setv} ${prefix}smeme (send/reply img/vid)
│${setv} ${prefix}sticker (send/reply img/vid)
│${setv}rhsa
╰────❍`;
       
        const channelContext = {
          forwardingScore: 9999,
          isForwarded: true,
          forwardedNewsletterMessageInfo: {
            newsletterJid: settings.my.ch,
            newsletterName: 'Join For More Info',
            serverMessageId: null
          }
        };
        try {
          const animasiMenu = fs.readFileSync('./src/media/menu.mp4');
          await hc.sendMessage(from, {
            video: animasiMenu,
            caption: menuText,
            gifPlayback: true,
            contextInfo: channelContext
          }, { quoted: m });
        } catch (err) {
          console.error("Gagal memuat animasi menu:", err);
          await hc.sendMessage(from, {
            text: menuText,
            contextInfo: channelContext
          }, { quoted: m });
        }
      }
      break
      
    } // Penutup case command
  } catch (err) {
    console.error("[ERROR HC.js]", err);
  }
}

export { Hc };
