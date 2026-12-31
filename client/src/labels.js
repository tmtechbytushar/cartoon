// The studio's own words in Bangla. The catalog itself (also the public API) keeps its English names.
export const ACTION_NAMES = {
  idle: 'দাঁড়ানো',
  walk: 'হাঁটা',
  run: 'দৌড়ানো',
  talk: 'কথা বলা',
  wave: 'হাত নাড়া',
  sit: 'বসা',
  'sit-talk': 'বসে কথা বলা',
  happy: 'খুশি',
  angry: 'রাগ',
  sad: 'মন খারাপ',
  teach: 'বুঝিয়ে বলা',
  dance: 'নাচ',
  jump: 'লাফ',
  laugh: 'হাসি',
  cry: 'কান্না',
  phone: 'ফোনে কথা',
  'drink-tea': 'চা খাওয়া',
  clap: 'হাততালি',
  think: 'চিন্তা করা',
  salute: 'সালাম দেওয়া',
  shocked: 'অবাক হওয়া',
  sleep: 'ঘুমানো',
  sneak: 'চুপিচুপি হাঁটা',
  pickup: 'মাটি থেকে তোলা',
  give: 'হাতে দেওয়া',
  scared: 'ভয় পাওয়া',
  drive: 'রিকশা চালানো',
  ride: 'রিকশায় বসা',
  hide: 'পর্দার বাইরে',
};

/** A picture for every action, for the small buttons on a phone. */
export const ACTION_EMOJI = {
  idle: '🧍', walk: '🚶', run: '🏃', talk: '💬', wave: '👋', sit: '🪑', 'sit-talk': '🛋️', happy: '😊', angry: '😠', sad: '😔',
  teach: '☝️', dance: '💃', jump: '🤸', laugh: '😂', cry: '😭', phone: '📱', 'drink-tea': '🍵', clap: '👏', think: '🤔', salute: '🤲',
  shocked: '😲', sleep: '😴', sneak: '🤫', pickup: '👇', give: '🤝', scared: '😨', drive: '🚲', ride: '🛺', hide: '🚪',
};

const EXPRESSION_NAMES = {
  auto: 'নিজে থেকে (কাজ অনুযায়ী)',
  neutral: 'স্বাভাবিক',
  happy: 'খুশি',
  angry: 'রাগী',
  sad: 'মন খারাপ',
  surprised: 'অবাক',
};

export const CATEGORY_NAMES = {
  All: 'সব',
  Outdoor: 'খোলা জায়গা',
  Nature: 'প্রকৃতি',
  Urban: 'শহর',
  Indoor: 'ঘরের ভেতর',
  Social: 'সামাজিক',
  Horror: 'ভূতুড়ে',
  Fantasy: 'রূপকথা ও মহাকাশ',
};

const CHARACTERS = {
  rahim: ['রহিম', 'গ্রামের কৃষক'],
  rima: ['রিমা', 'গ্রামের নারী'],
  arafat: ['আরাফাত', 'কলেজের ছাত্র'],
  nadia: ['নাদিয়া', 'অফিসের কর্মী'],
  'karim-chacha': ['করিম চাচা', 'চায়ের দোকানদার'],
  'shila-apa': ['শীলা আপা', 'স্কুলের শিক্ষক'],
  rafi: ['রাফি', 'স্কুলের ছাত্র'],
  tania: ['তানিয়া', 'স্কুলের ছাত্রী'],
  sajid: ['সাজিদ', 'শহরের চাকরিজীবী'],
  dadi: ['রহিমা দাদি', 'দাদি'],
  'dr-kamal': ['ডা. কামাল', 'ডাক্তার'],
  'inspector-masud': ['ইন্সপেক্টর মাসুদ', 'পুলিশ'],
  'abdul-dada': ['আব্দুল দাদা', 'দাদা'],
  'babul-mia': ['বাবুল মিয়া', 'রিকশাচালক'],
  'imran-dulha': ['ইমরান', 'বর, পাঞ্জাবি পরা'],
  'dr-farhana': ['ডা. ফারহানা', 'ডাক্তার'],
  'maya-bou': ['মায়া', 'নতুন বউ'],
  'nusrat-reporter': ['নুসরাত', 'টিভি সাংবাদিক'],
  'fatema-apa': ['ফাতেমা আপা', 'গৃহিণী'],
  mimi: ['মিমি', 'ছোট বোন'],
  'nishir-bhoot': ['ছায়া ভূত', 'ভূত'],
};

/** The catalog as the studio shows it. The English name and role stay available next to the Bangla ones. */
export function inBangla(catalog) {
  return {
    ...catalog,
    scenes: catalog.scenes.map((s) => ({ ...s, name: s.nameBn || s.name, nameEn: s.name })),
    characters: catalog.characters.map((c) => {
      const [name, role] = CHARACTERS[c.id] || [c.nameBn || c.name, c.roleBn || c.role];
      return { ...c, name, role, nameEn: c.name, roleEn: c.role };
    }),
    actions: catalog.actions.map((a) => ({ ...a, label: ACTION_NAMES[a.id] || a.label })),
    expressions: catalog.expressions.map((e) => ({ ...e, label: EXPRESSION_NAMES[e.id] || e.label })),
  };
}
