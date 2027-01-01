import React from 'react';

const Link = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

export function OpenRouterGuide() {
  return (
    <details className="key-guide">
      <summary>কীভাবে key পাবেন? (ধাপে ধাপে)</summary>
      <ol>
        <li>
          <Link href="https://openrouter.ai/settings/keys">openrouter.ai/settings/keys</Link> খুলুন। Google
          বা ইমেইল দিয়ে অ্যাকাউন্ট খুলে লগইন করুন।
        </li>
        <li>নতুন key তৈরির বাটনে চাপুন, যেকোনো একটা নাম দিন (যেমন ToonGram) আর তৈরি করুন।</li>
        <li>
          <code>sk-or-v1-</code> দিয়ে শুরু key-টা সাথে সাথে কপি করুন। এটা <b>একবারই</b> দেখায়, হারালে
          নতুন key বানাতে হবে।
        </li>
        <li>এখানে পেস্ট করে নিচের "যাচাই করে সেভ করুন" বাটনে চাপুন।</li>
        <li>
          <b>Fish Audio S3 Pro (ফ্রি)</b> নিজে থেকেই বাছাই হয়ে যাবে। এরপর চরিত্রের সংলাপ লিখে ভয়েস তৈরি
          করুন।
        </li>
      </ol>
      <p>
        ফ্রি মডেলের সীমা: মিনিটে ২০টি, দিনে ৫০টি। OpenRouter-এ মোট ১০ ক্রেডিট কেনা থাকলে দিনে ১,০০০টি।
        নামের পাশে FREE না থাকলে সেই মডেলে টাকা কাটে।
      </p>
    </details>
  );
}

export function DriveGuide({ redirectUri }) {
  return (
    <details className="key-guide">
      <summary>Client secret কোথায় পাবেন? (ধাপে ধাপে)</summary>
      <ol>
        <li>
          <Link href="https://console.cloud.google.com/apis/library/drive.googleapis.com">Google Drive API</Link> খুলে, সাইটের
          লগইন যে প্রজেক্টে আছে সেটা বেছে <b>Enable</b> চাপুন।
        </li>
        <li>
          <Link href="https://console.cloud.google.com/apis/credentials">Credentials</Link> পাতায় সাইটের <b>Web application</b> client-টা খুলুন।
        </li>
        <li>
          <b>Authorized redirect URIs</b>-এ এই ঠিকানাটা হুবহু যোগ করে Save চাপুন: <code style={{ wordBreak: 'break-all' }}>{redirectUri}</code>
        </li>
        <li>
          একই পাতা থেকে <b>Client secret</b> কপি করে নিচে বসান। পুরোনোটা আর দেখা না গেলে <b>Add secret</b> চেপে নতুন বানান।
        </li>
        <li>সেভ করে "Google Drive যুক্ত করুন" চাপুন আর Google-এর পাতায় অনুমতি দিন।</li>
      </ol>
      <p>
        Google Cloud-এর <b>Audience</b> পাতায় অ্যাপ <b>In production</b> থাকতে হবে। Testing থাকলে ৭ দিন পরপর অনুমতি শেষ হয়ে যায়।
      </p>
    </details>
  );
}

export function AdsenseGuide() {
  return (
    <details className="key-guide">
      <summary>কীভাবে চালু করবেন? (ধাপে ধাপে)</summary>
      <ol>
        <li>
          <Link href="https://adsense.google.com/start/">adsense.google.com</Link> খুলে নিজের Google অ্যাকাউন্ট
          দিয়ে AdSense অ্যাকাউন্ট খুলুন।
        </li>
        <li>
          Account তথ্যে <code>pub-</code> দিয়ে শুরু ১৬ সংখ্যার Publisher ID পাবেন। এখানে বসিয়ে সেভ করুন।
        </li>
        <li>
          AdSense-এর <b>Sites</b>-এ আপনার সাইট যোগ করুন। যাচাইয়ে <b>Meta tag</b> বা <b>ads.txt</b> বাছুন, দুটোই
          সাইট নিজে থেকে বসিয়ে দেয়। তারপর অনুমোদনের অনুরোধ পাঠান।
        </li>
        <li>
          অনুমোদন এলে <b>Ads → By ad unit → Display ads</b> থেকে দুটো ad unit বানান: একটা খোলা পাতার, একটা স্টুডিওর।
          Google যে কোড দেখায়, পুরোটাই নিচের ঘরে পেস্ট করতে পারেন।
        </li>
        <li>"বিজ্ঞাপন দেখাও" চালু করে সেভ করুন।</li>
      </ol>
      <p>
        <b>নিজের বিজ্ঞাপনে কখনো ক্লিক করবেন না</b>, কাউকে করতেও বলবেন না। এতে অ্যাকাউন্ট বন্ধ হয়ে যায়। আপনার
        দর্শকের বড় অংশ শিশু হলে AdSense-এ সেটা জানিয়ে দিন।
      </p>
    </details>
  );
}

export function SearchConsoleGuide({ siteUrl }) {
  return (
    <details className="key-guide">
      <summary>Google-এ সাইট কীভাবে তুলবেন? (ধাপে ধাপে)</summary>
      <ol>
        <li>
          <Link href="https://search.google.com/search-console">search.google.com/search-console</Link> খুলে নিজের
          Google অ্যাকাউন্ট দিয়ে ঢুকুন।
        </li>
        <li>
          <b>URL prefix</b> ঘরে <code>{siteUrl}</code> লিখে Continue চাপুন।
        </li>
        <li>
          যাচাইয়ের উপায় থেকে <b>HTML tag</b> খুলে কোডটা কপি করুন। নিচের ঘরে পেস্ট করে <b>সেভ করুন</b>, তারপর
          Search Console-এ ফিরে <b>Verify</b> চাপুন।
        </li>
        <li>
          বাঁ পাশের <b>Sitemaps</b>-এ গিয়ে <code>sitemap.xml</code> লিখে Submit করুন।
        </li>
        <li>
          ওপরের খোঁজার ঘরে নিজের একটা পাতার লিঙ্ক দিয়ে <b>Request indexing</b> চাপলে Google-কে আগে দেখতে বলা হয়।
        </li>
      </ol>
      <p>Google-এ আসতে কয়েক দিন থেকে কয়েক সপ্তাহ লাগতে পারে। কত নম্বরে দেখাবে, সেটা কেউ নিশ্চিত করে বলতে পারে না।</p>
    </details>
  );
}

export function PollinationsGuide() {
  return (
    <details className="key-guide">
      <summary>কীভাবে key পাবেন? (ধাপে ধাপে)</summary>
      <ol>
        <li>
          <Link href="https://enter.pollinations.ai/keys">enter.pollinations.ai/keys</Link> খুলে লগইন করুন।
        </li>
        <li>
          নতুন একটা <b>Secret key</b> বানান। নিরাপত্তার জন্য key-তে ছোট একটা বাজেট বেঁধে দিন।
        </li>
        <li>
          <code>sk_</code> দিয়ে শুরু key-টা কপি করে নিচে পেস্ট করুন। <code>pk_</code> দিয়ে শুরু key এখানে চলে না।
        </li>
        <li>
          ওদের <b>Quests</b> থেকে ফ্রি Pollen নিন, যেমন প্রথম key বানালেই কিছু পাওয়া যায়। ফ্রি মডেল Pollen কাটে না,
          তবে অ্যাকাউন্টে অল্প Pollen থাকতে হয়।
        </li>
      </ol>
      <p>key কাউকে দেবেন না। হারিয়ে গেলে বা কেউ জেনে গেলে ওই পাতা থেকেই মুছে নতুন বানান।</p>
    </details>
  );
}

export function AzureGuide() {
  return (
    <details className="key-guide">
      <summary>কীভাবে key পাবেন? (ধাপে ধাপে)</summary>
      <ol>
        <li>
          <Link href="https://portal.azure.com/#create/Microsoft.CognitiveServicesSpeechServices">
            Azure Portal-এর Speech service পেজ
          </Link>{' '}
          খুলুন। Microsoft অ্যাকাউন্ট দিয়ে লগইন করুন। নতুন হলে যাচাইয়ের জন্য কার্ড চাইতে পারে।
        </li>
        <li>
          Resource group-এ নতুন একটা নাম দিন, Region দিন <b>Central India</b>, নিচে যেকোনো একটা নাম লিখুন।
        </li>
        <li>
          Pricing tier দিন <b>Free F0</b>। অন্যটা নিলে টাকা কাটতে পারে।
        </li>
        <li>
          <b>Review + create</b>, তারপর <b>Create</b> চাপুন। শেষ হলে <b>Go to resource</b> চাপুন।
        </li>
        <li>
          <b>Keys and Endpoint</b> খুলে <b>KEY 1</b> আর <b>Location/Region</b> কপি করুন।
        </li>
        <li>এখানে key পেস্ট করুন, Region মিলিয়ে নিন, তারপর যাচাই করে সেভ করুন।</li>
      </ol>
      <p>Free F0-তে মাসে ৫ লাখ অক্ষর ফ্রি। বাংলাদেশি নারী ও পুরুষ দুই রকম ভয়েসই আছে।</p>
    </details>
  );
}

export function CartesiaGuide() {
  return (
    <details className="key-guide">
      <summary>কীভাবে key পাবেন? (ধাপে ধাপে)</summary>
      <ol>
        <li>
          <Link href="https://play.cartesia.ai/keys">play.cartesia.ai/keys</Link> খুলুন, অ্যাকাউন্ট খুলে লগইন
          করুন।
        </li>
        <li>নতুন API key তৈরি করে একটা নাম দিন (যেমন ToonGram)।</li>
        <li>
          <code>sk_car_</code> দিয়ে শুরু key-টা কপি করুন।
        </li>
        <li>এখানে পেস্ট করে যাচাই করে সেভ করুন।</li>
        <li>"ভয়েস মডেল" তালিকা থেকে Cartesia Sonic বাছুন।</li>
      </ol>
      <p>
        ফ্রি প্ল্যানে মাসে ২০,০০০ অক্ষর (প্রায় ২৭ মিনিট)। <b>ফ্রি প্ল্যানের ভয়েস ব্যবসার কাজে ব্যবহার করা যায়
        না</b>, তার জন্য মাসে ৫ ডলার থেকে পেইড প্ল্যান লাগে।
      </p>
    </details>
  );
}
