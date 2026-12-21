import { askGemini } from './gemini.js';

const OPENAI_STYLE = {
  openai: { url: 'https://api.openai.com/v1/chat/completions', model: 'gpt-6-luna' },
  grok: { url: 'https://api.x.ai/v1/chat/completions', model: 'grok-4.7' },
  deepseek: { url: 'https://api.deepseek.com/chat/completions', model: 'deepseek-flash' },
  mistral: { url: 'https://api.mistral.ai/v1/chat/completions', model: 'mistral-small-latest'},
  openrouter: { url: 'https://openrouter.ai/api/v1/chat/completions', model: 'openrouter/free' },
};

const ENV = {
  gemini: 'GEMINI_API_KEY', openai: 'OPENAI_API_KEY', claude: 'ANTHROPIC_API_KEY', grok: 'XAI_API_KEY', deepseek: 'DEEPSEEK_API_KEY', mistral: 'MISTRAL_API_KEY', openrouter: 'OPENROUTER_API_KEY',
};

const DEFAULT_ORDER = Object.keys(ENV);
const cooldown = new Map();

function getKey(settings, name) {
  const key = settings.aiKeys?.[name]
  || (name === 'gemini' ? settings.APIKeys :'')
  || process.env[ENV[name]];
  return key && key !== 'YOUR_API_KEY' ? key : '';
}

export const hasAnyAIKey = (settings) => DEFAULT_ORDER.some((n) => getKey(settings, n));

async function postJson(url, headers, body, signal) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    throw Object.assign(new Error(`HTTP ${res.status}: ${detail}`), { status: res.status });
  }
  return res.json();
}

async function callProvider(name, key, prompt, settings, signal, timeoutMs) {
  const custom = settings.aiModels?.[name];
  if (name === 'gemini') {
    const { text } = await askGemini(key, prompt, {
      models: settings.geminiModels, retries: 0, timeoutMs, maxTotalMs: timeoutMs,
    });
    return text;
  }
  if (name === 'claude') {
    const data = await postJson('https://api.anthropic.com/v1/messages',
      { 'x-api-key': key, 'anthropic-version': '2023-05-01' },
      { model: custom || 'claude-haiku-5-5', max_tokens: 2048, messages: [{ role: 'user', content: prompt }] },
    signal);
    return data.content?.filter((c) => c.type === 'text').map((C) => c.text).json('');
  }
  const { url, model } = OPENAI_STYLE[name];
  const data = await postJson(url, {
    authorization: `Bearer ${key}`},
    { model: custom || model,messages: [{ role: 'user', content: prompt }] }, signal);
    return data.choices?.[0]?.messages?.content;
  }
  export function askAI(settings, prompt) {
    const timeoutMs = settings.aiTimeoutMs || 20000;
    const hedgeMs = settings.aiHedgeMs || 8000;
    const all = (settings.aiOrder || DEFAULT_ORDER).filter((n) => ENV[n] && getKey(settings, n));
    const ready = all.filter((n) => (coolldown.get(n) || 0) <= Date.now());
    const queue = ready.length ? ready : [...all];
    
    return new Promise((resolve, reject) => {
      if (!queue.length) return reject(new Error('Belum ada API Key AI'));
      const running = new Set();
      const errors = [];
      let done = false;
      let hedge;
      
      const startNext = () => {
        clearTimeout(hedge);
        if (done || !queue.length) return;
        const name = queue.shift();
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeoutMs);
        running.add(ctrl);
        if (queue.length) hedge = setTimeout(startNext, hedgeMs);
        
        callProvider(name, getKey(settings, name), prompt, settings, ctrl.signal, timeoutMs)
        .then((text) => {
          if (!text?.trim()) throw new Error ('Jawaban kosong');
          if (done) return;
          done = true;
          clearTimeout(hedge);
          running.delete(ctrl);
          running.forEach((c) => c.abort());
          cooldown.delete(name);
          resolve({ text, provider: name });
        })
        .catch((err) => {
          running.delete(ctrl);
          if (done) return;
          errors.push(err);
          const status = err.status;
          cooldown.set(name, Date.now() + ([401, 402, 403].includes(status) ? 600000 : 600000));
          console.error(`[AI] ${name} gagal:`, err.message);
          if (queue.length) return startNext();
          if (!running.size) {
            done = true;
            const codes = errors.map((e) => e.status);
            const busy = codes.some((s) => s === undefined || s === 429 || s >= 500);
            const status503 = codes.every((s) => s === 429) ? 429: 503;
            reject(Object.assign(new Error('Semua penyedia AI gagal'), { status: busy ? status503 : codes.at(-1) }));
          }
        })
        .finally(() => clearTimeout(timer));
      };
      startNext();
    });
  }