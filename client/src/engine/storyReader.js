// Reads a Bangla story without any AI service: names, places, deeds and lines are found by their words.
// Every literal here is NFC, like the text it is compared with.
// The result is the same screenplay an AI model would write, so buildStory() makes the film of it.

const MAX_CAST = 8;
const MAX_ON_STAGE = 5;
const LINE = 135;

const nfc = (s) => s.normalize('NFC');
const words = (s) => nfc(s).trim().split(/\s+/).filter(Boolean);

// Endings a Bangla noun takes. Those of the doer of a deed come first.
const DOER = ['', 'ই', 'ও', 'টা', 'টি', 'টাও', 'টিও'].map(nfc);
const AT = ['ে', 'তে', 'য়', 'য়ে', 'েই', 'েও', 'তেই', 'টায়', 'টাতে', 'টিতে'].map(nfc);
const OTHER = ['র', 'ের', 'এর', 'য়ের', 'কে', 'কেও', 'কেই', 'টাকে', 'টিকে', 'টার', 'টির', 'রা', 'েরা', 'দের', 'েদের', 'গুলো', 'গুলি', 'গুলোর', 'গুলোকে', 'রও', 'েরও'].map(nfc);
const ENDINGS = new Set([...DOER, ...AT, ...OTHER]);
const isDoer = new Set(DOER);
const isAt = new Set(AT);
// Whole words that only look like a short noun with an ending
const NOT = new Set(words('মাটি মাটা মার মারা চাই চার চাও চারা চাকে চাতে জেলের জিনি বনের বরের বরই বইয়ে বইতে খেতে কাকে বকে বাঘা রাজার-মতো দাদারা মাছি'));

/** The ending of `word` when it is `noun`, else null. */
function ending(word, noun) {
  if (!word.startsWith(noun) || NOT.has(word)) return null;
  const rest = word.slice(noun.length);
  return ENDINGS.has(rest) ? rest : null;
}

const bare = (w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '');
const tokens = (s) => words(s).map(bare).filter(Boolean);

/* ----------------------------------- Places ----------------------------------- */

const HOME = 'home';
// What somebody is busy with tells where a story begins when no place is named
const BUSY = [
  ['kitchen', /রান্না কর|রান্না চড়|রাঁধছ/], ['bedroom', /ঘুমাচ্ছ|ঘুমিয়ে ছিল|পড়তে বস|পড়ার টেবিল/], ['living-room', /টিভি দেখ|সোফা/], ['playground', /(ক্রিকেট|ফুটবল|খেলা) (খেল|কর)|খেলছিল|খেলছে/],
  ['river', /মাছ ধর/], ['paddy-field', /ধান কাট|চাষ কর|হাল চাষ/], ['classroom', /ক্লাস নি|পরীক্ষা (দিচ্ছ|নিচ্ছ)/],
].map(([id, re]) => [id, new RegExp(re.source.normalize('NFC'))]);
const STRANGER = 'অচেনা কণ্ঠ';
// Longer names first, so "চায়ের দোকান" is not taken for a grocery
const PLACES = Object.entries({
  'bhuter-ghor': 'ভূতুড়ে ঘর', 'haunted-bari': 'ভূতের বাড়ি|ভূতুড়ে বাড়ি|পোড়োবাড়ি|পোড়ো বাড়ি|বটগাছ|বটতলা', 'jomidar-bari': 'জমিদার বাড়ি|জমিদারবাড়ি',
  'cha-dokan': 'চায়ের দোকান|চা দোকান|টং দোকান', pharmacy: 'ওষুধের দোকান|ঔষধের দোকান|ফার্মেসি', 'saree-dokan': 'শাড়ির দোকান|কাপড়ের দোকান', 'gohona-dokan': 'গয়নার দোকান|সোনার দোকান',
  'tea-garden': 'চা বাগান|চায়ের বাগান', 'aam-bagan': 'আমবাগান|আম বাগান|বাগান', 'paddy-field': 'ধানক্ষেত|ধান ক্ষেত|ধানখেত|ক্ষেত|খেত|জমি', 'shorshe-khet': 'সরিষা ক্ষেত|সর্ষে ক্ষেত|সরিষা খেত',
  playground: 'খেলার মাঠ|মাঠ', 'school-yard': 'স্কুলের মাঠ', classroom: 'ক্লাসরুম|শ্রেণিকক্ষ|ক্লাস|স্কুল|বিদ্যালয়|পাঠশালা|মাদ্রাসা', bishwobidyaloy: 'বিশ্ববিদ্যালয়|ভার্সিটি|কলেজ',
  'railway-station': 'রেল স্টেশন|রেলস্টেশন|স্টেশন', 'metro-station': 'মেট্রো স্টেশন|মেট্রোরেল', 'train-kamra': 'ট্রেনের কামরা|ট্রেন', 'bus-stand': 'বাসস্ট্যান্ড|বাস স্ট্যান্ড', 'bus-vitor': 'বাসের ভেতর|বাস',
  airport: 'বিমানবন্দর|এয়ারপোর্ট', 'biman-vitor': 'বিমানের ভেতর|বিমান|প্লেন', 'launch-ghat': 'লঞ্চঘাট|লঞ্চ ঘাট|সদরঘাট|লঞ্চ', 'pukur-ghat': 'পুকুর ঘাট|পুকুরঘাট|পুকুর|দিঘি',
  'haor-bridge': 'সাঁকো|খাল|সেতু', 'shapla-bil': 'বিল|হাওর', 'padma-char': 'চর', river: 'নদী|নদীর পাড়|নদীর ধার|নৌকা', 'sea-beach': 'সমুদ্র|সাগর|সৈকত', sundarbans: 'সুন্দরবন', kashbon: 'কাশবন',
  jhorna: 'ঝর্ণা|ঝরনা', pahar: 'পাহাড়', forest: 'জঙ্গল|বন|অরণ্য', 'rupkothar-bon': 'পরির দেশ|রূপকথার বন', guha: 'গুহা', morubhumi: 'মরুভূমি', 'borofer-desh': 'বরফের দেশ', 'chander-desh': 'চাঁদের দেশ', mohakashjan: 'মহাকাশযান|রকেট', 'nirjon-dwip': 'দ্বীপ',
  rajdorbar: 'রাজদরবার|দরবার|রাজসভা', rajprasad: 'রাজপ্রাসাদ|প্রাসাদ|রাজবাড়ি', koborsthan: 'কবরস্থান|গোরস্থান|শ্মশান', 'masjid-vitor': 'মসজিদের ভেতর', 'mosque-eidgah': 'মসজিদ|ঈদগাহ', mandir: 'মন্দির',
  hospital: 'হাসপাতাল|ক্লিনিক', 'operation-theatre': 'অপারেশন থিয়েটার', thana: 'থানা', 'jail-cell': 'জেলখানা|কারাগার|হাজত', courtroom: 'আদালত|কোর্ট', bank: 'ব্যাংক', office: 'অফিস', garments: 'গার্মেন্টস|কারখানা', garage: 'গ্যারেজ', gudam: 'গুদাম', nirman: 'নির্মাণাধীন ভবন', itvata: 'ইটভাটা',
  restaurant: 'রেস্টুরেন্ট|হোটেল|ক্যাফে', 'shopping-mall': 'শপিং মল|মার্কেট', salon: 'সেলুন', gym: 'জিম', 'cinema-hall': 'সিনেমা হল', library: 'লাইব্রেরি|গ্রন্থাগার', 'science-lab': 'বিজ্ঞানাগার|গবেষণাগার|ল্যাব', jadughor: 'জাদুঘর', chiriakhana: 'চিড়িয়াখানা', circus: 'সার্কাস', stadium: 'স্টেডিয়াম', park: 'পার্ক',
  'eid-mela': 'মেলা', 'wedding-stage': 'বিয়ে বাড়ি|বিয়েবাড়ি|বিয়ের আসর', bazar: 'বাজার|হাট', 'mudi-dokan': 'মুদি দোকান|মুদির দোকান|দোকান', 'petrol-pump': 'পেট্রোল পাম্প', highway: 'মহাসড়ক|হাইওয়ে', bosti: 'বস্তি', 'rickshaw-street': 'গলি|পুরান ঢাকা', rooftop: 'ছাদ',
  uthan: 'উঠান|উঠোন', kitchen: 'রান্নাঘর', bedroom: 'শোবার ঘর|বিছানা', bathroom: 'বাথরুম|গোসলখানা', 'khabar-ghor': 'খাবার ঘর', 'tv-studio': 'টিভি স্টুডিও', 'village-road': 'মেঠো পথ|মেঠোপথ|গ্রামের পথ|গ্রামের রাস্তা|পথ', town: 'শহর|ঢাকা|রাস্তা|সড়ক', 'bonya-gram': 'বন্যা', village: 'গ্রাম|গাঁ',
  'bot-tola': 'বটতলার চত্বর', 'pat-khet': 'পাটক্ষেত|পাট ক্ষেত|পাটখেত', 'akh-khet': 'আখক্ষেত|আখ ক্ষেত|আখখেত', 'sobji-khet': 'সবজি ক্ষেত|সবজিক্ষেত|সবজি বাগান', 'surjomukhi-bagan': 'সূর্যমুখী বাগান|সূর্যমুখীর বাগান',
  'golap-bagan': 'গোলাপ বাগান|গোলাপের বাগান|ফুলের বাগান|ফুলবাগান', 'kola-bagan': 'কলাবাগান|কলা বাগান', 'narikel-bagan': 'নারকেল বাগান|নারিকেল বাগান', 'bash-jhar': 'বাঁশঝাড়|বাঁশ ঝাড়|বাঁশবন|বাঁশবাগান',
  'khejur-tola': 'খেজুরতলা|খেজুর বাগান', 'dhan-marai': 'ধান মাড়াই|ধান মাড়াইয়ের উঠান', 'goyal-ghor': 'গোয়ালঘর|গোয়াল ঘর|গোয়াল', 'hash-khamar': 'হাঁসের খামার|খামার', 'macher-gher': 'মাছের ঘের|ঘের',
  'kumor-para': 'কুমারপাড়া|কুমার পাড়া|কুমোরপাড়া', 'kamar-shala': 'কামারশালা|কামারের দোকান', 'tat-polli': 'তাঁতপল্লি|তাঁতিপাড়া|তাঁতি পাড়া', 'kheya-ghat': 'খেয়াঘাট|খেয়া ঘাট|নদীর ঘাট',
  'bede-bohor': 'বেদেবহর|বেদে বহর|বেদেপল্লি', 'jele-polli': 'জেলেপল্লি|জেলেপাড়া|জেলে পাড়া', 'marine-drive': 'মেরিন ড্রাইভ', 'saint-martin': 'সেন্ট মার্টিন|সেন্টমার্টিন|প্রবাল দ্বীপ', batighor: 'বাতিঘর|লাইটহাউস',
  jaflong: 'জাফলং', ratargul: 'রাতারগুল|জলাবন', sajek: 'সাজেক|মেঘের রাজ্য', 'jhulonto-setu': 'ঝুলন্ত সেতু|ঝুলন্ত ব্রিজ', 'pahari-gram': 'পাহাড়ি গ্রাম', 'shiter-sokal': 'শীতের সকাল', 'borshar-math': 'বর্ষার মাঠ',
  agneogiri: 'আগ্নেয়গিরি', 'krishnochura-poth': 'কৃষ্ণচূড়ার পথ', 'padma-setu': 'পদ্মা সেতু', flyover: 'ফ্লাইওভার|উড়ালসড়ক', 'new-market': 'নিউ মার্কেট|নিউমার্কেট', 'boi-mela': 'বইমেলা|বই মেলা',
  'boishakhi-mela': 'বৈশাখী মেলা|পহেলা বৈশাখ', concert: 'কনসার্ট', 'football-math': 'ফুটবল মাঠ|ফুটবলের মাঠ', 'shishu-park': 'শিশুপার্ক|শিশু পার্ক', 'shooting-spot': 'শুটিং স্পট', 'macher-bazar': 'মাছের বাজার|মাছবাজার',
  'gorur-hat': 'গরুর হাট|পশুর হাট', 'school-gate': 'স্কুলের গেট|স্কুল গেট', 'cafe-bahir': 'ক্যাফের বাইরে', 'fuchka-corner': 'ফুচকার দোকান|ফুচকা কর্নার', 'lalbagh-kella': 'লালবাগ কেল্লা|লালবাগের কেল্লা|কেল্লা|দুর্গ',
  'ahsan-monjil': 'আহসান মঞ্জিল', 'songshod-bhaban': 'সংসদ ভবন|জাতীয় সংসদ', 'purono-bihar': 'পুরোনো বিহার|বৌদ্ধ বিহার|পাহাড়পুর', 'fire-station': 'ফায়ার স্টেশন|দমকল অফিস', 'nouka-baich': 'নৌকা বাইচ|নৌকাবাইচ',
  'chhad-bagan': 'ছাদবাগান|ছাদ বাগান', 'megher-desh': 'মেঘের দেশ', 'mishtir-desh': 'মিষ্টির দেশ', 'dinosaur-jug': 'ডাইনোসরের যুগ|ডাইনোসরের দেশ', 'mongol-groho': 'মঙ্গল গ্রহ', 'borof-prasad': 'বরফের প্রাসাদ|বরফ প্রাসাদ',
  'jolodossu-jahaj': 'জলদস্যুর জাহাজ|জলদস্যুদের জাহাজ', 'bhobissot-shohor': 'ভবিষ্যতের শহর', 'jongol-mondir': 'জঙ্গলের মন্দির', 'cowboy-shohor': 'কাউবয় শহর|কাউবয়ের শহর', 'boithok-khana': 'বৈঠকখানা|বৈঠক খানা',
  'adhunik-flat': 'আধুনিক ফ্ল্যাট|ফ্ল্যাট', baranda: 'বারান্দা', 'porar-ghor': 'পড়ার ঘর', kindergarten: 'কিন্ডারগার্টেন', 'shikkhok-kokkho': 'শিক্ষক কক্ষ|টিচার্স রুম', 'porikkha-hall': 'পরীক্ষার হল|পরীক্ষা হল', madrasa: 'মক্তব',
  'dat-er-daktar': 'দাঁতের ডাক্তারের চেম্বার|দাঁতের ডাক্তারখানা', 'daktar-chamber': 'ডাক্তারের চেম্বার|ডাক্তারখানা', 'mishtir-dokan': 'মিষ্টির দোকান', 'boi-dokan': 'বইয়ের দোকান', 'mobile-dokan': 'মোবাইলের দোকান|মোবাইল দোকান',
  'khelna-dokan': 'খেলনার দোকান', 'jutar-dokan': 'জুতার দোকান', 'phuler-dokan': 'ফুলের দোকান', 'darji-dokan': 'দর্জির দোকান|দর্জিবাড়ি', 'bhater-hotel': 'ভাতের হোটেল', 'coffee-shop': 'কফি শপ|কফিশপ', bakery: 'বেকারি|কেকের দোকান',
  'super-shop': 'সুপার শপ|সুপারশপ', 'fast-food': 'ফাস্ট ফুড|বার্গারের দোকান', 'call-center': 'কল সেন্টার', 'meeting-room': 'মিটিং রুম|সভাকক্ষ', 'gaaner-studio': 'গানের স্টুডিও|রেকর্ডিং স্টুডিও',
  'nacher-ghor': 'নাচের ঘর|নাচের স্কুল', 'chobi-studio': 'ছবির স্টুডিও|ফটো স্টুডিও', 'community-center': 'কমিউনিটি সেন্টার', 'basor-ghor': 'বাসর ঘর|বাসরঘর', 'mess-ghor': 'মেসবাড়ি|মেসের ঘর|ছাত্রাবাস|হোস্টেল',
  'launch-cabin': 'লঞ্চের কেবিন', 'metro-vitor': 'মেট্রোর ভেতর|মেট্রো ট্রেন', 'matir-rannaghor': 'মাটির রান্নাঘর|মাটির চুলা', 'goyenda-office': 'গোয়েন্দা অফিস|গোয়েন্দার অফিস', 'gopon-ghanti': 'গোপন ঘাঁটি|গোপন আস্তানা|আস্তানা',
  dubojahaj: 'ডুবোজাহাজ|সাবমেরিন', 'jadukorer-ghor': 'জাদুকরের ঘর', 'somudrer-tola': 'সমুদ্রের তলা|সাগরের তলা|সমুদ্রের নিচে',
  [HOME]: 'বাড়ি|বাসা|ঘর|কুঁড়েঘর|কুটির',
}).flatMap(([id, names]) => names.split('|').map((n) => ({ id, parts: tokens(n), size: n.length }))).sort((a, b) => b.parts.length - a.parts.length || b.size - a.size);

const GOES = /(^|\s)(গেল|গেলেন|গেলো|যায়|যান|গিয়ে|গিয়েছিল|এল|এলো|এলেন|আসল|আসলেন|এসে|আসে|ফিরল|ফিরে|ফিরলেন|পৌঁছা\S*|পৌঁছে|পৌঁছল|ঢুকল|ঢুকে|ঢুকলেন|হাজির|রওনা)(?=\s|$)/;
// "থমকে গেল" is no walk: these words only borrow the verb
const STAYS = /(^|\s)(থমকে|হয়ে|ভুলে|রেগে|চমকে|ভেঙে|মরে|পড়ে|কেটে|নিভে|খুলে|হারিয়ে|ঘাবড়ে|দমে|বেঁচে|মিলিয়ে|থেমে|জমে|ঘুমিয়ে|শুকিয়ে|ভিজে|আটকে|বেড়ে|কমে|ফেটে|পেয়ে|দেখে|শুনে|বদলে|হেরে|জিতে|ডুবে|উড়ে|পুড়ে|মারা|দেখা|পাওয়া|বোঝা|শোনা|জানা|কেঁপে|ফ্যাকাশে|হয়েই)\s+(গেল|গেলেন|গেলো|যায়|গিয়েছিল)(?=\s|$)/g;
const moving = (flat) => flat.replace(STAYS, '$1$2');
const NOT_YET = /(^|\s)(যাবে|যাবো|যাব|যাবেন|যেতে চা\S*|যাওয়ার কথা|যেত|যাচ্ছিল|যাচ্ছিলেন|যাচ্ছে)(?=\s|$)/;

/** The place a sentence is set in, or null. `loose` also takes a place that is only named. */
function placeIn(tok, loose) {
  const flat = tok.join(' ');
  if (!loose && (NOT_YET.test(flat) || tok.includes('সেখানে'))) return null;
  const goes = GOES.test(moving(flat));
  let found = null;
  for (let i = 0; i < tok.length; i++) {
    const place = PLACES.find((p) => p.parts.every((w, k) => (k < p.parts.length - 1 ? tok[i + k] === w : tok[i + k] && ending(tok[i + k], w) !== null)));
    if (!place) continue;
    const at = i + place.parts.length - 1;
    const end = ending(tok[at], place.parts.at(-1));
    const next = tok[at + 1] || '';
    i = at;
    if (!loose && /^(থেকে|হতে|ছেড়ে)$/.test(next)) continue;
    const near = /^(ধারে|পাশে|কাছে|পাড়ে|দিকে|ভেতরে|ভেতর|ভিতরে|মধ্যে|মাঝে|সামনে|নিচে|উপর|ওপর|তীরে|উদ্দেশে)$/.test(next);
    // "বাজারে" or "নদীর ধারে" is where it happens, "গ্রামের মানুষ" is not
    if (isAt.has(end) || near || (end === '' && goes)) found = place.id;
    else if (loose && !found) found = place.id;
  }
  return found;
}

const TIMES = [
  ['night', /(^|\s)(রাত|রাতে|রাতের|গভীর রাতে|মাঝরাতে|মধ্যরাতে|এক রাতে)(?=\s|$)/],
  ['sunset', /(^|\s)(বিকেল|বিকেলে|বিকালে|সন্ধ্যা|সন্ধ্যায়|সন্ধ্যাবেলা|গোধূলি|সূর্যাস্তের)(?=\s|$)/],
  ['day', /(^|\s)(সকাল|সকালে|ভোরে|ভোর|দুপুরে|দুপুর|পরদিন|পরের দিন|সকালবেলা)(?=\s|$)/],
].map(([id, re]) => [id, new RegExp(nfc(re.source))]);
const WEATHER = [['rain', /বৃষ্টি|ঝড়/], ['fog', /কুয়াশা/], ['fireflies', /জোনাকি/]].map(([id, re]) => [id, new RegExp(nfc(re.source))]);

/* ----------------------------------- People ----------------------------------- */

// word: [characters that fit, best first]
const ROLES = Object.entries({
  'রাজা|বাদশাহ|সম্রাট': 'raja', 'রানি|রানী': 'rani', 'রাজকুমার|রাজপুত্র': 'rajkumar', 'রাজকুমারী|রাজকন্যা': 'rajkumari', 'মাতব্বর|মোড়ল|চেয়ারম্যান': 'matobbor neta-bhai',
  'সৈনিক|সৈন্য': 'captain-sabbir', 'জাদুকর': 'jadukar', 'দৈত্য|জিন|জ্বিন|রাক্ষস': 'jinn', 'ভূত|প্রেতাত্মা': 'nishir-bhoot', 'পেত্নি|পেত্নী|শাঁকচুন্নি': 'petni', 'ডাইনি|ডাইনী': 'daini-buri', 'জোকার': 'joker',
  'কৃষক|চাষি|চাষী|কাঠুরে|কাঠুরিয়া|দিনমজুর|মজুর': 'gofur-krishok rahim', 'জেলে': 'jasim-jele', 'মাঝি': 'kalu-majhi', 'কামার': 'montu-kamar', 'রাখাল': 'sobuj-rakhal', 'বাউল': 'lalon-baul', 'ফকির|ভিক্ষুক|ভিখারি|দরবেশ|সন্ন্যাসী': 'fokir-baba', 'ইমাম|হুজুর|মাওলানা': 'imam-saheb', 'পুরোহিত': 'purohit', 'চৌকিদার|পাহারাদার|দারোয়ান|প্রহরী': 'chowkidar', 'ঘটক': 'ghotok-pakhi', 'ডাকপিয়ন|পিয়ন': 'dakpion',
  'রিকশাওয়ালা|রিকশাচালক|রিকশাওয়ালা': 'babul-mia', 'ড্রাইভার|চালক': 'driver-shafiq', 'হেলপার': 'helper-liton', 'দোকানদার|দোকানি|দোকানী|চাওয়ালা': 'karim-chacha mota-khala', 'ডাক্তার|কবিরাজ|বৈদ্য': 'dr-kamal dr-farhana', 'নার্স': 'nurse-salma', 'পুলিশ|দারোগা|ইন্সপেক্টর': 'inspector-masud', 'উকিল': 'advocate-hasan', 'বিচারক|কাজি|কাজী': 'judge-saheb', 'সাংবাদিক': 'nusrat-reporter',
  'শিক্ষক|মাস্টার|স্যার|পণ্ডিত|গুরু': 'anwar-sir', 'শিক্ষিকা|ম্যাডাম': 'shila-apa principal-madam', 'বিজ্ঞানী': 'bigganee', 'ইঞ্জিনিয়ার': 'engineer-tanvir', 'রাজমিস্ত্রি': 'rajmistri-kuddus', 'বাবুর্চি|রাঁধুনি': 'chef-tomal rannar-bua', 'পাইলট': 'pilot-zaman', 'চোর': 'chor-potla', 'ডাকাত|মাস্তান|গুন্ডা|ছিনতাইকারী': 'gunda-kala', 'সওদাগর|বণিক|ব্যবসায়ী|জমিদার|মহাজন|ধনী': 'chowdhury-saheb',
  'মা|মাতা|আম্মা|আম্মু': 'fatema-apa rima', 'বাবা|পিতা|আব্বা|আব্বু': 'sajid rahim gofur-krishok', 'দাদি|দাদী|বুড়ি|বৃদ্ধা|ঠাকুমা|দাদিমা': 'dadi nanu', 'নানি|নানী|নানু|দিদিমা': 'nanu dadi', 'দাদু|দাদা|বুড়ো|বৃদ্ধ|ঠাকুরদা|বুড়া': 'abdul-dada nana-bhai', 'নানা': 'nana-bhai abdul-dada', 'চাচা|মামা|কাকা|খালু': 'karim-chacha matobbor', 'চাচি|চাচী|খালা|মামি|মামী|ফুফু|কাকি': 'rokeya-khala boro-apa',
  'স্ত্রী|বউ|গিন্নি': 'rima fatema-apa', 'স্বামী': 'rahim sajid', 'বন্ধু': 'arafat sajid', 'বান্ধবী': 'nadia ayesha', 'বোন': 'mimi putul', 'ভাই': 'rafi arafat', 'ছেলে|বালক|শিশু': 'rafi tutul', 'মেয়ে|বালিকা|কিশোরী': 'tania putul', 'ছাত্র': 'rafi arafat', 'ছাত্রী': 'tania ayesha', 'লোক|পথিক|মুসাফির|ভদ্রলোক': 'sajid imran-dulha', 'মহিলা|নারী': 'rima nadia', 'যুবক|তরুণ|কিশোর': 'arafat sajid', 'তরুণী|যুবতী': 'ayesha nadia', 'বর': 'bor-shahriar imran-dulha', 'কনে': 'bou-anika maya-bou',
  'মালি|মালী': 'rohimuddin-mali', 'তাঁতি': 'tati-nirmol', 'সাপুড়ে|বেদে': 'bede-sordar', 'বেদেনি|বেদেনী': 'bedeni-jyotsna', 'গোয়ালা|গোয়ালা': 'goyala-nitai', 'মৌলভী|মৌলভি': 'moulvi-saheb', 'ঢুলি': 'dhuli-gonesh', 'শিকারি|শিকারী': 'shikari-gazi', 'মৌয়াল': 'mouali-bachchu', 'মুক্তিযোদ্ধা': 'bir-muktijoddha', 'অধ্যাপক|প্রফেসর': 'professor-kazi', 'কবি': 'kobi-somudro',
  'সিকিউরিটি গার্ড|নিরাপত্তাকর্মী': 'security-abbas', 'ট্রাফিক পুলিশ': 'traffic-selim', 'সার্জন': 'surgeon-rezwan', 'ম্যানেজার': 'manager-sohana', 'ইলেকট্রিশিয়ান': 'electrician-babu', 'মেকানিক': 'mechanic-polash', 'কাঠমিস্ত্রি|মিস্ত্রি': 'carpenter-abul', 'নাপিত': 'napit-dulal', 'দর্জি|দরজি': 'dorji-moti', 'মুচি': 'muchi-haru', 'ফুচকাওয়ালা|ফুচকাওয়ালা': 'fuchka-mama', 'ওয়েটার|ওয়েটার': 'waiter-milon', 'নাবিক': 'sailor-nabil nana-captain', 'ডুবুরি': 'diver-rimon', 'গোয়েন্দা': 'goenda-faruk', 'পরিচালক': 'director-amitav',
  'গেমার': 'gamer-fahad', 'কুস্তিগির|পালোয়ান|পালোয়ান': 'boxer-rustom', 'রেফারি': 'referee-kamrul', 'চিত্রশিল্পী|আঁকিয়ে': 'artist-chitra', 'পর্যটক': 'tourist-david tourist-emma', 'সেনাপতি': 'senapoti-bir', 'মন্ত্রী|উজির': 'montri-moshai', 'পরি|পরী': 'nil-pori rajkumari', 'জলদস্যু': 'jolodossu-kalo', 'কাউবয়': 'cowboy-bijoy', 'মহাকাশচারী|নভোচারী': 'mohakashchari-tara', 'রোবট': 'robot-robu', 'নিনজা': 'ninja-kage', 'এলিয়েন|ভিনগ্রহী': 'bhin-groho',
}).flatMap(([names, ids]) => names.split('|').map((n) => ({ word: nfc(n), ids: ids.split(' ') }))).sort((a, b) => b.word.length - a.word.length);
// Said after a name it belongs to the name: "করিম চাচা"
const TITLES = new Set(words('চাচা চাচি ভাই আপা আপু মিয়া মিঞা দাদা দাদি দাদু খালা মামা মামি কাকা সাহেব স্যার ম্যাডাম বেগম খাতুন মাঝি বাউল আলী আলি হোসেন উদ্দিন শেখ মাস্টার নানা নানি ফুফু বুয়া মোল্লা'));
// Names from the cast list that are everyday words too
const COMMON = new Set(words('শাপলা লক্ষ্মী কুসুম জ্যোৎস্না নীল রোবট মন্ত্রী সেনাপতি মিষ্টি বৈশাখী বাসন্তী ঝিনুক বড় বীর কবি অধ্যাপক হাসি সার্জন সিকিউরিটি ট্রাফিক ড আরজে গোয়েন্দা মেজর ডিজে হিপহপ রেফারি নিনজা জলদস্যু কাউবয় মহাকাশচারী ভিনগ্রহের সান্তা হ্যাকার রাইডার নাবিক পরিচালক ফুচকা ঝালমুড়ি কবিরাজ মৌলভী শিকারি পলাশ মতি মং সারা চিত্রা নয়ন মিলন বাচ্চু বেদে অমি টাইগার লিপি শান্ত জয় সবুজ কমলা পুতুল ময়না মায়া বিদ্যুৎ পূর্ণা সাথী নীলা জুঁই মৌ মোটা পাখি রাজা রানি নেতা মকবুল সুপার প্রদীপের ঠাকুর নার্স এসআই ডা অ্যাডভোকেট পাইলট ক্যাপ্টেন ইন্সপেক্টর শেফ প্রিন্সিপাল বিজ্ঞানী বিচারক মাতব্বর ইমাম ফকির চৌধুরী ছায়া কালা জাদুকর রসিক রাজকুমার রাজকুমারী ডাইনি হলুদিয়া'));
const NO_NAME = new Set(words(`সে তিনি তারা তাঁরা তার তাকে আমি আমরা তুমি আপনি এ ও এই ওই সেই এক একজন একটা একটি একদিন একবার তখন এখন এরপর তারপর এবার পরে আবার হঠাৎ অবশেষে শেষে কিন্তু তাই এবং আর তবু তবে যখন কেউ কেউই সবাই সকলে দুজন দুজনে দুজনেই উভয়ে সব কী কি কে কেন কোথায় কথা কথাটা বলে হেসে কেঁদে রেগে চিৎকার জোরে আস্তে ধীরে মৃদু অবাক খুশি ভয়ে দুঃখে আনন্দে মনে মন লোকে লোকজন মানুষ মানুষটি গ্রামবাসী গ্রামবাসীরা পরদিন সকালে রাতে বিকেলে সন্ধ্যায় দুপুরে সেদিন ঠিক তখনই এমন সময় শুনে দেখে গিয়ে এসে ফিরে নিজে নিজের খুব অনেক তো না হ্যাঁ জি উত্তরে জবাবে প্রথমে প্রথম দ্বিতীয় আরেকজন অন্যজন বাকিরা তাড়াতাড়ি চুপিচুপি দাঁড়িয়ে বসে তোমার আমার আপনার যে যা যদি একসময় কিছুক্ষণ কিছু কাঁদতে হাসতে কাঁপতে শান্ত নরম রাগী ছোট বড় গরিব গরীব বুড়ো চারদিকে সাথে সঙ্গে`));
const FEMALE = /(া|ী|নি|লি|বানু|বেগম|খাতুন|আপু|চাচি|মামি)$/;
// Names that are never an everyday word, so one mention is enough
const NAMES = new Set(words(`রাজু সাজু মিঠু টিটু লিটু বাবু রাসেল সোহেল জুয়েল রুবেল সুমন রিপন শিপন সুজন মামুন হারুন কামরুল নজরুল আমিন আলামিন হাসান হাবিব হানিফ করিম জব্বার সালাম কালাম কাদের মজিদ রশিদ খালেক মালেক জলিল জামাল কামাল জামিল তারেক তুহিন তুষার সাগর আকাশ সোহাগ নাঈম নাইম ফাহিম সাকিব রাকিব শাকিল আরিফ আসিফ আবির আদনান ইমরান ইরফান মিরাজ সিয়াম রিয়াদ রিয়াজ মাহমুদ মাসুদ মুহিত রনি জনি গনি সোহান রায়হান ফারুক শাহীন সেলিম দেলোয়ার আনিস আলতাফ রতন গোপাল হরি নিতাই সুবোধ অমল বিমল অপু মিন্টু পিন্টু
মিনা রিনা বিনা টিনা রুমা সুমা সীমা রীমা ঝর্না সুমি রুমি মিতা রীতা গীতা সীতা লতা নীতা শায়লা লায়লা শারমিন নাসরিন ইয়াসমিন জেসমিন সাবিনা রুবিনা সেলিনা রেহানা ফারজানা ফারহানা সুলতানা মাহমুদা হাসিনা খাদিজা আমেনা জমিলা সখিনা রহিমা করিমা সালমা নাজমা আসমা ফাতেমা মরিয়ম সাদিয়া সুমাইয়া নুসরাত তাসনিম তানজিলা মিতালি শেফালি দীপালি দুর্গা পারুল শিউলি বকুল রোকসানা মৌসুমি`));
const FEMALE_TOO = new Set(words('সুমি রুমি শারমিন নাসরিন ইয়াসমিন জেসমিন মরিয়ম নুসরাত তাসনিম পারুল শিউলি বকুল মৌসুমি'));
const MALE_ANYWAY = new Set(words('রানা মিয়া আলী আলি গনি রনি জনি সোহেল মুসা ঈসা রাজা বাদশা সানি রবি শফি রাব্বানী মোস্তফা মুস্তফা সোনা বাবা কানা ভোলা'));
const guessFemale = (name) => {
  const all = words(name);
  if (all.some((w) => /^(চাচা|ভাই|মিয়া|মিঞা|দাদা|মামা|কাকা|সাহেব|স্যার|দাদু|নানা|আলী|হোসেন|শেখ)$/.test(w))) return false;
  return all.some((w) => FEMALE_TOO.has(w) || (FEMALE.test(w) && !MALE_ANYWAY.has(w)));
};

const SAYS = '(?:বলল|বললো|বললেন|বলে|বলেন|বলছে|বলছিল|বলতে|জিজ্ঞাসা|জিজ্ঞেস|জিগ্যেস|শুধাল|জবাব|উত্তর|চেঁচিয়ে|চিৎকার|ডাকল|ডাকলেন|ডেকে|জানাল|জানালেন|জানালো|ভাবল|ভাবলেন|ভাবলো|ভাবতে|ফিসফিস|আদেশ|হুকুম|অনুরোধ)';
const SAY = new RegExp(nfc(`(^|\\s)${SAYS}(?=[\\s,:।—–-]|$)`));
// "রহিম বলল, আমি যাব না।" without quotation marks
const PLAIN_SPEECH = new RegExp(nfc(`^(.{0,90}?(?:বলল|বললো|বললেন|বলে উঠল|বলে|জিজ্ঞাসা করল|জিজ্ঞেস করল|জিজ্ঞেস করলেন|উত্তর দিল|জবাব দিল|ভাবল|ভাবলেন))\\s*[,:—–-]\\s*(?!যে\\s)(.{2,})$`), 's');

/* ------------------------------------ Deeds ------------------------------------ */

const DEEDS = [
  ['cry', 'sad', /কাঁদ|কেঁদে|কান্না|অশ্রু/], ['laugh', 'happy', /(^|\s)(হাসল|হাসলেন|হাসলো|হেসে|হাসতে|হাসছে|মুচকি|হাসি)/], ['angry', 'angry', /রেগে|রাগে|রাগ কর|রাগ হ|ক্ষেপে|ধমক|চটে|রাগী গলায়/],
  ['scared', 'surprised', /(^|\s)(ভয়ে|ভয় পে|ভয় পা|আতঙ্ক|কাঁপতে|কাঁপছে|কেঁপে|শিউরে)/], ['shocked', 'surprised', /অবাক|চমকে|চমকা|হতবাক|বিস্ম|তাজ্জব|থমকে|স্তব্ধ|আঁতকে|চোখ বড়|ফেলে দিল/], ['sad', 'sad', /মন খারাপ|দুঃখ|কষ্ট পে|হতাশ|মন ভেঙে/], ['happy', 'happy', /খুশি|আনন্দ|উল্লাস/],
  ['dance', 'happy', /(^|\s)(নাচ|নেচে)/], ['clap', 'happy', /তালি/], ['jump', null, /লাফ/], ['drink-tea', null, /(^|\s)চা (খা|পান|খে)/], ['phone', null, /(ফোন|কল|মোবাইল)(টা|টি)? (কর|ধর|রিসিভ|দেখ|টিপ|কানে)|ফোনে কথা/], ['salute', null, /সালাম/],
  ['sleep', null, /(^|\s)(ঘুমি|ঘুমা|ঘুমল|শুয়ে পড়)/], ['think', null, /(^|\s)(ভাবল|ভাবতে|ভাবছে|ভাবলেন|চিন্তা|চিন্তায়|মনে মনে)/], ['pickup', null, /(^|\s)(কুড়িয়ে|তুলে নি|তুলল|তুলে নিল|কুড়াল)/],
  ['give', null, /(হাতে|ফেরত|উপহার|টাকা|খাবার|ব্যাগ)\S*( \S+){0,3} (দিল|দিলেন|দিলো|দিয়ে দিল|তুলে দিল)/], ['sit', null, /(^|\s)(বসল|বসলো|বসলেন|বসে পড়|বসে (?=(\S+ ){0,3}\S*(ছিল|ছিলেন|ছে|ছেন)(\s|$))|বসে থাক|বসে আছে|বসে ছিল|বসে রই)/], ['wave', null, /হাত নাড়|হাত নেড়ে|বিদায়|ডাকল|ডেকে|ডাক দিল/], ['teach', null, /বুঝিয়ে|শেখা|উপদেশ/],
].map(([id, mood, re]) => [id, mood, new RegExp(nfc(re.source), 'g')]);
const LEAVES = new RegExp(nfc(/(চলে (গেল|গেলেন|যায়|গেলো)|বেরিয়ে (গেল|পড়ল|পড়লেন)|বের হ(ল|লো|য়ে)|রওনা|পালি|বিদায় নি)/.source));
const COMES = new RegExp(nfc(/(^|\s)(এল|এলো|এলেন|আসল|আসলেন|এসে|আসে|ঢুকল|ঢুকে|হাজির|পৌঁছ\S*|ফিরল|ফিরলেন|ফিরে এ\S*)(?=\s|$)/.source));
const WALKS = new RegExp(nfc(/(^|\s)(গেল|গেলেন|গেলো|এগিয়ে|হাঁট\S*|হেঁটে|দৌড়\S*|ছুটল|ছুটে|ছুটতে|খুঁজতে|ঘুরে|ঘুরতে)(?=\s|$)/.source));
const RUNS = new RegExp(nfc(/দৌড়|(^|\s)ছুট(ে|ল|তে)|তাড়াতাড়ি/.source));
const SNEAKS = new RegExp(nfc(/চুপিচুপি|চুপি চুপি|পা টিপে|নিঃশব্দে/.source));
const RICKSHAW = new RegExp(nfc(/রিক(শা|সা)(য়|তে|য় করে)?( \S+){0,2} (উঠ|চড়|চেপে|করে|বস|চালি)/.source));
// Somebody is there already, nobody comes in
const THERE = new RegExp(nfc(/(^|\s)(দাঁড়িয়ে|বসে|শুয়ে|\S*ছিল|\S*ছিলেন|আছে|আছেন|থাকত|থাকতেন|থাকে)$|(^|\s)(ছিল|ছিলেন|আছে|আছেন)(\s|$)/.source));
// Heard, not seen: "মায়ের কণ্ঠ ভেসে এল", but not "কাঁপা গলায় বলল"
const HEARD = new RegExp(nfc(/(^|\s)(কণ্ঠ|কণ্ঠস্বর|গলা|গলার আওয়াজ|আওয়াজ|স্বর)(?=\s|$)/.source));
const PHONE_ON = new RegExp(nfc(/(ফোন|মোবাইল|কল|রিং)\S*( \S+){0,3} (এল|এলো|আসল|বাজ\S*|বেজে|ধরল|ধরলেন|ধরে|করল|করলেন|রিসিভ|দিল|দিলেন)(?=\s|$)/.source));
const PHONE_OFF = new RegExp(nfc(/(ফোন|মোবাইল|কল|লাইন)\S*( \S+){0,2} (রেখে|রাখল|রাখলেন|কেটে|কাটল|ফেলে|ছুড়ে|বন্ধ)(?=\s|$)/.source));
const FROM_PHONE = new RegExp(nfc(/ওপাশ|ওপার|অপর প্রান্ত|ফোনের|ফোনে|মোবাইলে/.source));
// Something happens that makes everybody start
const FRIGHT = new RegExp(nfc(/টোকা|ধাক্কা|বিকট|বিস্ফোরণ|গর্জন|ঠক|ধুম|শব্দ (হল|হলো|হয়|এল|শোনা)|আওয়াজ (হল|হলো|এল|শোনা)|আলো নিভে|বিদ্যুৎ চলে|লাইট নিভে/.source));
const LOOKS = { happy: /ধন্যবাদ|দারুণ|বাহ|সাবাস|মজা|আলহামদুলিল্লাহ|খুশি/, sad: /হায়|দুঃখিত|মাফ|ক্ষমা|কষ্ট/, angry: /খবরদার|চুপ কর|বেয়াদব|সাহস তো/, surprised: /বাঁচাও|সর্বনাশ|আরে|ওমা|কী বলছ|ভূত/ };
const looks = Object.entries(LOOKS).map(([m, re]) => [m, new RegExp(nfc(re.source))]);

/** What someone does in a sentence: [{ id, mood }], without what did not happen. */
function deedsIn(sentence) {
  const found = [];
  for (const [id, mood, re] of DEEDS) {
    re.lastIndex = 0;
    const hit = re.exec(sentence);
    if (!hit) continue;
    if (/^\S*\s+(না|নি|নেই)(?=[\s।,]|$)/.test(sentence.slice(hit.index + hit[0].length))) continue;
    found.push({ id, mood, at: hit.index });
  }
  return found.sort((a, b) => a.at - b.at);
}

/* ------------------------------- Taking it apart ------------------------------- */

const STOP = /(?<=[।?!॥]|(?<!\.)\.(?=\s|$))\s*/u;

/** Long speech in pieces a subtitle can hold. */
function pieces(s) {
  const out = [];
  for (const part of s.trim().split(STOP).filter((x) => /[\p{L}\p{N}]/u.test(x))) {
    let rest = part.trim();
    if (out.length > 0 && out.at(-1).length + rest.length < 70) {
      out[out.length - 1] += ` ${rest}`;
      continue;
    }
    while (rest.length > LINE) {
      const head = rest.slice(0, LINE);
      const at = Math.max(head.lastIndexOf(','), head.lastIndexOf(';')) > 45 ? Math.max(head.lastIndexOf(','), head.lastIndexOf(';')) + 1 : head.lastIndexOf(' ') > 0 ? head.lastIndexOf(' ') : LINE;
      out.push(rest.slice(0, at).trim());
      rest = rest.slice(at).trim();
    }
    if (rest) out.push(rest);
  }
  return out;
}

/** The story as a row of { tell } and { speech, lead, tail, label } and { heading }. */
function takeApart(lines) {
  const parts = [];
  const tell = (s) => s.split(STOP).map((x) => x.trim()).filter((x) => /[\p{L}\p{N}]/u.test(x)).forEach((x) => {
    const plain = PLAIN_SPEECH.exec(x);
    if (plain) parts.push({ speech: plain[2], lead: plain[1], tail: '' });
    else parts.push({ tell: x });
  });
  for (const line of lines) {
    const heading = /^[[(【]?\s*(?:দৃশ্য|সিন|scene)\s*[-–]?\s*[\d০-৯]*\s*[:：।.\-–—]?\s*(.*?)[\])】]?$/iu.exec(line);
    if (heading && line.length < 90) {
      parts.push({ heading: heading[1] || '' });
      continue;
    }
    const label = /^([^\s:"“”।?!,][^:"“”।?!,]{0,28}?)\s*(?:[(（]([^)）]*)[)）])?\s*[:：]\s*(.+)$/su.exec(line);
    if (label && words(label[1]).length <= 3 && !SAY.test(label[1])) {
      const aside = /^[(（]([^)）]*)[)）]\s*/u.exec(label[3]);
      const said = (aside ? label[3].slice(aside[0].length) : label[3]).replace(/^["“'‘]|["”'’]$/gu, '');
      if (/^(কথক|বর্ণনাকারী|narrator)$/iu.test(label[1].trim())) tell(said);
      else if (said.trim()) parts.push({ speech: said, label: nfc(label[1].trim()), lead: [label[2], aside?.[1]].filter(Boolean).join(' '), tail: '' });
      continue;
    }
    if (/^[—–-]\s*\S/.test(line)) {
      parts.push({ speech: line.replace(/^[—–-]\s*/, ''), lead: '', tail: '' });
      continue;
    }
    // Quotations: “ ” " " ‘ ’ and ' ' at the edge of words
    const marks = /“([^”]*)(?:”|$)|"([^"]*)(?:"|$)|‘([^’]*)(?:’|$)|(?<=^|\s)'([^']{2,})'(?=[\s।,.!?]|$)/gu;
    let from = 0;
    let before = '';
    const close = () => { if (before.trim()) tell(before); before = ''; };
    for (const m of line.matchAll(marks)) {
      const inside = (m[1] ?? m[2] ?? m[3] ?? m[4]).trim().replace(/,$/, '।');
      const lead = before + line.slice(from, m.index);
      const after = line.slice(m.index + m[0].length);
      const tail = /^\s*[,।]?\s*([^।?!"“‘]{0,80})[।?!]?/u.exec(after)[1];
      const speech = inside && (/[,:—–-]\s*$/.test(lead) || /[।?!,.…]$/.test(inside) || SAY.test(nfc(tail)) || SAY.test(nfc(lead.split(STOP).at(-1) || '')));
      if (!speech) {
        before = `${lead}${inside}`;
        from = m.index + m[0].length;
        continue;
      }
      // Only the last sentence before a quotation leads to it
      const sentences = lead.split(STOP);
      const last = sentences.at(-1) || '';
      before = sentences.slice(0, -1).join(' ');
      close();
      const tailSays = !SAY.test(nfc(last)) && SAY.test(nfc(tail));
      parts.push({ speech: inside, lead: last.trim(), tail: tailSays ? tail.trim() : '' });
      from = m.index + m[0].length;
      if (tailSays) from += /^\s*[,।]?\s*[^।?!"“‘]{0,80}[।?!]?/u.exec(after)[0].length;
    }
    before += line.slice(from);
    close();
  }
  return parts;
}

/* ----------------------------------- The cast ----------------------------------- */

/** Everyone who matters, with the words they go by: [{ name, words: [], character }]. */
function findPeople(parts, catalog) {
  const sentences = parts.flatMap((p) => (p.tell ? [p.tell] : p.speech ? [p.lead, p.tail] : [])).filter(Boolean).map(tokens);
  const told = sentences.map((tok) => tok.join(' '));
  const everything = sentences.flat();
  const count = (w) => everything.filter((t) => ending(t, w) !== null).length;
  const people = catalog.characters.filter((c) => !c.isCustom);
  const animals = animalWords(catalog);
  const found = new Map(); // name -> person
  const add = (name, more = {}) => {
    const n = nfc(name).trim();
    if (!n || animals.some((a) => ending(tokens(n)[0] || '', a) !== null)) return null;
    const p = found.get(n) || { name: n, words: [tokens(n)[0]], score: 0 };
    Object.assign(p, more);
    p.score += 1;
    found.set(n, p);
    return p;
  };
  const roleOf = (w) => ROLES.find((r) => r.word === w);
  const known = (w) => people.find((c) => tokens(c.name)[0] === w && !COMMON.has(w));

  // Whoever speaks by label is named exactly
  parts.filter((p) => p.label).forEach((p) => {
    const p0 = add(p.label);
    if (p0) p0.score += 3;
  });

  const nameOk = (w) => w && w.length > 1 && !NO_NAME.has(w) && !roleOf(w) && !TITLES.has(w) && !/[\d০-৯]/.test(w) && /^[\u0980-\u09FF]+$/.test(w) && !PLACES.some((p) => p.parts.length === 1 && ending(w, p.parts[0]) !== null) && !new RegExp(`^${SAYS}$`).test(w);
  const stem = (w) => {
    // "রহিমকে" and "রহিমের" are রহিম when that is seen too
    if (NAMES.has(w)) return w;
    const plain = [...ENDINGS].find((e) => e && w.endsWith(e) && NAMES.has(w.slice(0, -e.length)));
    if (plain) return w.slice(0, -plain.length);
    const cut = [...ENDINGS].filter((e) => e && w.endsWith(e) && w.length - e.length > 1).map((e) => w.slice(0, -e.length));
    return cut.sort((a, b) => a.length - b.length).find((c) => everything.includes(c) && !NO_NAME.has(c)) || w;
  };
  const named = (tok, i) => {
    const w = stem(tok[i] || '');
    if (!nameOk(w)) return null;
    const title = tok[i + 1] && [...TITLES].find((t) => ending(tok[i + 1], t) !== null);
    if ([...found.values()].some((p) => p.words.includes(w))) return [...found.values()].find((p) => p.words.includes(w));
    return add(title && tok[i] === w ? `${w} ${title}` : w);
  };

  sentences.forEach((tok) => {
    let who = null;
    tok.forEach((w, i) => {
      if (NAMES.has(w) || [...ENDINGS].some((e) => e && w.endsWith(e) && NAMES.has(w.slice(0, -e.length)))) named(tok, i);
      if (/^(নামে|নামের)$/.test(w)) who = named(tok, i - 1) || who;
      if (/^(নাম)$/.test(w)) who = named(tok, i + 1) || who;
      const hit = [...ENDINGS].some((e) => w.endsWith(e) && known(e ? w.slice(0, -e.length) : w));
      if (hit) {
        const c = people.find((x) => !COMMON.has(tokens(x.name)[0]) && ending(w, tokens(x.name)[0]) !== null);
        const other = [...found.values()].some((p) => p.words.includes(tokens(c.name)[0]));
        if (!other) {
          const title = tok[i + 1] && [...TITLES].find((t) => ending(tok[i + 1], t) !== null);
          add(title && w === tokens(c.name)[0] ? `${w} ${title}` : tokens(c.name)[0], { character: c.id });
        }
      }
    });
    // "রহিম নামে এক কৃষক", "রহিম ছিল গরিব কৃষক": the trade is another word for the same person
    const intro = tok.some((w) => /^(নামে|নামের|নাম|ছিল|ছিলেন)$/.test(w));
    if (!who && intro) who = [...found.values()].find((p) => tok.some((w) => p.words.includes(w)));
    if (who && intro && !who.role) {
      const role = tok.map((w) => ROLES.find((r) => isDoer.has(ending(w, r.word) ?? '-'))).find((r) => r && !['লোক', 'বন্ধু'].includes(r.word));
      if (role && !who.words.includes(role.word)) {
        who.role = role;
        who.words.push(role.word);
      }
    }
  });
  // Names nobody introduced: they start a sentence that says somebody spoke
  parts.filter((p) => p.speech && !p.label).forEach((p) => {
    const lead = tokens(p.lead || '');
    const tail = tokens(p.tail || '');
    [[lead, 0], [tail, 0], [tail, tail.length - 1]].forEach(([tok, i]) => {
      const w = stem(tok[i] || '');
      if (tok[i] === w && nameOk(w) && count(w) >= 2 && SAY.test(` ${tok.join(' ')} `)) named(tok, i);
    });
  });
  // Someone who starts sentences and does things in them has a name, not a price
  const objects = new Set(thingsOf(catalog).flatMap((t) => t.parts));
  sentences.forEach((tok, i) => {
    const w = stem(tok[0] || '');
    if (tok[0] !== w || !nameOk(w) || objects.has(w) || count(w) < 2) return;
    if (deedsIn(told[i]).length > 0 || GOES.test(told[i]) || LEAVES.test(told[i])) named(tok, 0);
  });
  // "তার বন্ধু জব্বার" is one person
  sentences.forEach((tok) => tok.forEach((w, i) => {
    const p = [...found.values()].find((x) => tok[i + 1] && ending(tok[i + 1], x.words[0]) !== null);
    if (p && !p.role && !p.words.includes(w) && roleOf(w) && ![...found.values()].some((x) => x.words.includes(w))) {
      p.role = roleOf(w);
      p.words.push(w);
    }
  }));
  // People known only by what they are
  sentences.forEach((tok) => tok.forEach((w, i) => {
    const role = ROLES.find((r) => isDoer.has(ending(w, r.word) ?? '-'));
    if (!role) return;
    const all = [...found.values()];
    if (all.some((p) => p.words.includes(role.word))) return;
    // The "চাচা" of "করিম চাচা" is করিম
    if (i > 0 && TITLES.has(role.word) && all.some((p) => p.words.some((x) => x === tok[i - 1]))) return;
    add(role.word, { role, words: [role.word] });
  }));

  // Count how much each one does, the busiest get a part
  const all = [...found.values()];
  all.forEach((p) => { p.score += p.words.reduce((n, w) => n + count(w), 0); });
  const cast = all.sort((a, b) => b.score - a.score).slice(0, MAX_CAST);

  const taken = new Set();
  const free = (ids) => ids.find((id) => !taken.has(id) && people.some((c) => c.id === id));
  // Those who are in the catalog by name keep their own looks, then those with a trade
  [...cast].sort((a, b) => Number(Boolean(b.character)) - Number(Boolean(a.character)) || Number(Boolean(b.role)) - Number(Boolean(a.role))).forEach((p) => {
    const same = people.find((c) => nfc(c.name) === p.name) || people.find((c) => tokens(c.name)[0] === tokens(p.name)[0] && !COMMON.has(tokens(c.name)[0]));
    const byWord = p.words.map(roleOf).find(Boolean) || tokens(p.name).slice(1).map(roleOf).find(Boolean);
    const female = guessFemale(p.name);
    const wanted = p.role && !(p.character && ['ছেলে', 'মেয়ে'].map(nfc).includes(p.role.word)) ? free(p.role.ids) : null;
    p.character = wanted || (same && free([same.id])) || (byWord && free(byWord.ids)) ||
      free(female ? ['rima', 'ayesha', 'nadia', 'moyna', 'rokeya-khala', 'jorina', 'tania'] : ['rahim', 'arafat', 'sajid', 'gofur-krishok', 'imran-dulha', 'helper-liton', 'rafi']) ||
      people.find((c) => !taken.has(c.id))?.id;
    taken.add(p.character);
  });
  return cast;
}

/* ----------------------------------- The things ----------------------------------- */

const ANIMALS = new Set(['পোষা প্রাণী', 'বনের পশু', 'পাখি ও পতঙ্গ', 'পানি ও সরীসৃপ']);
// Held in the hand by the figures themselves, or part of a room
const FURNITURE = new Set(['smartphone', 'wooden-chair', 'wooden-table', 'plant-pot', 'papers', 'files', 'dustbin']);
const thingWord = (p) => nfc(p.name.split('(')[0].trim());
const ELDERS = new RegExp(`(^|\\s)(${nfc('মা|বাবা|আম্মা|আম্মু|আব্বা|আব্বু|দাদা|দাদি|দাদু|নানা|নানি|নানু|চাচা|চাচি|মামা|মামি|খালা|ফুফু|কাকা|স্যার|ম্যাডাম|সাহেব|হুজুর|ইমাম|ডাক্তার|রাজা|রানি|শিক্ষক|শিক্ষিকা|মাস্টার|বৃদ্ধ|বৃদ্ধা|বিচারক|মন্ত্রী')})($|\\s)`);
const animalWords = (catalog) => (catalog.props || []).filter((p) => ANIMALS.has(p.group)).map(thingWord).filter((w) => /^\S+$/.test(w));
const ALSO = { fox: 'শেয়াল', cash: 'টাকা', 'money-bag': 'টাকার থলে', fish: 'মাছ', bouquet: 'ফুল', medicine: 'ওষুধ', chest: 'সিন্দুক', giftbox: 'উপহার', sweets: 'মিষ্টি', signboard: 'সাইনবোর্ড', kite: 'ঘুড়ি', 'rice-sack': 'বস্তা', pitcher: 'কলস', campfire: 'আগুন', 'cricket-bat': 'ব্যাট', snake: 'সাপ', smartphone: 'মোবাইল', 'black-cat': 'কালো বিড়াল', guitar: 'একতারা' };

function thingsOf(catalog) {
  return (catalog.props || []).filter((p) => !FURNITURE.has(p.id)).flatMap((p) => [thingWord(p), ALSO[p.id] && nfc(ALSO[p.id])].filter(Boolean).map((w) => ({ id: p.id, parts: tokens(w), animal: ANIMALS.has(p.group) })))
    .filter((t) => t.parts.length > 0).sort((a, b) => b.parts.length - a.parts.length || b.parts[0].length - a.parts[0].length);
}

/* ----------------------------------- The film ----------------------------------- */

/** The screenplay of a Bangla story, or null when there is nothing to read. */
export function readStory(story, catalog) {
  const clean = nfc(String(story || '')).replace(/\r/g, '').replace(/[*#_`]+/g, '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/…/g, '...').replace(/[ \t]+/g, ' ');
  if ((clean.match(/[\u0980-\u09FF]/g) || []).length < 12) return null;
  const lines = [];
  clean.split('\n').map((l) => l.trim()).filter(Boolean).forEach((l) => {
    // "মা বললেন—" and the words on the next line belong together
    if (lines.length > 0 && /[—–:,-]$/.test(lines.at(-1)) && /^["“‘']/.test(l)) lines[lines.length - 1] += ` ${l}`;
    else lines.push(l);
  });

  let title = '';
  const first = /^(?:গল্পের নাম|গল্প|শিরোনাম|নাম)\s*[:：-]\s*(.+)$/u.exec(lines[0]);
  if (first) title = first[1];
  else if (lines.length > 1 && lines[0].length < 60 && !/[।?!:,"”]$/.test(lines[0]) && !/^দৃশ্য/.test(lines[0]) && !/^[^:]{1,28}:/.test(lines[0])) title = lines[0];
  if (title) lines.shift();
  title = title.replace(/["“”।]/g, '').trim();

  const parts = takeApart(lines);
  if (parts.length === 0) return null;
  const cast = findPeople(parts, catalog);
  const things = thingsOf(catalog);
  const rural = /গ্রাম|কৃষক|চাষি|গাঁ|মাতব্বর|রাখাল/.test(clean);
  const royal = /রাজা|রানি|রানী|রাজপুত্র|রাজকন্যা/.test(clean);
  const sceneIds = new Set(catalog.scenes.map((s) => s.id));
  const indoor = new Set(catalog.scenes.filter((s) => s.category === 'Indoor').map((s) => s.id));
  const real = (id) => (id === HOME && time === 'night' && !royal && !rural ? 'bedroom' : id === HOME ? (royal && !rural ? 'rajprasad' : rural ? 'gramer-ghor' : 'living-room') : id);

  /** People named in a sentence: { doers, others }. */
  const peopleIn = (sentence) => {
    const tok = tokens(sentence);
    const doers = [];
    const others = [];
    for (let i = 0; i < tok.length; i++) {
      let hit = null;
      let end = '';
      for (const p of cast) {
        for (const w of p.words) {
          const e = ending(tok[i], w);
          if (e !== null && (!hit || w.length > hit.size)) { hit = { p, size: w.length }; end = e; }
        }
      }
      if (!hit) continue;
      // "করিম চাচাকে": the title carries the ending, and is nobody else
      const title = tok[i + 1] && [...TITLES].find((t) => ending(tok[i + 1], t) !== null);
      if (title && end === '' && !cast.some((p) => p !== hit.p && p.words.includes(title) && p.name === title)) {
        end = ending(tok[i + 1], title);
        i++;
      }
      const into = isDoer.has(end) ? doers : others;
      if (!into.includes(hit.p)) into.push(hit.p);
    }
    return { tok, doers, others: others.filter((p) => !doers.includes(p)) };
  };

  const roleWords = new Set(ROLES.map((r) => r.word));
  const scary = /ভূত|ভয়|অন্ধকার|কবর|পেত্নি|আত্মা|ফিসফিস|রক্ত|লাশ/.test(clean);
  const scenes = [];
  let scene = null;
  let time = 'day';
  let weather = 'clear';
  let stage = new Set(); // who is seen at the moment
  let seen = new Set(); // who had a part in this scene
  let away = new Set(); // who left this scene, or was only heard in it
  let lastDoer = null;
  let recent = []; // who acted last, latest first
  let speakers = []; // the last two who talked

  const open = (id) => {
    scene = { scene: id, time, weather, sign: '', things: [], beats: [] };
    scenes.push(scene);
    stage = new Set();
    seen = new Set();
    away = new Set();
  };
  /** Must somebody new be seen coming in, or were they there all along? */
  const arrives = (p, comes) => comes || away.has(p) || (scene.beats.length > 0 && /bhoot|petni|jinn|daini/.test(p.character));
  const move = (id) => {
    if (scene && scene.beats.length === 0) Object.assign(scene, { scene: id, time, weather });
    else open(id);
  };
  /** Makes sure someone may act here. A sixth person opens the same place anew. */
  const has = (p) => {
    if (!seen.has(p) && seen.size >= MAX_ON_STAGE) open(scene.scene);
    seen.add(p);
  };
  const beat = (p, more) => {
    has(p);
    scene.beats.push({ who: p.name, ...more });
    recent = [p, ...recent.filter((x) => x !== p)];
    if (more.do === 'exit') {
      stage.delete(p);
      away.add(p);
    } else stage.add(p);
  };
  const tellIt = (s, others) => pieces(s).forEach((say, i) => scene.beats.push({ who: 'narrator', say, ...(i === 0 && others?.length ? { others } : {}) }));

  // Where it begins: the first place named, or what somebody is doing, a village if there is neither
  const city = /শহর|অফিস|ফ্ল্যাট|ঢাকা/.test(clean);
  const opening = parts.slice(0, 4).map((p) => tokens(p.heading || p.tell || p.lead || '')).map((tok) => {
    const flat = tok.join(' ');
    const place = placeIn(tok, true);
    // "স্কুলে যাচ্ছিল" is on the way, not there yet
    if (place && NOT_YET.test(flat) && !placeIn(tok.filter((w) => !NOT_YET.test(w)), false)?.match(/village|town/)) return city ? 'town' : 'village-road';
    return place || BUSY.find(([, re]) => re.test(flat))?.[0];
  }).find(Boolean);
  time = TIMES.find(([, re]) => re.test(tokens(parts.slice(0, 2).map((p) => p.heading || p.tell || p.lead || '').join(' ')).join(' ')))?.[0] || 'day';
  open(real(opening || (city ? 'town' : /ফোন|মোবাইল|টিভি/.test(clean) ? HOME : 'village')));

  const surroundings = (sentence, tok, loose, doers) => {
    const nextTime = TIMES.find(([, re]) => re.test(sentence))?.[0];
    const nextWeather = WEATHER.find(([, re]) => re.test(sentence))?.[0];
    let place = placeIn(tok, loose);
    place = place && real(place);
    if (place && !sceneIds.has(place)) place = null;
    const home = new Set(['gramer-ghor', 'living-room', 'bedroom', 'kitchen']);
    // "ঘরে" said inside a house is still that house
    if (place && ['gramer-ghor', 'living-room', 'bedroom'].includes(place) && home.has(scene.scene)) place = null;
    // "রাস্তায়" on a road is that road
    if (place === 'town' && ['village-road', 'highway', 'rickshaw-street'].includes(scene.scene) && !/শহর|ঢাকা/.test(sentence)) place = null;
    const moved = place && place !== scene.scene;
    const later = nextTime && nextTime !== scene.time;
    if (nextTime) time = nextTime;
    if (nextWeather) weather = nextWeather;
    else if (moved || later) weather = moved && indoor.has(place) ? 'clear' : later ? 'clear' : weather;
    if (moved || (later && scene.beats.length > 0)) {
      if (moved && GOES.test(moving(sentence))) doers.filter((p) => stage.has(p) && scene.beats.length > 0).forEach((p) => beat(p, { do: 'exit', style: styleOf(sentence) }));
      move(place || scene.scene);
      return true;
    }
    if (nextTime) scene.time = time;
    if (nextWeather) scene.weather = weather;
    return false;
  };
  const styleOf = (s) => (RUNS.test(s) ? 'run' : SNEAKS.test(s) ? 'sneak' : 'walk');
  const collect = (tok) => {
    for (let i = 0; i < tok.length && scene.things.length < 4; i++) {
      const t = things.find((x) => x.parts.every((w, k) => tok[i + k] && (k < x.parts.length - 1 ? tok[i + k] === w : ending(tok[i + k], w) !== null)));
      if (t && !scene.things.includes(t.id)) scene.things.push(t.id);
    }
  };
  const PRONOUN = /^(সে|তিনি|সেও|তিনিও)$/;
  /** "তিনি" is an elder or somebody of rank, "সে" is not. */
  const meantBy = (tok) => {
    const honoured = tok.some((w) => /^তিনি/.test(w));
    return recent.find((p) => ELDERS.test(p.name) === honoured) || lastDoer;
  };
  let phone = null; // while somebody is on the phone: { holder, other }
  const onStage = (p) => p && stage.has(p);
  /** Told while people act. */
  const tellActs = (s, acts, focus) => {
    acts.forEach((a) => {
      const p = cast.find((c) => c.name === a.who);
      has(p);
      if (a.move === 'exit') {
        stage.delete(p);
        away.add(p);
      } else stage.add(p);
      recent = [p, ...recent.filter((x) => x !== p)];
    });
    pieces(s).forEach((say, i) => scene.beats.push({ who: 'narrator', say, ...(focus ? { focus: focus.name } : {}), ...(i === 0 && acts.length > 0 ? { acts } : {}) }));
  };
  const GROUP = /^(সবাই|সকলে|দুজন|দুজনে|দুজনেই|তারা|তাঁরা|উভয়ে)$/;

  for (const part of parts) {
    if (part.heading !== undefined) {
      const tok = tokens(part.heading);
      const place = placeIn(tok, true);
      time = TIMES.find(([, re]) => re.test(tok.join(' ')))?.[0] || 'day';
      weather = WEATHER.find(([, re]) => re.test(part.heading))?.[0] || 'clear';
      move(place && sceneIds.has(real(place)) ? real(place) : scene.scene);
      continue;
    }

    if (part.speech) {
      const around = tokens(`${part.lead} ${part.tail}`).join(' ');
      const found = peopleIn(around);
      if (!part.label) surroundings(around, found.tok, false, found.doers);
      collect(found.tok);
      if (PHONE_ON.test(around) && !phone) phone = { holder: recent.find(onStage) || found.doers[0], other: null };
      let who = part.label ? cast.find((p) => p.name === part.label) : found.doers[0];
      // "রান্নাঘর থেকে মায়ের কণ্ঠ ভেসে এল", "একটা কণ্ঠ বলল"
      const unseen = !part.label && !who && HEARD.test(around);
      if (unseen) {
        // "আমি সাকিব" says who it is, unless he is standing right here
        const says = tokens(part.speech);
        const self = cast.find((p) => !stage.has(p) && says.some((w, i) => /^আমি$/.test(w) && p.words.includes(says[i + 1])));
        who = found.others.at(-1) || self;
        if (!who) {
          who = cast.find((p) => p.name === STRANGER);
          if (!who) {
            who = { name: STRANGER, words: [], character: scary ? 'nishir-bhoot' : 'fokir-baba' };
            cast.push(who);
          }
        }
      }
      if (!who && !part.label) {
        const animal = animalWords(catalog).find((x) => found.tok.some((w) => isDoer.has(ending(w, x) ?? '-')));
        if (animal) {
          // Animals have no speaking part, their words are told
          tellIt(`${part.lead || ''} ${part.speech} ${part.tail || ''}`.trim());
          continue;
        }
        if (found.tok.some((w) => PRONOUN.test(w))) who = meantBy(found.tok);
        // Lines without a name go back and forth between two people
        else if (speakers.length === 2 && !around) who = speakers[0];
        // "ফিসফিস করে বললেন" is said by an elder, "বলল" is not
        else if (around) who = (/(লেন|ছেন|রেন)(\s|$)/.test(around) && recent.find((p) => ELDERS.test(p.name))) || lastDoer;
        else who = recent.find((p) => p !== speakers.at(-1)) || lastDoer;
      }
      if (!who) {
        tellIt(`${around} ${part.speech}`.trim());
        continue;
      }
      // The one at the other end of the line is heard, not seen
      if (phone && !phone.other && !stage.has(who) && who !== phone.holder) phone.other = who;
      const byPhone = phone && (unseen ? FROM_PHONE.test(around) : phone.other === who && !stage.has(who));
      if (unseen || byPhone) {
        if (part.lead && !part.label && unseen) tellIt(part.lead.replace(/[,:—–-]\s*$/, '।'));
        const holder = byPhone && onStage(phone.holder) ? phone.holder : null;
        const listening = [...stage].filter((p) => p !== who && p !== holder).map((p) => ({ who: p.name, do: 'shocked' }));
        pieces(part.speech).forEach((say, i) => scene.beats.push({
          who: who.name, do: 'voice', say, ...(byPhone ? { via: 'phone' } : {}),
          others: holder ? [{ who: holder.name, do: 'phone' }] : i === 0 && (scary || who.name === STRANGER) ? listening : [],
        }));
        if (!stage.has(who)) away.add(who);
        speakers = [...speakers.filter((p) => p !== who), who].slice(-2);
        continue;
      }
      const called = cast.find((p) => p !== who && stage.has(p) && p.words.includes(tokens(part.speech)[0]));
      const listener = called || found.others.find(onStage) || (found.doers[1] !== who && found.doers[1]) || recent.find((p) => p !== who && stage.has(p)) || [...stage].find((p) => p !== who);
      const toThem = listener && stage.has(listener) ? { to: listener.name } : {};
      const comes = WALKS.test(moving(around)) || COMES.test(around);
      // More than "রহিম হেসে বলল" is worth telling
      if (!part.label && (part.lead.length > 48 || (comes && stage.has(who)))) {
        tellActs(part.lead.replace(/[,:—–-]\s*$/, '।'), [{ who: who.name, ...(!stage.has(who) ? (arrives(who, comes) ? { move: 'enter' } : {}) : comes ? { move: 'go' } : {}), style: styleOf(around), ...toThem }], who);
      }
      const deed = deedsIn(around).find((d) => !['give', 'pickup', 'sit', 'sleep', 'dance', 'jump', 'drink-tea', 'clap'].includes(d.id));
      const mood = deed?.mood || looks.find(([, re]) => re.test(part.speech))?.[0];
      if (!stage.has(who) && arrives(who, comes)) beat(who, { do: 'enter', style: styleOf(around), ...toThem });
      const calls = phone && phone.holder === who && phone.other && !stage.has(phone.other);
      pieces(part.speech).forEach((say, i) => beat(who, { do: i === 0 && deed ? deed.id : calls ? 'phone' : /!$/.test(say) && mood === 'happy' ? 'happy' : 'talk', say, mood: mood || 'neutral', ...(calls ? {} : toThem) }));
      lastDoer = who;
      speakers = [...speakers.filter((p) => p !== who), who].slice(-2);
      continue;
    }

    const { tok, doers, others } = peopleIn(part.tell);
    const s = tok.join(' '); // punctuation must not hide a word
    // "স্ক্রিনে লেখা— মা": a name that is only written, and tells who is calling
    if (/(^|\s)(লেখা|লিখা)(\s|$)/.test(s) && !/(^|\s)(লেখা )(শুরু|শেষ|কর)/.test(s)) {
      if (phone) phone.other = [...doers, ...others][0] || phone.other;
      tellActs(part.tell, phone && onStage(phone.holder) ? [{ who: phone.holder.name, do: 'shocked' }] : [], phone?.holder);
      continue;
    }
    if (doers.length === 0 && lastDoer && tok.some((w) => PRONOUN.test(w))) doers.push(meantBy(tok));
    // "তার মুখে হাসি ফুটল" is about whoever was spoken of last
    if (doers.length === 0 && others.length === 0 && lastDoer && /(^|\s)(তার|তাঁর) (মুখ|চোখ|গলা|হাত|পা|শরীর|বুক|মন|সারা)/.test(s)) doers.push(lastDoer);
    const everyone = tok.some((w) => GROUP.test(w));
    if (doers.length === 0 && everyone) {
      // "দুজনে" are the two with names, not the ghost they run from
      const all = [...stage];
      const named = all.filter((p) => !roleWords.has(p.name));
      doers.push(...(tok.some((w) => /^দুজন/.test(w)) && all.length > 2 && named.length === 2 ? named : all));
    }
    const hero = recent.find(onStage);
    const party = recent.filter(onStage).slice(0, 2);
    const timeBefore = time;
    const moved = surroundings(s, tok, false, doers);
    collect(tok);
    const deeds = deedsIn(s);
    const style = styleOf(s);
    if (PHONE_OFF.test(s)) phone = null;
    else if (PHONE_ON.test(s) && !phone) phone = { holder: doers.find((p) => !ELDERS.test(p.name)) || doers[0] || hero, other: others.find((p) => !stage.has(p)) || null };

    if (RICKSHAW.test(s) && doers.length > 0) {
      const rider = doers.find((p) => p.character !== 'babul-mia') || doers[0];
      let driver = cast.find((p) => p.character === 'babul-mia');
      if (!driver && cast.length < MAX_CAST) {
        driver = { name: nfc('রিকশাচালক'), words: [nfc('রিকশাচালক')], character: 'babul-mia' };
        cast.push(driver);
      }
      if (driver && driver !== rider) {
        if (indoor.has(scene.scene)) move('town');
        tellIt(part.tell);
        beat(driver, { do: 'drive', with: [rider.name] });
        seen.add(rider);
        stage.delete(rider);
        stage.delete(driver);
        lastDoer = rider;
        continue;
      }
    }

    const leaving = !moved && LEAVES.test(s) && !COMES.test(s);
    const onWay = /(^|\s)(যাচ্ছিল|যাচ্ছিলেন|হাঁটছিল|হাঁটছিলেন|ফিরছিল|ফিরছিলেন|আসছিল|আসছিলেন)(\s|$)/.test(s);
    const walks = onWay || WALKS.test(moving(s));
    const comes = COMES.test(s);
    const there = !onWay && THERE.test(s);
    const active = doers.slice(0, 3);
    const fresh = scene.beats.length === 0;
    const acts = active.flatMap((p) => {
      const isNew = !stage.has(p);
      const deed = deeds.find((d) => d.id !== 'wave' || !leaving);
      const to = active.find((o) => o !== p && stage.has(o)) || others.find(onStage);
      const act = { who: p.name, style, ...(to ? { to: to.name } : {}), ...(deed ? { do: deed.id } : {}), ...(deed?.mood ? { mood: deed.mood } : {}) };
      if (leaving) return isNew && !fresh ? [] : [{ ...act, move: 'exit' }];
      // Whoever sits or stands there was there all along, others are seen coming in
      if (isNew) return [there && !(moved && GOES.test(moving(s))) ? act : arrives(p, comes || walks || /(^|\s)(হঠাৎ|দেখা দিল|হাজির)(\s|$)/.test(s)) ? { ...act, move: 'enter' } : act];
      return [walks && !(there && deed?.id === 'sit') ? { ...act, move: 'go' } : act];
    });
    // Into the next room comes also the one the story follows
    if (moved && time === timeBefore && !GOES.test(moving(s)) && !/(^|\s)(এদিকে|ওদিকে|অন্যদিকে)(\s|$)/.test(s)) {
      party.filter((p) => !active.includes(p)).forEach((p) => acts.push({ who: p.name, move: 'enter', style: 'walk' }));
    }
    // "মাকে জড়িয়ে ধরল": she is there too
    if (!phone && !leaving && !/মনে পড়|মনে কর|খুঁজ|স্বপ্ন|চিঠি/.test(s)) {
      others.filter((p) => !stage.has(p) && !away.has(p) && tok.some((w) => p.words.some((x) => ending(w, x) === 'কে'))).slice(0, 2).forEach((p) => acts.push({ who: p.name }));
    }
    if (active.length === 0 && FRIGHT.test(s)) [...stage].slice(0, 4).forEach((p) => acts.push({ who: p.name, do: 'shocked', mood: 'surprised' }));
    tellActs(part.tell, acts, others.find(onStage) || active[0]);
    if (doers.length > 0 && !(there && deeds.length === 0 && lastDoer && stage.has(lastDoer))) lastDoer = doers[0];
    else if (doers.length > 0) lastDoer = doers.at(-1);
  }

  const used = scenes.filter((x) => x.beats.length > 0);
  if (used.length === 0) return null;
  return {
    title: title || words(parts.find((p) => p.tell)?.tell || parts.find((p) => p.speech)?.speech || '').slice(0, 4).join(' ').replace(/[।,?!]+$/, ''),
    cast: cast.map((p) => ({ name: p.name, character: p.character })),
    scenes: used,
  };
}
