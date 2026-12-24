// Cartesia Sonic voices with the user's own key, called straight from the browser.

const BASE = 'https://api.cartesia.ai';
const MODEL = 'sonic-3.6';
export const CARTESIA_PREFIX = 'cartesia:';

async function call(path, key, init = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${key}`,
        'Cartesia-Version': '2026-08-14',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
  } catch {
    throw new Error('Cartesia-তে পৌঁছানো যাচ্ছে না। ইন্টারনেট দেখে আবার চেষ্টা করুন।');
  }
  if (res.ok) return res;
  if (res.status === 401 || res.status === 403) {
    throw new Error('Cartesia এই key মানেনি। key-টা মিলিয়ে দেখুন।');
  }
  if (res.status === 402) throw new Error('Cartesia-র এই মাসের ক্রেডিট শেষ।');
  if (res.status === 429) {
    throw Object.assign(new Error('Cartesia এখন ব্যস্ত বা সীমা শেষ। একটু পরে চেষ্টা করুন।'), { retryAfter: 2 });
  }
  throw new Error(`Cartesia ভয়েস দেয়নি (${res.status})। আবার চেষ্টা করুন।`);
}

async function listVoices(key, gender, language) {
  const query = new URLSearchParams({ gender, limit: '30', ...(language ? { language } : {}) });
  const { data } = await (await call(`/voices?${query}`, key)).json();
  return (data || []).map((v) => ({
    id: `${CARTESIA_PREFIX}${v.id}`,
    label: `Cartesia: ${v.name}${language ? '' : ' (বাংলার নিজস্ব ভয়েস নয়)'}`,
    gender: gender === 'feminine' ? 'female' : 'male',
  }));
}

/** Also proves that the key works; listing voices costs no credits. */
export async function fetchCartesiaVoices(key) {
  const perGender = await Promise.all(
    ['feminine', 'masculine'].map(async (gender) => {
      const bangla = await listVoices(key, gender, 'bn');
      return bangla.length > 0 ? bangla : listVoices(key, gender);
    })
  );
  const voices = perGender.flat();
  if (voices.length === 0) throw new Error('Cartesia-তে কোনো ভয়েস পাওয়া যায়নি।');
  return voices;
}

export async function generateCartesiaVoice({ key, text, voice, rate }) {
  const res = await call('/tts/bytes', key, {
    method: 'POST',
    body: JSON.stringify({
      model_id: MODEL,
      transcript: text,
      voice: { id: voice.slice(CARTESIA_PREFIX.length) },
      language: /[\u0980-\u09FF]/.test(text) ? 'bn' : 'en',
      output_format: { container: 'mp3', sample_rate: 44100, bit_rate: 128000 },
      generation_config: { speed: Math.min(1.5, Math.max(0.6, Number(rate) || 1)) },
    }),
  });
  return new Blob([await res.arrayBuffer()], { type: 'audio/mpeg' });
}
