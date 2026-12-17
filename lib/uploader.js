/*
   * uploader.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
import fs from 'fs';
import axios from 'axios';
import BodyForm from 'form-data';
import * as cheerio from 'cheerio';
import { fileTypeFromFile } from 'file-type';

const UPLOAD_UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';

async function uploadLitterbox(filePath, filename) {
  const form = new BodyForm();
  const stream = fs.createReadStream(filePath);
  form.append('time', '72h');
  form.append('reqtype', 'fileupload');
  form.append('fileToUpload', stream, { filename });
  try {
    const { data } = await axios.post(
      'https://litterbox.catbox.moe/resources/internals/api.php',
      form,
      {
        headers: { ...form.getHeaders(), 'User-Agent': UPLOAD_UA },
        maxBodyLength: Infinity,
        timeout: 60000,
        responseType: 'text',
      }
    );
    const url = String(data).trim();
    if (!/^https?:\/\//i.test(url)) throw new Error(url.slice(0, 120) || 'yah balasan kosong');
    return url;
  } finally {
    stream.destroy();
  }
}

async function uploadTmpfile(filePath, filename){
  const form = new BodyForm();
  const stream = fs.createReadStream(filePath);
  form.append('file', stream, { filePath });
  try {
    const { data } = await axios.post('https://tmpfiles.org/api/v1/upload', form, {
      headers: { ...form.getHeaders(), 'User-Agent': UPLOAD_UA },
      maxBodyLength: Infinity,
      timeout: 60000,
    });
    let url = data?.data?.url;
    if (!url) throw new Error('yah balasan tidak berisi url');
    url = url.replace(/^https:\/\//i, 'https://');
    if (!url.includes('tmpfiles.org/dl/')) url = url.replace('tmpfiles.org/','tmpfiles.org/dl/');
    return url;
  } finally {
    stream.destroy();
  }
}

async function uploadCatbox(filePath, filename) {
  const form = new BodyForm();
  const stream = fs.createReadStream(filePath);
  form.append('reqtype','fileupload');
  form.append('fileToUpload', stream, { filename });
  try {
    const { data } = await axios.post('https://catbox.moe/user/api.php', form, {
      headers: { ...form.getHeaders(), 'User-Agent': UPLOAD_UA },
      maxBodyLength: Infinity,
      timeout: 60000,
      responseType: 'text',
    });
    const url = String(data).trim();
    if (!/^https?:\/\//i.test(url)) throw new Error(url.slice(0, 120) || 'yah balasan kosong nih');
    return url;
  } finally {
    stream.destroy();
  }
}

async function uploadUguu(filePath, filename) {
  const form = new BodyForm();
  const stream = fs.createReadStream(filePath);
  form.append('files[]', stream, { filename });
  try {
    const { data } = await axios.post('https://uguu.se/upload?output=text', form, {
      headers: { ...form.getHeaders(), 'User-Agent': UPLOAD_UA },
      maxBodyLength: Infinity,
      timeout: 60000,
      responseType: 'text',
    });
    const url = String(data).trim();
    if (!/^https?:\/\//i.test(url)) throw new Error(url.slice(0, 120) || 'balasan kosong');
    return url;
  } finally {
    stream.destroy();
  }
}

async function UguuSe(filePath) {
  const type = await fileTypeFromFile(filePath);
  const ext = type ? type.ext: 'bin';
  const filename = 'data.' + ext;
  const hosts = [
    ['Uguuse', uploadUguu],
    ['Catbox', uploadCatbox],
    ['Litterbox', uploadLitterbox],
    ['tmpfiles.org', uploadTmpfile],
  ];
  const errors = [];
  for (const [name, fn] of hosts) {
    try {
      const url = await fn(filePath, filename);
      return { url };
    } catch (e) {
      const alasan = e.code || e.response?.status || e.message;
      console.log(`[UPLOAD] ${name} gagal: ${alasan}`);
      errors.push(` ${name}: ${alasan}`);
    }
  }
  throw new Error('Semua layanan unggah gagal (' + errors.join(';') + ')');
}

const BASE = 'https://ezgif.com';
const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const http = axios.create({
  timeout: 120000,
  maxBodyLength: Infinity,
  maxContentLength: Infinity,
  headers: { 'User-Agent': UA, Reflect: `${BASE}/webp-to-mp4`, Origin: BASE },
});

async function post(url, form) {
  try {
    const { data } = await http.post(url, form, { headers: form.getHeaders() });
    return data;
  } catch (e) {
    const st = e.response?.status;
    if (st === 403 || st === 429 || st === 503) {
      throw new Error(`Ezgif menolak request (HTTP ${st}), kemungkinan rate limit atau Cloudflare.`);
    }
    throw new Error(`Gagal menghubungi Ezgif: ${e.message}`);
  }
}

async function convert(filePath) {
  const form = new BodyForm();
  form.append('new-image-url', '');
  const stream = fs.createReadStream(filePath);
  form.append('new-image', stream, { filename: 'sticker.webp', contentType: 'image/webp' });

  let page1;
  try {
    page1 = await post(`${BASE}/webp-to-mp4`, form);
  } finally {
    stream.destroy();
  }

  const $1 = cheerio.load(page1);
  const file = $1('input[name="file"]').attr('value');
  if (!file) {
    const err = $1('.error, p.error').first().text().trim();
    throw new Error(err || 'Upload ke Ezgif gagal (file bukan WebP valid atau diblokir).');
  }

  const form2 = new BodyForm();
  form2.append('file', file);
  form2.append('convert', 'Convert WebP to MP4!');
  const page2 = await post(`${BASE}/webp-to-mp4/${encodeURIComponent(file)}`, form2);

  const $2 = cheerio.load(page2);
  const src =
    $2('div#output > p.outfile > video > source').attr('src') ||
    $2('video > source').attr('src') ||
    $2('video').attr('src');
  if (!src) throw new Error('URL video hasil konversi tidak ditemukan di halaman Ezgif.');

  return new URL(src, BASE).href;
}

async function webp2mp4File(filePath, retries = 2) {
  if (!fs.existsSync(filePath)) throw new Error(`File webp tidak ditemukan: ${filePath}`);

  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      const result = await convert(filePath);
      return { status: true, message: 'Success', result };
    } catch (e) {
      lastErr = e;
      if (i < retries) await sleep(1500 * (i + 1));
    }
  }
  throw lastErr;
}

async function webp2mp4Buffer(filePath) {
  const { result } = await webp2mp4File(filePath);
  const { data } = await http.get(result, { responseType: 'arraybuffer' });
  return Buffer.from(data);
}

export { UguuSe, webp2mp4File, webp2mp4Buffer };
