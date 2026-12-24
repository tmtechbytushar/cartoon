// The second cast. Each line: id, Bangla name, English name, Bangla role, English role, gender, group,
// outfit, [shirt, lower cloth, accent], [skin, hair colour], hair style, and what makes the person special.
const SKIN = { a: '#f3c9a3', b: '#e9b283', c: '#dca06c', d: '#c98a55', e: '#ad6f42', f: '#8c5733' };
const HAIR = { k: '#1c1815', b: '#3b2418', g: '#8b8d94', w: '#e6e8ec', h: '#a8431f', y: '#d9a441', r: '#e0402a', p: '#7c3aed' };

const CAST = [
  // গ্রাম
  ['kalu-majhi', 'কালু মাঝি', 'Kalu Majhi', 'নৌকার মাঝি', 'Boatman', 'male', 'village', 'bare', ['#8c5733', '#1f6f8b', '#d9483b'], 'f k', 'short-wave', { headwear: 'gamcha', beard: 'stubble', build: 'strong' }],
  ['gofur-krishok', 'গফুর', 'Gofur', 'ধানচাষি', 'Rice Farmer', 'male', 'village', 'farmer', ['#e9e2d2', '#3f7a4a', '#f2c14e'], 'e k', 'short-wave', { headwear: 'mathal', beard: 'moustache' }],
  ['jasim-jele', 'জসিম', 'Jasim', 'জেলে', 'Fisherman', 'male', 'village', 'farmer', ['#5f8fb0', '#8a4b2a', '#f4d35e'], 'f k', 'curly', { beard: 'full' }],
  ['montu-kamar', 'মন্টু', 'Montu', 'কামার', 'Blacksmith', 'male', 'village', 'bare', ['#ad6f42', '#4a3b52', '#7a4a2a'], 'e k', 'bald', { beard: 'thick', build: 'strong', extras: ['apron'] }],
  ['haripada-kumar', 'হরিপদ', 'Haripada', 'কুমার', 'Potter', 'male', 'village', 'lungi-fatua', ['#b5653a', '#e8dcc4', '#8a3b1f'], 'd g', 'balding', { accessory: 'glasses', beard: 'moustache', age: 'elder' }],
  ['sobuj-rakhal', 'সবুজ', 'Sobuj', 'রাখাল ছেলে', 'Cowherd Boy', 'male', 'kids', 'farmer', ['#4fae5a', '#a8323f', '#f2c14e'], 'e k', 'boy-crop', { age: 'kid', headwear: 'gamcha', scale: 0.82 }],
  ['matobbor', 'মাতব্বর সাহেব', 'Matobbor', 'গ্রামের মাতব্বর', 'Village Headman', 'male', 'village', 'panjabi-pajama', ['#f4efe2', '#e8e2d2', '#a8741f'], 'c g', 'side-part', { beard: 'handlebar', build: 'fat', extras: ['scarf'] }],
  ['chowkidar', 'মকবুল চৌকিদার', 'Mokbul', 'চৌকিদার', 'Village Guard', 'male', 'village', 'police', ['#2f5c8a', '#26313f', '#f2c14e'], 'e k', 'short-wave', { headwear: 'pagri', hatColor: '#b8323f', beard: 'thick' }],
  ['lalon-baul', 'রসিক বাউল', 'Rosik Baul', 'বাউল শিল্পী', 'Baul Singer', 'male', 'village', 'robe', ['#f08a2c', '#f08a2c', '#fff1c9'], 'd k', 'long-male', { beard: 'long', headwear: 'pagri', hatColor: '#f5a742', extras: ['beads'] }],
  ['fokir-baba', 'ফকির বাবা', 'Fokir Baba', 'ফকির', 'Wandering Fakir', 'male', 'elder', 'robe', ['#2f7a55', '#2f7a55', '#e8d9a8'], 'd w', 'long-male', { beard: 'long', extras: ['beads'], age: 'elder' }],
  ['ghotok-pakhi', 'পাখি ভাই', 'Pakhi Bhai', 'ঘটক', 'Matchmaker', 'male', 'village', 'panjabi-pajama', ['#c9a7e0', '#f4efe2', '#7a3fa0'], 'c k', 'side-part', { headwear: 'nehru-cap', hatColor: '#2f2a3a', beard: 'goatee', accessory: 'glasses', build: 'slim' }],
  ['imam-saheb', 'ইমাম সাহেব', 'Imam Saheb', 'মসজিদের ইমাম', 'Imam', 'male', 'village', 'jubba', ['#f6f4ee', '#f6f4ee', '#b99b5a'], 'b k', 'buzz', { headwear: 'topi', hatColor: '#ffffff', beard: 'full' }],
  ['purohit', 'ঠাকুর মশাই', 'Thakur Moshai', 'পুরোহিত', 'Priest', 'male', 'village', 'robe', ['#fbf3df', '#fbf3df', '#e0552c'], 'b g', 'balding', { extras: ['tilak', 'beads'], age: 'elder' }],
  ['jorina', 'জরিনা', 'Jorina', 'গৃহকর্মী', 'House Help', 'female', 'village', 'saree', ['#5a7a3a', '#c9803a', '#f3e2b0'], 'e k', 'neat-bun', {}],
  ['moyna', 'ময়না', 'Moyna', 'গ্রামের কিশোরী', 'Village Teen', 'female', 'village', 'kameez', ['#e0567a', '#f7e3b0', '#2f9f8a'], 'c k', 'braid', { scale: 0.92 }],
  ['rokeya-khala', 'রোকেয়া খালা', 'Rokeya Khala', 'খালা', 'Auntie', 'female', 'village', 'saree', ['#3b5aa0', '#5f8fd0', '#f4e08a'], 'c k', 'neat-bun', { headwear: 'ghomta', hatColor: '#5f8fd0' }],
  ['komola', 'কমলা', 'Komola', 'ফুলওয়ালি', 'Flower Seller', 'female', 'village', 'saree', ['#2f8a4a', '#f59e2c', '#d92d4a'], 'd k', 'neat-bun', { headwear: 'flowers' }],
  // শহর ও পেশা
  ['driver-shafiq', 'শফিক ড্রাইভার', 'Shafiq', 'বাসচালক', 'Bus Driver', 'male', 'work', 'polo', ['#3f6f5a', '#3a3f4a', '#e8dcb4'], 'd k', 'short-wave', { headwear: 'cap', hatColor: '#a8323f', beard: 'thick', build: 'fat' }],
  ['helper-liton', 'লিটন', 'Liton', 'বাসের হেলপার', 'Bus Helper', 'male', 'work', 'tshirt', ['#f0c23c', '#2f4a7a', '#d9402c'], 'e k', 'curly', { build: 'slim', scale: 0.94 }],
  ['delivery-rony', 'রনি', 'Rony', 'ডেলিভারি ম্যান', 'Delivery Man', 'male', 'work', 'hoodie', ['#e0337a', '#26303f', '#ffffff'], 'c k', 'short-wave', { headwear: 'helmet', hatColor: '#e0337a', extras: ['bag'] }],
  ['engineer-tanvir', 'তানভীর', 'Tanvir', 'ইঞ্জিনিয়ার', 'Engineer', 'male', 'work', 'worker', ['#7fb0d8', '#3a4660', '#f59e2c'], 'b k', 'short-wave', { headwear: 'helmet', hatColor: '#f8fafc', accessory: 'glasses' }],
  ['rajmistri-kuddus', 'কুদ্দুস', 'Kuddus', 'রাজমিস্ত্রি', 'Mason', 'male', 'work', 'worker', ['#8a6a4a', '#4a5a6a', '#c8e02c'], 'f k', 'short-wave', { headwear: 'helmet', hatColor: '#ffd23c', beard: 'moustache' }],
  ['fireman-rubel', 'রুবেল', 'Rubel', 'ফায়ার সার্ভিস কর্মী', 'Firefighter', 'male', 'work', 'fire', ['#c8362c', '#8f2620', '#f4dc3c'], 'c k', 'short-wave', { headwear: 'fire-helmet', hatColor: '#d9302a', build: 'strong' }],
  ['captain-sabbir', 'ক্যাপ্টেন সাব্বির', 'Captain Sabbir', 'সেনা অফিসার', 'Army Officer', 'male', 'work', 'army', ['#5f6b3a', '#56613a', '#d9c48a'], 'c k', 'buzz', { headwear: 'army-cap', build: 'strong' }],
  ['pilot-zaman', 'পাইলট জামান', 'Pilot Zaman', 'পাইলট', 'Pilot', 'male', 'work', 'pilot', ['#1f2c4f', '#1c2540', '#f2c14e'], 'b k', 'short-wave', { headwear: 'pilot-cap', hatColor: '#f4f6fa' }],
  ['advocate-hasan', 'অ্যাডভোকেট হাসান', 'Advocate Hasan', 'উকিল', 'Lawyer', 'male', 'work', 'lawyer', ['#201d28', '#2a2733', '#ffffff'], 'c k', 'side-part', { beard: 'moustache', accessory: 'glasses' }],
  ['judge-saheb', 'বিচারক সাহেব', 'Judge Saheb', 'বিচারক', 'Judge', 'male', 'elder', 'lawyer', ['#5a1f2a', '#2a2430', '#ffffff'], 'b w', 'side-part', { beard: 'thick', accessory: 'glasses', age: 'elder', build: 'fat' }],
  ['chef-tomal', 'শেফ তমাল', 'Chef Tomal', 'বাবুর্চি', 'Chef', 'male', 'work', 'chef', ['#ffffff', '#3a3f4a', '#e0402c'], 'c k', 'short-wave', { headwear: 'chef', beard: 'handlebar', build: 'fat' }],
  ['photographer-joy', 'জয়', 'Joy', 'ফটোগ্রাফার', 'Photographer', 'male', 'city', 'polo', ['#2f8a8a', '#4a3f36', '#f4e8c8'], 'c k', 'long-male', { beard: 'goatee', extras: ['camera'] }],
  ['youtuber-shanto', 'শান্ত', 'Shanto', 'ইউটিউবার', 'YouTuber', 'male', 'city', 'hoodie', ['#7c3aed', '#1f2937', '#22d3ee'], 'b b', 'mohawk', { extras: ['sunglasses'] }],
  ['rocker-ayub', 'রকি', 'Rocky', 'ব্যান্ডের গায়ক', 'Band Singer', 'male', 'city', 'jacket', ['#2a2630', '#2f3a52', '#e8e2d2'], 'c b', 'long-male', { extras: ['sunglasses'], beard: 'stubble' }],
  ['cricketer-shihab', 'শিহাব', 'Shihab', 'ক্রিকেটার', 'Cricketer', 'male', 'city', 'jersey', ['#0f7a4a', '#0f7a4a', '#e0303c'], 'c k', 'short-wave', { headwear: 'cap', hatColor: '#0f7a4a', beard: 'stubble', build: 'strong' }],
  ['footballer-rakib', 'রাকিব', 'Rakib', 'ফুটবলার', 'Footballer', 'male', 'city', 'jersey', ['#7ec4f0', '#ffffff', '#ffffff'], 'e k', 'flat', {}],
  ['chowdhury-saheb', 'চৌধুরী সাহেব', 'Chowdhury Saheb', 'বড় ব্যবসায়ী', 'Business Tycoon', 'male', 'city', 'formal', ['#4a2f5a', '#3a2548', '#f2c14e'], 'b g', 'balding', { build: 'fat', beard: 'thick' }],
  ['gunda-kala', 'কালা জাহাঙ্গীর', 'Kala Jahangir', 'মাস্তান', 'Gangster', 'male', 'city', 'jacket', ['#5a2320', '#23262f', '#1c1c22'], 'e k', 'buzz', { extras: ['scar'], beard: 'stubble', build: 'strong', scale: 1.06 }],
  ['chor-potla', 'পটলা চোর', 'Potla Chor', 'ছিঁচকে চোর', 'Petty Thief', 'male', 'city', 'tshirt', ['#2c2c36', '#3b3b48', '#f1f1f1'], 'd k', 'short-wave', { extras: ['mask'], headwear: 'wool-cap', hatColor: '#2c2c36', build: 'slim', scale: 0.95 }],
  ['neta-bhai', 'নেতা ভাই', 'Neta Bhai', 'রাজনীতিবিদ', 'Politician', 'male', 'city', 'panjabi-pajama', ['#ffffff', '#f4efe2', '#1f7a4c'], 'c k', 'side-part', { extras: ['garland'], beard: 'thick', build: 'fat' }],
  ['dakpion', 'রমজান ডাকপিয়ন', 'Ramjan', 'ডাকপিয়ন', 'Postman', 'male', 'work', 'polo', ['#c9a05a', '#8a6a3a', '#a8323f'], 'd g', 'short-wave', { headwear: 'cap', hatColor: '#a8323f', extras: ['bag'], accessory: 'glasses' }],
  ['bigganee', 'বিজ্ঞানী বটু', 'Professor Botu', 'পাগলা বিজ্ঞানী', 'Mad Scientist', 'male', 'city', 'doctor-coat', ['#ffffff', '#4a5568', '#8be0c8'], 'a w', 'curly', { accessory: 'glasses', beard: 'handlebar', age: 'elder', build: 'slim' }],
  ['anwar-sir', 'আনোয়ার স্যার', 'Anwar Sir', 'কলেজের শিক্ষক', 'College Teacher', 'male', 'city', 'sweater', ['#8a5a3a', '#4a4f5a', '#f2c98a'], 'c g', 'side-part', { accessory: 'glasses' }],
  ['tourist-david', 'ডেভিড', 'David', 'বিদেশি পর্যটক', 'Foreign Tourist', 'male', 'city', 'tshirt', ['#6fb7e0', '#b89a6a', '#ffffff'], 'a y', 'modern-spike', { extras: ['camera'], beard: 'full' }],
  ['student-nila', 'নীলা', 'Nila', 'বিশ্ববিদ্যালয়ের ছাত্রী', 'University Student', 'female', 'city', 'kurti', ['#1f8a9a', '#2f3f66', '#ffd45c'], 'b b', 'ponytail', { extras: ['bag'] }],
  ['nurse-salma', 'নার্স সালমা', 'Nurse Salma', 'নার্স', 'Nurse', 'female', 'work', 'nurse', ['#e4f3f8', '#e4f3f8', '#1f9ab0'], 'c k', 'neat-bun', { headwear: 'nurse-cap' }],
  ['si-ruma', 'এসআই রুমা', 'SI Ruma', 'নারী পুলিশ', 'Policewoman', 'female', 'work', 'police', ['#2c5a94', '#1f2c4a', '#f2c14e'], 'c k', 'neat-bun', { headwear: 'beret', hatColor: '#1f2c4a', plain: true }],
  ['advocate-shirin', 'অ্যাডভোকেট শিরীন', 'Advocate Shirin', 'উকিল', 'Lawyer', 'female', 'work', 'lawyer', ['#201d28', '#2a2733', '#ffffff'], 'b k', 'bob', { accessory: 'glasses' }],
  ['bimanbala-tina', 'টিনা', 'Tina', 'বিমানবালা', 'Air Hostess', 'female', 'work', 'formal', ['#b8274a', '#8a1c38', '#f2c14e'], 'a k', 'neat-bun', { headwear: 'beret', hatColor: '#b8274a', extras: ['scarf'] }],
  ['khelowar-jui', 'জুঁই', 'Jui', 'নারী ক্রিকেটার', 'Woman Cricketer', 'female', 'city', 'jersey', ['#0f7a4a', '#0f7a4a', '#e0303c'], 'd k', 'ponytail', { plain: true }],
  ['ayesha', 'আয়েশা', 'Ayesha', 'কলেজের ছাত্রী', 'College Student', 'female', 'city', 'kurti', ['#8a6fc0', '#e8e0f4', '#f7d9e6'], 'b k', 'none', { headwear: 'hijab', hatColor: '#d9b8e8' }],
  ['boro-apa', 'হালিমা খালা', 'Halima Khala', 'পাড়ার খালা', 'Neighbour Auntie', 'female', 'village', 'burqa', ['#2f2c3a', '#2f2c3a', '#b99b5a'], 'c k', 'none', { headwear: 'niqab', hatColor: '#2f2c3a' }],
  ['principal-madam', 'প্রিন্সিপাল ম্যাডাম', 'Principal Madam', 'প্রধান শিক্ষিকা', 'Principal', 'female', 'elder', 'saree', ['#7a2f4a', '#d9c7a8', '#8a2f3f'], 'b g', 'elder-bun', { accessory: 'glasses', age: 'elder' }],
  ['nayika-purnima', 'পূর্ণা', 'Purna', 'সিনেমার নায়িকা', 'Film Heroine', 'female', 'city', 'lehenga', ['#d92d7a', '#7a1f6a', '#ffd45c'], 'a b', 'wavy', { headwear: 'tikli' }],
  ['dancer-mou', 'মৌ', 'Mou', 'নৃত্যশিল্পী', 'Dancer', 'female', 'festive', 'lehenga', ['#1f8a7a', '#e0562c', '#ffd45c'], 'c k', 'braid', { headwear: 'flowers' }],
  ['garments-shathi', 'সাথী', 'Shathi', 'গার্মেন্টস কর্মী', 'Garment Worker', 'female', 'work', 'kameez', ['#3f8fd0', '#f4efe2', '#f08a5a'], 'd k', 'braid', { extras: ['id-card'] }],
  ['rannar-bua', 'রহিমন বুয়া', 'Rahimon', 'রাঁধুনি', 'Cook', 'female', 'work', 'saree', ['#8a3f2a', '#e0a53c', '#7a2a1a'], 'e g', 'elder-bun', { build: 'fat', extras: ['apron'] }],
  ['coder-mitu', 'মিতু', 'Mitu', 'প্রোগ্রামার', 'Programmer', 'female', 'city', 'hoodie', ['#2f9f7a', '#2a3550', '#ffffff'], 'b k', 'bob', { accessory: 'glasses' }],
  ['stylish-lamia', 'লামিয়া', 'Lamia', 'ফ্যাশন মডেল', 'Fashion Model', 'female', 'city', 'jacket', ['#e8c33c', '#2f3a52', '#ffffff'], 'a h', 'curly-long', { extras: ['sunglasses'] }],
  ['mota-khala', 'মোটা খালা', 'Shopkeeper Auntie', 'দোকানদার খালা', 'Shopkeeper', 'female', 'village', 'kameez', ['#c04a8a', '#f0d9e6', '#5fc0a0'], 'd k', 'bun-flower', { build: 'fat' }],
  // পরিবার
  ['nana-bhai', 'নানাভাই', 'Nana', 'নানা', 'Grandfather', 'male', 'elder', 'sweater', ['#3f6a8a', '#6a5f56', '#f2d9a0'], 'b w', 'balding', { accessory: 'glasses', beard: 'thick', age: 'elder' }],
  ['nanu', 'নানু', 'Nanu', 'নানি', 'Grandmother', 'female', 'elder', 'saree', ['#d8dce6', '#f4f2ec', '#5a7ab0'], 'b w', 'elder-bun', { headwear: 'ghomta', hatColor: '#f4f2ec', accessory: 'glasses', age: 'elder', scale: 0.92 }],
  ['tutul', 'টুটুল', 'Tutul', 'দুষ্টু ছেলে', 'Naughty Boy', 'male', 'kids', 'dungaree', ['#f05a4a', '#3f7ac0', '#ffd45c'], 'b k', 'boy-crop', { age: 'kid', scale: 0.72 }],
  ['putul', 'পুতুল', 'Putul', 'ছোট্ট মেয়ে', 'Little Girl', 'female', 'kids', 'frock', ['#f48fb8', '#f48fb8', '#ffffff'], 'a b', 'pigtails', { age: 'kid', scale: 0.7 }],
  ['hafez-yusuf', 'ইউসুফ', 'Yusuf', 'মাদ্রাসার ছাত্র', 'Madrasa Student', 'male', 'kids', 'jubba', ['#dff0ea', '#dff0ea', '#3f8a6a'], 'c k', 'buzz', { age: 'kid', headwear: 'topi', hatColor: '#ffffff', scale: 0.78 }],
  ['motu', 'মটু', 'Motu', 'পেটুক ছেলে', 'Foodie Boy', 'male', 'kids', 'tshirt', ['#ff9f3c', '#3f5a8a', '#ffffff'], 'b k', 'boy-crop', { age: 'kid', build: 'fat', scale: 0.8 }],
  ['bidyut', 'বিদ্যুৎ', 'Bidyut', 'খুদে বিজ্ঞানী', 'Little Genius', 'male', 'kids', 'suspenders', ['#ffffff', '#6a4a9a', '#d9304a'], 'b b', 'curly', { age: 'kid', accessory: 'glasses', scale: 0.77 }],
  ['jhumu', 'ঝুমু', 'Jhumu', 'স্কুলের মেয়ে', 'School Girl', 'female', 'kids', 'frock', ['#f2c23c', '#f2c23c', '#3f8fd0'], 'c k', 'bob', { age: 'kid', scale: 0.78 }],
  ['tokai-badsha', 'বাদশা', 'Badsha', 'পথশিশু', 'Street Child', 'male', 'kids', 'farmer', ['#b8a890', '#5a6a7a', '#d0a060'], 'f b', 'curly', { age: 'kid', build: 'slim', scale: 0.78 }],
  // উৎসব
  ['bor-shahriar', 'শাহরিয়ার', 'Shahriar', 'শেরওয়ানি পরা বর', 'Groom in Sherwani', 'male', 'festive', 'sherwani', ['#f3e4c0', '#b8283c', '#b8872a'], 'b k', 'short-wave', { headwear: 'royal-pagri', hatColor: '#c42a42', extras: ['roses'] }],
  ['bou-anika', 'আনিকা', 'Anika', 'লাল শাড়ির কনে', 'Bride in Red', 'female', 'festive', 'lehenga', ['#c41f3c', '#c41f3c', '#ffcf4a'], 'a k', 'neat-bun', { headwear: 'ghomta', hatColor: '#d62a48', extras: ['nosering'] }],
  ['holud-konna', 'হলুদিয়া', 'Holudia', 'গায়ে হলুদের কনে', 'Holud Bride', 'female', 'festive', 'saree', ['#e0561f', '#ffd23c', '#e0402c'], 'b k', 'braid', { headwear: 'flowers' }],
  // রূপকথা ও ভূত
  ['raja', 'রাজা মশাই', 'The King', 'রাজা', 'King', 'male', 'fantasy', 'royal', ['#8a1f3a', '#5a1f6a', '#ffd35a'], 'b g', 'long-male', { headwear: 'crown', beard: 'full', build: 'fat', cape: '#b0203c' }],
  ['rani', 'রানি মা', 'The Queen', 'রানি', 'Queen', 'female', 'fantasy', 'lehenga', ['#6a2f9a', '#3f1f7a', '#ffd35a'], 'a k', 'wavy', { headwear: 'crown', cape: '#8a3fc0' }],
  ['rajkumar', 'রাজকুমার', 'The Prince', 'রাজকুমার', 'Prince', 'male', 'fantasy', 'sherwani', ['#2f6fc0', '#f4efe2', '#ffd35a'], 'a b', 'long-male', { headwear: 'royal-pagri', hatColor: '#f4d06a', cape: '#1f4a8a' }],
  ['rajkumari', 'রাজকুমারী', 'The Princess', 'রাজকুমারী', 'Princess', 'female', 'fantasy', 'lehenga', ['#f48fc0', '#fbc6de', '#ffe27a'], 'a h', 'wavy', { headwear: 'tiara' }],
  ['jadukar', 'জাদুকর মায়াজাল', 'The Magician', 'জাদুকর', 'Magician', 'male', 'fantasy', 'formal', ['#24202e', '#1c1a26', '#d9304a'], 'b k', 'side-part', { headwear: 'top-hat', hatColor: '#24202e', beard: 'handlebar', cape: '#a81f3a' }],
  ['joker', 'হাসু জোকার', 'Hasu the Clown', 'সার্কাসের জোকার', 'Circus Clown', 'male', 'fantasy', 'clown', ['#ffd23c', '#3f8fe0', '#e0402c'], 'a r', 'curly', { extras: ['clown-face'], headwear: 'bowler', hatColor: '#3f8fe0' }],
  ['super-bangla', 'সুপার বাংলা', 'Super Bangla', 'সুপারহিরো', 'Superhero', 'male', 'fantasy', 'hero', ['#0f7a4a', '#c8234a', '#ffd35a'], 'c k', 'modern-spike', { cape: '#d9263c', extras: ['mask'], build: 'strong', scale: 1.06 }],
  ['petni', 'শাঁকচুন্নি', 'Shakchunni', 'পেত্নি', 'Female Ghost', 'female', 'fantasy', 'ghost', ['#f2f0ea', '#c9b8b0', '#ff4a5a'], 'x k', 'short-wave', { colors: { skin: '#b9c9b4', hair: '#15131c' } }],
  ['jinn', 'প্রদীপের দৈত্য', 'Lamp Genie', 'প্রদীপের জিন', 'Genie', 'male', 'fantasy', 'ghost', ['#2f8fd9', '#2f6fc0', '#ffe27a'], 'x k', 'bald', { colors: { skin: '#5fb8ee', hair: '#16264a' }, age: 'adult', beard: 'goatee', headwear: 'pagri', hatColor: '#f2a72c', build: 'strong', scale: 1.14 }],
  ['daini-buri', 'ডাইনি বুড়ি', 'The Witch', 'ডাইনি', 'Witch', 'female', 'fantasy', 'burqa', ['#4a2f6a', '#4a2f6a', '#9ae04a'], 'x w', 'wavy', { colors: { skin: '#a9c77a', hair: '#d9dbe0' }, headwear: 'mitre', hatColor: '#3a2456', age: 'elder', plain: true, scale: 0.95 }],
];

// The first cast, for the same groups
const FIRST = {
  rahim: 'village', rima: 'village', arafat: 'city', nadia: 'city', 'karim-chacha': 'elder', 'shila-apa': 'work', rafi: 'kids', tania: 'kids', sajid: 'city', dadi: 'elder',
  'dr-kamal': 'work', 'inspector-masud': 'work', 'abdul-dada': 'elder', 'babul-mia': 'work', 'imran-dulha': 'festive', 'dr-farhana': 'work', 'maya-bou': 'festive',
  'nusrat-reporter': 'work', 'fatema-apa': 'village', mimi: 'kids', 'nishir-bhoot': 'fantasy',
};

const PITCH = { male: 0.95, female: 1.1 };

const MORE_CHARACTERS = CAST.map(([id, nameBn, name, roleBn, role, gender, group, outfitStyle, [top, bottom, accent], look, hairStyle, o]) => {
  const [skin, hair] = look.split(' ');
  const kid = o.age === 'kid';
  const elder = o.age === 'elder';
  const pick = ({ age, build, headwear, hatColor, beard, extras, cape, plain }) => ({ age, build, headwear, hatColor, beard, extras, cape, plain });
  const special = Object.fromEntries(Object.entries(pick(o)).filter(([, v]) => v !== undefined));
  return {
    id, name, nameBn, role, roleBn, gender, group, outfitStyle,
    defaultColors: { skin: SKIN[skin] || SKIN.c, hair: HAIR[hair], top, bottom, accent, ...o.colors },
    hairStyle,
    accessory: o.accessory || 'none',
    ...special,
    defaultScale: o.scale || (kid ? 0.78 : gender === 'female' ? 0.96 : elder ? 0.97 : 1),
    voicePreset: {
      pitchRate: kid ? 1.25 : elder ? PITCH[gender] - 0.08 : PITCH[gender],
      label: kid ? 'Child' : elder ? 'Elder' : gender === 'female' ? 'Female' : 'Male',
    },
  };
});

module.exports = { MORE_CHARACTERS, FIRST_GROUPS: FIRST };
