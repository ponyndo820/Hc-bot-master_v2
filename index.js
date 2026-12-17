/*
   * index.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
import fs from 'fs';
import os from 'os';
import path from 'path';
import pino from 'pino';
import chalk from 'chalk';
import readline from 'readline';
import qrcode from 'qrcode-terminal';
import makeWaSocket, { useMultiFileAuthState, fetchLatestBaileysVersion, makeCacheableSignalKeyStore, Browsers, DisconnectReason, downloadMediaMessage } from '@whiskeysockets/baileys';

import { Hc } from './Hc.js';
import settings from './settings.js';
import { server, PORT } from './src/server.js';
import { bindViewOnce } from './lib/viewonce.js';
import { restoreJadibots } from './lib/jadibot.js';
import { registerAnticall } from './lib/anticall.js';
import { initAutoBackup } from './lib/maintenance.js';
import { handleGroupParticipants } from './lib/welcome.js';
import { dataBase, cmdDel, checkStatus } from './src/database.js';
import { printMessageLog, assertInstalled } from './lib/function.js';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (text) => new Promise((resolve) => rl.question(text, resolve));
const simpleStore = {
  messages: {},
  bind(ev) {
    ev.on('messages.upsert', ({ messages }) => {
      for (const msg of messages) {
        const jid = msg.key.remoteJid;
        if (!this.messages[jid]) {
          this.messages[jid] = { array: [] };
        }
        const chatStore = this.messages[jid];
        if (!chatStore.array.some(m => m.key.id === msg.key.id)) {
          chatStore.array.push(msg);
          if (chatStore.array.length > 100) chatStore.array.shift();
        }
      }
    });
  }
};

const store = simpleStore;
global.store = store;

function displaySystemInfo() {
  assertInstalled(process.platform === 'win32' ? 'where ffmpeg' : 'command -v ffmpeg', 'FFmpeg', 0);
  
    console.log(chalk.red.bold(`
    ██╗  ██╗ ██████╗          ██████╗  ██████╗ ████████╗
    ██║  ██║██╔════╝          ██╔══██╗██╔═══██╗╚══██╔══╝
    ███████║██║     ████████╗ ██████╔╝██║   ██║   ██║   
    ██╔══██║██║     ╚═══════╝ ██╔══██╗██║   ██║   ██║   
    ██║  ██║╚██████╗          ██████╔╝╚██████╔╝   ██║   
    ╚═╝  ╚═╝ ╚═════╝          ╚═════╝  ╚═════╝    ╚═╝   
    ┌──────────────────────────────────────────────────┐
    │                  By Heart candy                  │
    └──────────────────────────────────────────────────┘
    `));
    console.log(chalk.greenBright('✅  Semua dependensi eksternal terpenuhi'));
    
    const MiB = (b) => (b / 1024 / 1024).toFixed(0);
    const baca = (file) => { try { return JSON.parse(fs.readFileSync(new URL(file, import.meta.url), 'utf8')); } catch { return {}; } };
    const user = (() => { try { return os.userInfo().username; } catch { return process.env.USER || process.env.USERNAME || 'unknown'; } })();
    const batasRam = (() => {
        for (const f of ['/sys/fs/cgroup/memory.max', '/sys/fs/cgroup/memory/memory.limit_in_bytes']) {
            try { const v = Number(fs.readFileSync(f, 'utf8').trim()); if (v > 0 && v < os.totalmem()) return v; } catch {}
        }
        return null;
    })();
    const print = (label, value) => console.log(chalk.red.bold('║ ') + chalk.cyan(label.padEnd(15)) + value);
    console.log(chalk.red.bold(`╔═════[${chalk.cyan(user)}@${chalk.cyan(os.hostname())}]═════`));
    print('OS', `${os.platform()} ${os.release()} ${os.arch()}`);
    print('Uptime', `${Math.floor(os.uptime() / 3600)} h ${Math.floor((os.uptime() % 3600) / 60)} m`);
    print('Shell', process.env.SHELL || process.env.COMSPEC || 'unknown');
    print('CPU', os.cpus()[0]?.model.trim() || 'unknown');
    print('Memory', `${MiB(os.freemem())} MiB / ${MiB(os.totalmem())} MiB`);
    print('Bot RSS', `${MiB(process.memoryUsage().rss)} MiB` + (batasRam ? ` (batas container ${MiB(batasRam)} MiB)` : ''));
    print('Script version', `v${baca('./package.json').version || '?'}`);
    print('Node.js', process.version);
    print('Baileys', `v${baca('./node_modules/@whiskeysockets/baileys/package.json').version || '?'}`);
    print('Date & Time', new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta', hour12: false }));
    console.log(chalk.red.bold('╚' + '═'.repeat(30)));
}

async function startHcbot() {
  const dbConnector = dataBase(settings.tempatDB || 'database.json');
  const { state, saveCreds } = await useMultiFileAuthState(process.env.SESSION_DIR || 'sessions');
  const { version } = await fetchLatestBaileysVersion();

  try {
    const loadData = await dbConnector.read();
    if (!loadData || Object.keys(loadData).length === 0) {
      global.db = {
        hit: {},
        set: {},
        cmd: {},
        game: {},
        store: {},
        users: {},
        groups: {},
        database: {},
        sewa: [],
        premium: [],
        ...(loadData || {}),
      };
      await dbConnector.write(global.db);
    } else {
      global.db = loadData;
    }
    
    global.loadMessage = function (remotejid, id) {
      const messages = store.messages?.[remotejid]?.array;
      if (!messages) return null;
      return messages.find(msg => msg?.key?.id === id) || null;
    };
    
    if (!global._dbInterval) {
      global._dbInterval = setInterval(async () => {
        if (global.db) await dbConnector.write(global.db);
      }, 30 * 1000);
    }
  } catch (e) {
    console.log(e);
    process.exit(1);
  }
  
  let BrowsersId = ['Mac OS', 'Chrome', '10.15.7'];
  const sudahPairing = !!state.creds.registered;
  const modeAktif = sudahPairing ? settings.browserMode : 'web';
  if (!sudahPairing) {
    console.log(chalk.yellow('[SYSTEM] Belum pairing, identitas perangkat: web'));
  }
  if (modeAktif === 'android') {
    if (typeof Browsers?.android === 'function') {
      BrowsersId = Browsers.android('13');
      console.log(chalk.red('[VO] Identitas perangkat: Android companion (eksperimental)'));
    } else {
      console.log(chalk.red('[VO] Browsers.android tidak ada di versi Baileys ini, memakai identitas web. Update: npm i @whiskeysockets/baileys#7.0.0-rc14'));
    }
  }
  const hcOptions = {
    version,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: !settings.pairing_code,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' }))
    },
    browser: BrowsersId,
    generateHighQualityLinkPreview: true
  };
  
  const hc = makeWaSocket.default ? makeWaSocket.default(hcOptions) : makeWaSocket(hcOptions);
  
  store.bind(hc.ev);
  
  bindViewOnce(hc, {
     download: downloadMediaMessage,
     enabled: settings.ViewOnceCapture !== false,
     ttHours: settings.ViewOnceTTLHours || 6,
  })

  let nomorPairing = null;
  if (!hc.authState.creds.registered) {
    if (settings.pairing_code) {
      let phoneNumber = process.env.PHONE_NUMBER;
      if (!phoneNumber) {
        phoneNumber = await question(chalk.magenta('Masukin nomor bot Kamu disini ya sayang (contoh: 628xxx): '));
      }
      
      nomorPairing = phoneNumber.replace(/[^0-9]/g, '');
    } else {
      console.log(chalk.yellowBright('[SYSTEM] Mode QR Code aktif. silahkan scan QR Code yang muncul di terminal.'));
    }
  }
  hc.ev.on('creds.update', saveCreds);
  hc.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
        if (qr && nomorPairing && !hc.authState.creds.registered && !hc._kodeDiminta) {
      hc._kodeDiminta = true;
      hc.requestPairingCode(nomorPairing)
        .then((code) => console.log(chalk.green.bold(`\n|============================|\n[INI CODE PAIRING KAMU SAYANG]: ${code}\n|============================|\n`)))
        .catch((e) => console.log(chalk.red('[SYSTEM] Gagal meminta kode pairing:'), e.message));
    }
    if (qr && !settings.pairing_code) {
      console.log(chalk.yellow('[SYSTEM] Memuat QR Code, silahkan scan...'));
      qrcode.generate(qr, { small: true });
    }
    
    if (connection === 'close') {
      const reason = lastDisconnect?.error?.output?.statusCode
      const hapusSesi = () => fs.rmSync(process.env.SESSION_DIR || './sessions', { recursive: true, force: true })
      const sambungUlang = () => setTimeout(startHcbot, 3000)
      if (reason === DisconnectReason.connectionLost || reason === DisconnectReason.timedOut) {
        console.log(chalk.yellowBright('[SYSTEM] Koneksi Terputus / Waktu Habis, Mencoba Menyambung Kembali...'));
        sambungUlang();
      } else if (reason === DisconnectReason.connectionClosed) {
        console.log(chalk.yellowBright('[SYSTEM] Koneksi terputus, Mencoba menyambungkan kembali...'));
        sambungUlang();
      } else if (reason === DisconnectReason.restartRequired) {
        console.log(chalk.yellowBright('[SYSTEM] Restart Diperlukan...'));
        startHcbot();
      } else if (reason === DisconnectReason.badSession) {
        console.log(chalk.yellowBright('[SYSTEM] Sesi bermasalah, hapus sesi dan pindai lagi...'));
        hapusSesi()
        process.exit(1)
      } else if (reason === DisconnectReason.connectionReplaced) {
        console.log(chalk.yellowBright('[SYSTEM] Session dipakai di tempat lain, tutup session yang lain dulu...'));
        process.exit(0)
      } else if (reason === DisconnectReason.loggedOut) {
        console.log(chalk.yellowBright('[SYSTEM] Pindai lagi dan jalankan...'));
        hapusSesi()
        process.exit(0)
      } else if (reason === DisconnectReason.forbidden) {
        console.log(chalk.yellowBright('[SYSTEM] Koneksi gagal, pindai lagi dan jalankan...'));
        hapusSesi()
        process.exit(1)
      } else if (reason === DisconnectReason.multideviceMismatch) {
        console.log(chalk.yellowBright('[SYSTEM] Pindai lagi...'))
        hapusSesi()
        process.exit(0)
      } else {
        console.log(chalk.yellowBright(`[SYSTEM] Penyebab Pemutusan Koneksi Tidak Diketahui : ${reason} | ${connection}, Berusaha untuk Terhubung Kembali...`));
        sambungUlang();
      }
    } else if (connection === 'open') {
      console.log(chalk.green.bold(`[SYSTEM] ${settings.botName} Berhasil Terhubung!`));
      if (!global._jadibotRestored) {
        global._jadibotRestored = true;
        restoreJadibots({ Hc, getDb: () => global.db }).catch(console.log);
      }
      
      global.hcMain = hc;
      global.dbConnector = dbConnector;
      
      initAutoBackup({
        getHc: () => global.hcMain,
        getDb: () => global.db,
        getOwnerJid: () => settings.ownerNumber[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net',
      });
      
      if (!global._resetInterval) {
        const resetLimit = async () => {
          try {
            const nowMs = Date.now();
            for (const u of Object.values(global.db?.users || {})) {
              if (u && typeof u === 'object' && u.premiumUntil && u.premiumUntil <= nowMs) {
                u.premium = false;
                delete u.premiumUntil;
              }
            }
            const tz = settings.timezone || 'Asia/Jakarta';
            const today = new Date(new Date().toLocaleString('en-US', { timeZone: tz })).toDateString();
            if (!global.db || global.db.lastLimitReset === today) return;
            const users = global.db.users || {};
            for (const id of Object.keys(users)) {
              const u = users[id];
              if (!u || typeof u !== 'object') continue;
              if (u.vip) continue;
              u.limit = u.premium ? settings.limit.premium : settings.limit.free;
            }
            global.db.lastLimitReset = today;
            console.log(chalk.green('[SYSTEM] Limit harian semua user telah di-reset!'));
            await global.dbConnector.write(global.db);
          } catch (e) {
            console.log(chalk.red('[SYSTEM] Reset limit gagal:'), e.message);
          }
        };
        resetLimit();
        global._resetInterval = setInterval(resetLimit, 60 * 1000);
      }
    }
  });
  
  registerAnticall(hc);

  hc.ev.on('messages.upsert', async (chatUpdate) => {
    try {
      const m = chatUpdate.messages[0];
      if (!m.message) return;
      
      m.chat = m.key.remoteJid;
      m.isGroup = m.chat.endsWith('@g.us');
      m.sender = m.key.fromMe
        ? (hc.user.id.split(':')[0] + '@s.whatsapp.net')
        : (m.key.participant || m.key.remoteJid);
      
      await printMessageLog(hc, m);
      const _s = JSON.stringify(m.message, (k, v) =>
      ArrayBuffer.isView(v) || v?.type === 'Buffer' ? 'bytes': typeof v === 'string' && v.length > 40 ? v.slice(0, 40) + '…' : v);
      if (/viewOnce/i.test(_s) || /-1$/.test(m.key.id)) console.log('[RAW]', m.key.id, _s.slice(0, 1500));
      await Hc(hc, m, global.db);
      await dbConnector.write(global.db);
    } catch (err) {
      console.log(chalk.red("[SYSTEM ERROR]", err));
    }
  });

  // Sambutan anggota baru / anggota keluar grup
  hc.ev.on('group-participants.update', (update) => {
    handleGroupParticipants(hc, update, global.db, settings)
      .catch((e) => console.log(chalk.red('[WELCOME ERROR]'), e.message));
  });
}

displaySystemInfo();
startHcbot();

server.on('error', (e) => console.log(chalk.yellow(`[SERVER] Tidak bisa listen di port ${PORT}: ${e.message}`)));
server.listen(PORT, () => console.log(chalk.green(`[SERVER] App listened on port ${PORT}`)));