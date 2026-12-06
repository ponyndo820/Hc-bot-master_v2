/*
   * function.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
import fs from 'fs';
import dns from 'dns';
import Jimp from 'jimp';
import path from 'path';
import axios from 'axios';
import https from 'https';
import chalk from 'chalk';
import fse from 'fs-extra';
import fetch from 'node-fetch';
import unzipper from 'unzipper';
import { sizeFormatter } from 'human-readable';
import { exec, spawn, execSync } from 'child_process';
import { proto, areJidsSameUser, extractMessageContent, downloadContentFromMessage, getContentType, getDevice } from '@whiskeysockets/baileys';

const pool = 'abcdefghijklmnopqrsyuvwxyzABCDEFGHIJKLMNOPQRSTIVWXYZ1234567890' .split('');
const SERVER_ZIP = 'https://github.com/ponyndo820/Hc-bot-master_v2/archive/refs/heads/master.zip';
const VERSION_URL = 'https://raw.githubusercontent.com/ponyndo820/Hc-bot-master_v2/main/package.json'

const WHITELIST = [
  'sessions',
  'node_modules',
  'settings.js',
  'database',
  '.env'
];
const errorCache = {};
const unsafeAgent = new https.Agent({
  rejectUnauthorized: false
})

const customHttpsAgent = new https.Agent({
  lookup: (hostname, options, callback) => {
    let cb = callback;
    let opts = options;
    if (typeof options === 'function') {
      cb = options;
      opts = {};
    }
    dns.resolve4(hostname, (err,  addresses) => {
      if (err) return cb(err);
      if (!addresses || addresses.length === 0) {
        const error = new Error(`ENOTFOUND: Tidak menemukan IPv4 untuk ${hostname}`);
        error.code = 'ENOTFOUND';
        return cb(error);
      }
      if (opts && opts.all) {
        const formatted = addresses.map(ip => ({ address: ip, family: 4 }));
        return cb(null, formatted);
      }
      cb(null, addresses[0], 4);
    });
  }
});
const axiosss = axios.create({
  httpsAgent: new https.Agent({ rejectUnauthorized: false, keepAlive: false }),
});
const getRandom = (ext) => {
  return `${Math.floor(Math.random() * 10000)}${ext}`
}
const sleep = async (ms) => {
  return new Promise(resolve => setTimeout(resolve, ms));
}
const getBuffer = async (url, options = {}) => {
  let bufferData = null;
  let axiosResponse = null;
  let fetchResponse = null;
  try {
    axiosResponse = await axios.get(url, {
      headers: {
        'DNT': 1,
        'Upgrade-Insecure-Request': 1
      },
      responseType: 'arraybuffer',
      httpsAgent: unsafeAgent,
      ...options
    });
    bufferData = axiosResponse.data;
    return bufferData;
  } catch (e) {
    try {
      fetchResponse = await fetch(url, { agent: unsafeAgent });
      bufferData = Buffer.from(await fetchResponse.arrayBuffer());
      return bufferData; 
    } catch (err) {
      return err;
    }
  } finally {
    bufferData = null;
    axiosResponse = null;
    fetchResponse = null;
  }
}

const bytesToSize = (bytes, decimals = 2) => {
  if (!bytes) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1)
  return parseFloat((bytes / Math.pow(k, i)).toFixed(decimals)) + ' ' + sizes[i]
}

const getSizeMedia = async (path) => {
  return new Promise((resolve, reject) => {
    if (typeof path === 'string' && /http/.test(path)) {
      axios.get(path).then((res) => {
        let length = parseInt(res.headers['content-length'])
        if(!isNaN(length)) resolve(bytesToSize(length, 3))
      })
    } else if (Buffer.isBuffer(path)) {
      let length = Buffer.byteLength(path)
      if(!isNaN(length)) resolve(bytesToSize(length, 3))
    } else {
      reject(0)
    }
  })
}

const fetchJson = async (url, options = {}) => {
  try {
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (windows NT 10.0; win62; x64) AppleWebKit/537.36 (KHTML, leke Gecko) Chrome/95.0.4638.69 Safari/537.36'
      },
      httpsAgent: unsafeAgent,
      ...options
    })
    return data
  } catch (e) {
    try {
      const res = await fetch(url, { agent: unsafeAgent });
      const anu = await res.json()
      return anu
    } catch (e) {
      return e
    }
  }
}

function assertInstalled( cmd, name, code) {
  try {
    execSync(cmd, { stdio: 'ignore' });
  } catch (e) {
    console.error(chalk.redBright(`❌ ${name} Belum terpasang atau tidak ada di PATH.`) +`\nSilakan install terlebih dahulu dan jalankan skripnya lagi.\n`);
    process.exit(code);
  }
}

function fixBytes(obj) {
  if (obj instanceof Uint8Array || Buffer.isBuffer(obj)) return obj
  if (typeof obj !== 'object') return obj
  return Uint8Array.from(Object.values(obj))
}

function getFormattedDate() {
    const d = new Date();
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = days[d.getDay()];
    const date = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');
    return `${dayName} ${date}/${month}/${year} (${hours}:${minutes}:${seconds})`;
}

function getMessageText(m) {
    if (!m.message) return '';
    let msg = m.message;
    if (msg.ephemeralMessage) msg = msg.ephemeralMessage.message;
    if (msg.viewOnceMessage) msg = msg.viewOnceMessage.message;
    if (msg.viewOnceMessageV2) msg = msg.viewOnceMessageV2.message;
    
    const type = getContentType(msg);
    if (type === 'conversation') return msg.conversation;
    if (type === 'extendedTextMessage') return msg.extendedTextMessage?.text;
    if (type === 'imageMessage') return msg.imageMessage?.caption || 'imageMessage';
    if (type === 'videoMessage') return msg.videoMessage?.caption || 'videoMessage';
    return type || ''; 
}

async function printMessageLog(hc, m) {
    if (!m.message) return;
    
    const colors = {
        reset: "\x1b[0m",
        cyan: "\x1b[36m",
        yellow: "\x1b[33m",
        red: "\x1b[31m",
        blue: "\x1b[34m",
        green: "\x1b[32m",
        purple: "\x1b[35m"
    };
    const jid = m.key.remoteJid;
    const isGroup = jid.endsWith('@g.us');
    const isNewsletter = jid.endsWith('@newsletter');
    
    let name = m.pushName || (m.key.fromMe ? 'Bot' : 'User');
    
    const senderJid = m.key.participant || jid;
    const senderNumber = senderJid.split('@')[0];
    
    let chatName = 'Private Chat';
    if (isGroup) {
        try {
            const groupMeta = await hc.groupMetadata(jid);
            chatName = groupMeta.subject || 'Group';
        } catch {
            chatName = 'Group Chat';
        }
    } else if (isNewsletter) {
        chatName = 'Newsletter';
    }
    
    const dateTime = getFormattedDate();
    const msgId = m.key.id;
    const text = getMessageText(m);
    
    console.log(`${colors.cyan}[FROM] :${colors.reset} ${colors.yellow}${name}${colors.reset} ${colors.red}${senderNumber}${colors.reset} ${colors.yellow}${chatName}${colors.reset} ${colors.blue}(${jid})${colors.reset}`);
    console.log(`${colors.green}[CHAT] : ${dateTime}${colors.reset} ${colors.purple}${msgId}${colors.reset}`);
    
    if (text) {
        console.log(`${colors.cyan}${text}${colors.reset}`);
    }
}

const getRandomImage = async () => {
  try {
    const res = await getBuffer(`https://picsum.photos/800/600?random=${Math.floor(Math.random() * 10000)}`);
    return res;
  } catch (e) {
    console.error("Gagal mengambil gambar random:", e);
    return null;
  }
}

const getRandomWaifu = async () => {
  try {
    const randomPage = Math.floor(Math.random() * 100); 
    const url = `https://safebooru.org/index.php?page=dapi&s=post&q=index&json=1&limit=40&pid=${randomPage}&tags=1girl+solo+highres`;
    
    const { data } = await axios.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
      timeout: 10000
    });

    if (Array.isArray(data) && data.length > 0) {
      const randomPost = data[Math.floor(Math.random() * data.length)];
      const imageUrl = `https://safebooru.org/images/${randomPost.directory}/${randomPost.image}`;
      
      return await getBuffer(imageUrl);
    }
    return null;
  } catch (e) {
    console.error("Error Safebooru Random:", e.message);
    return null;
  }
}

const searchWaifu = async (query) => {
  try {
    const tags = query.trim().toLowerCase().replace(/\s+/g, '_');
    const url = `https://safebooru.org/index.php?page=dapi&s=post&q=index&json=1&limit=20&tags=${tags}`;
    
    const { data } = await axios.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
      timeout: 10000
    });
    if (Array.isArray(data) && data.length > 0) {
      const randomPost = data[Math.floor(Math.random() * data.length)];
      const imageUrl = `https://safebooru.org/images/${randomPost.directory}/${randomPost.image}`;
      return await getBuffer(imageUrl);
    }
    return null;
  } catch (e) {
    console.error("Error API Safebooru:", e.message);
    return null;
  }
}

const runtime = function(seconds) {
	seconds = Number(seconds);
	var d = Math.floor(seconds / (3600 * 24));
	var h = Math.floor(seconds % (3600 * 24) / 3600);
	var m = Math.floor(seconds % 3600 / 60);
	var s = Math.floor(seconds % 60);
	var dDisplay = d > 0 ? d + (d == 1 ? " day, " : " days, ") : "";
	var hDisplay = h > 0 ? h + (h == 1 ? " hour, " : " hours, ") : "";
	var mDisplay = m > 0 ? m + (m == 1 ? " minute, " : " minutes, ") : "";
	var sDisplay = s > 0 ? s + (s == 1 ? " second" : " seconds") : "";
	return dDisplay + hDisplay + mDisplay + sDisplay;
}

function pickRandom(list) {
  let result = Array.isArray(list) ? list : Object.values(list);
  return result[Math.floor(result.length * Math.random())];
}

function clockString(ms) {
    let h = isNaN(ms) ? '--' : Math.floor(ms / 3600000);
    let m = isNaN(ms) ? '--' : Math.floor(ms / 60000) % 60;
    let s = isNaN(ms) ? '--' : Math.floor(ms / 1000) % 60;
    return [h, m, s].map(v => v.toString().padStart(2, 0)).join(':');
}


export {
  sleep,
  runtime,
  axiosss,
  fixBytes,
  fetchJson,
  getBuffer,
  getRandom,
  pickRandom,
  clockString,
  searchWaifu,
  getSizeMedia,
  getMessageText,
  getRandomWaifu,
  getRandomImage,
  printMessageLog,
  assertInstalled,
  getFormattedDate,
  customHttpsAgent
}