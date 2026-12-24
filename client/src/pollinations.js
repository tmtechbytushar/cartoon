// Pollinations text models with the user's own key, called straight from the browser.

const BASE = 'https://gen.pollinations.ai';
const SILENCE_MS = 90000;

const problem = (status, code) => {
  if (status === 401) return 'Pollinations এই key মানেনি। sk_ দিয়ে শুরু key-টা মিলিয়ে দেখুন।';
  if (code === 'KEY_BUDGET_EXHAUSTED') return 'এই key-র বাজেট শেষ। Pollinations-এর Keys পাতায় বাজেট বাড়ান।';
  if (status === 402) return 'আপনার Pollinations অ্যাকাউন্টে Pollen নেই। ফ্রি মডেলেও অল্প Pollen জমা থাকতে হয়, Quests থেকে ফ্রি নেওয়া যায়।';
  if (status === 403) return 'এই key দিয়ে মডেলটা চালানো যাবে না। অন্য মডেল বাছুন।';
  if (status === 400 || status === 404) return 'মডেলটা এখন কাজ করছে না। তালিকা থেকে অন্য একটা বাছুন।';
  if (status === 429) return 'মডেলটা এখন ব্যস্ত। একটু পরে আবার চেষ্টা করুন, বা অন্য মডেল বাছুন।';
  return `Pollinations উত্তর দেয়নি (${status})। আবার চেষ্টা করুন, বা অন্য মডেল বাছুন।`;
};

async function call(path, { key, ...init } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { ...(key ? { Authorization: `Bearer ${key}` } : {}), ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Pollinations-এ পৌঁছানো যাচ্ছে না। ইন্টারনেট দেখে আবার চেষ্টা করুন।');
  }
  if (res.ok) return res;
  const { error } = await res.json().catch(() => ({}));
  throw new Error(problem(res.status, error?.code));
}

/** Throws when the key is wrong. Costs nothing. */
export async function checkPollinationsKey(key) {
  if (!/^sk_\S{8,}$/.test(key)) {
    throw new Error(key.startsWith('pk_') ? 'এটা App key (pk_)। sk_ দিয়ে শুরু Secret key লাগবে।' : 'key-টা sk_ দিয়ে শুরু হওয়ার কথা। পুরোটা কপি হয়েছে কি না দেখুন।');
  }
  await call('/account/key', { key });
}

const price = (m) => Number(m.pricing?.completionTextTokens) || 0;

/** Models that can write a story, in three groups: free first, then those the free Quest credit covers, then paid. */
export function groupModels(all, freeIds) {
  const usable = all.filter(
    (m) =>
      m.category === 'text' && m.health?.status !== 'down' &&
      (m.supported_endpoints || []).includes('/v1/chat/completions') &&
      // The instructions with every scene and character need room
      (!m.context_length || m.context_length >= 32000)
  );
  const option = (m) => ({ id: m.id, name: m.title || m.id });
  const free = usable.filter((m) => freeIds.has(m.id)).sort((a, b) => (b.context_length || 0) - (a.context_length || 0));
  // Community models that cost something are mostly assistants for other jobs
  const official = usable.filter((m) => !m.community && !freeIds.has(m.id));
  const byPrice = (a, b) => price(a) - price(b);
  return [
    { label: '🟢 ফ্রি মডেল (Pollen কাটে না)', options: free.map(option) },
    { label: '🟡 Quest-এর ফ্রি Pollen দিয়ে চলে', options: official.filter((m) => !m.paid_only).sort(byPrice).map(option) },
    { label: '💳 পেইড মডেল (কেনা Pollen লাগে)', options: official.filter((m) => m.paid_only).sort(byPrice).map(option) },
  ].filter((g) => g.options.length > 0);
}

export async function fetchPollinationsModels(key) {
  const [all, free] = await Promise.all(['/v1/models', '/v1/models?free=1'].map(async (p) => (await (await call(p, { key })).json()).data || []));
  const groups = groupModels(all, new Set(free.map((m) => m.id)));
  if (groups.length === 0) throw new Error('এখন কোনো মডেল পাওয়া যাচ্ছে না। একটু পরে চেষ্টা করুন।');
  return groups;
}

/** The whole answer as text. `onText` sees it grow. */
export async function askPollinations({ key, model, messages, signal, onText }) {
  const stop = new AbortController();
  const cancel = () => stop.abort();
  signal?.addEventListener('abort', cancel);
  let quiet;
  let silent = false;
  const alive = () => {
    clearTimeout(quiet);
    quiet = setTimeout(() => { silent = true; stop.abort(); }, SILENCE_MS);
  };
  try {
    alive();
    const res = await call('/v1/chat/completions', { method: 'POST', key, signal: stop.signal, body: JSON.stringify({ model, messages, stream: true }) });
    if (!(res.headers.get('content-type') || '').includes('event-stream')) {
      return (await res.json()).choices?.[0]?.message?.content || '';
    }
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let rest = '';
    let answer = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      alive();
      const lines = (rest + value).split('\n');
      rest = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('data:') || line.includes('[DONE]')) continue;
        let part;
        try { part = JSON.parse(line.slice(5)); } catch { continue; }
        if (part.error) throw new Error(problem(Number(part.error.status) || 502, part.error.code));
        const piece = part.choices?.[0]?.delta?.content;
        if (piece) { answer += piece; onText?.(answer); }
      }
    }
    return answer;
  } catch (err) {
    if (silent) throw new Error('মডেলটা অনেকক্ষণ চুপ করে আছে। আবার চেষ্টা করুন, বা অন্য মডেল বাছুন।');
    throw err;
  } finally {
    clearTimeout(quiet);
    signal?.removeEventListener('abort', cancel);
  }
}
