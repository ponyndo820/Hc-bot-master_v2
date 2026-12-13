/*
   * gemini.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
import { GoogleGenerativeAI } from '@google/generative-ai';

const DEFAULT_MODELS = ['gemini-3.8-flash','gemini-3.5-flash-lite','gemini-3.1-flash-lite'];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getStatus(err) {
  const s = err?.status ?? err?.response?.status;
  if (Number.isInteger(s)) return s;
  const m = /\[(\d{3})\s*\]/.exec(err?.message || '');
  return m ? Number(m[1]) : undefined;
}

function isNetworkError(err) {
  if (getStatus(err) !== undefined) return false;
  return /fetch failed|aborted|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|socket hang up/i.test(`${err?.message || ''} ${err?.cause?.code || ''}`);
}

export function isTransientAIError(err) {
  return [429, 500, 502, 503, 504].includes(getStatus(err)) || isNetworkError(err);
}
export async function askGemini(apiKey, prompt, {
  models,
  retries = 2,
  baseDelay = 1500,
  timeoutMs = 30000,
  maxTotalMs = 60000,
  onRetry,
} = {}) {
  const list = Array.isArray(models) && models.length ? models : DEFAULT_MODELS;
  const genAi = new GoogleGenerativeAI(apiKey)
  const startedAt = Date.now();
  let lastErr;
  let lastTransient;
  
  for (const name of list) {
    const model = genAi.getGenerativeModel({ model: name }, { timeout: timeoutMs });
    
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const result = await model.generateContent(prompt);
        return { text: result.response.text(), model: name };
      } catch (err) {
        lastErr = err
        const status = getStatus(err)
        if (isTransientAIError(err)) lastTransient = err;
        if (status === 404 || status === 429) break;
        if (!isTransientAIError(err)) throw err;
        if (attempt === retries) break;
        
        const wait = baseDelay * 2 ** attempt + Math.floor(Math.random() * 500);
        if (Date.now() - startedAt + wait > maxTotalMs) throw lastTransient;
        onRetry?.({ model: name, attempt: attempt + 1, status, wait});
        await sleep(wait);
      }
    }
    if (Date.now() - startedAt > maxTotalMs) break;
  }
  throw lastTransient || lastErr;
}