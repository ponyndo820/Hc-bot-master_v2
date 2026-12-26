/*
   * settings.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
import fs from 'fs';
import chalk from 'chalk';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);

const settings = {
  ownerNumber: ['6285823709413'], // Ganti dengan nomor wa mu di sini
  author: 'Heart candy',
  botName: ['Hc-bot-master_v2'],
  packname: 'ponyndo',
  pairing_code: true, // Ubah ke false jika ingin mengubah qr code
  prefix: ['+', ',', '.', '!'],
  autoRead: false,
  selfMode: false,
  tempatDB: 'database.json', // Tambah kan url mongoDB kalau punya
  timezone: 'Asia/Jakarta',
  secretBackupCmd: process.env.SECRET_BACKUP_CMD || '1ips',
  tempatStore: 'baileys_store.json',
  listv: ['•','●','■','✿','▲','➩','➢','➣','➤','✦','✧','△','❀','○','□','♤','♡','◇','♧','々','〆'],
  
  // Daftar command yang bebas limit (tidak mengurangi limit)
   bypasslimit: [
    'menu', 'allmenu', 'botmenu', 'ownermenu', 'quotesmenu', 
    'toolsmenu', 'animemenu', 'downloadermenu', 'searchmenu', 
    'aimenu', 'randommenu', 'gamemenu', 'runtime', 'tes', 
    'bot', 'sc', 'script', 'donasi', 'donate', 'tagme', 
    'req', 'request', 'speedtest', 'speed', 'limit', 
    'balance', 'money', 'buylimit', 'shutdown', 'off', 
    'setgemini', 'setapikeygemini', 'tebakbom', 'totalfitur', 'fitur', 'afk', 'fisht'
  ],
}

settings.browserMode = 'android' // Ubah ke web saat pertama kali login. setelah login ubah kembali mejadi android supaya fitur.rvo bisa digunakan.

// Daftar command yang premium
settings.premiumCommands = [
  'ai','gemini','google','bard','ia','bug','removebg','cai','autoai','chatai','roomai','rmbg','chatgpt','openrouter','mistral','deepseek','grok','claude'

settings.my = {
	yt: 'https://youtube.com/@ponyndo?si=k9PQEkINzEREkE6p',
	gh: 'https://github.com/ponyndo820/Hc-bot',
	gc: 'https://chat.whatsapp.com/E50d9VEtLnc3acHPFeRdqY?mode=gi_t',
	ch: '120363421709200388@newsletter',
}

settings.mess = {
  don: "Selesai✅",
  fil: "Yah Gagal ☹️",
  gop: "Khusus grup Ya Sayang",
  owr: "Khusus Owner Ya Sayang 😔",
  adm: "Khusus Admin Ya Sayang 😔",
  lim: "Yah limit kamu habis nih😔",
  qud: "Reply Pesannya Ya Sayang ✉️",
  media: "Kirim medianya Ya sayang 📂",
  priv: "khusus Privat Chat Ya Sayang 🔏",
  prm: "Fitur ini khusus premium Ya Sayang 🔒",
  botadm: "Bot harus menjadi admin dulu Ya Sayang",
  fit: "Fitur Ini Belum Tersedia  Untuk publik Ya Sayang 🤔",
}

settings.APIs = {
  Gemini: 'https://aistudio.google.com/api-keys',
}

settings.APIKeys = 'YOUR_API_KEY';
settings.aiKeys = {
  openai: '',     // ChatGPT: platform.openai.com
  claude: '',     // Claude: console.anthropic.com
  grok: '',       // Grok: console.x.ai
  deepseek: '',   // platform.deepseek.com
  mistral: '',    // console.mistral.ai
  openrouter: '', // openrouter.ai (satu key untuk banyak model)
};
settings.aiOrder = ['gemini', 'openai', 'claude', 'grok', 'deepseek', 'mistral', 'openrouter'];
settings.aiHedgeMs = 8000;    // lebih dari 8 detik: cadangan ikut dipanggil
settings.aiTimeoutMs = 20000; // batas tunggu per penyedia

settings.limit = {
  free: 15,
  premium: 999,
  vip: 9999
}

settings.money = {
  free: 10000,
  premium: 1000000,
  vip: 100000000
  
}

settings.premium = {
  benefit: ['Limit harian jadi 999','Akses fitur khusus premium'],
  harga: [
    { label: '7 hari', harga: 'Rp3.000'},
    { label: '30 hari', harga: '10.000'},
  ],
  dana: {nomor: '085823709413', atasNama: 'Heart candy'}, // Ganti dengan nomor dana mu kalau punya
  saweria: 'https://saweria.co/Ponyndo', // Ganti dengan url saweria mu kalau punya
}

settings.removebg = {
  apikey: '', // Taruh api key dari penyedia di sini
  endpoint: '', // Contoh url api key: 'https://api.penyedia.com'
  authHeader: 'X-Api-Key',
  authPrefix: '', // Isi 'Bearer' kalau penyedia memakai header Authorization
  pixelcutWeb: true,
}

settings.jadwalSholat = {
  Subuh: '04:30',
  Dzuhur: '12:06',
  Ashar: '15:21',
  Maghrib: '18:08',
  Isya: '19:00'
}

settings.badWords = ['dongo','kontol'] // Input kata-kata toxic di sini ya Sayang. ex: ['dongo','dongonya']

settings.chatLength = 1000
fs.watchFile(__filename, async () => {
  console.log(chalk.yellowBright(`[UPDATE] ${__filename}`))
});

export default settings;
