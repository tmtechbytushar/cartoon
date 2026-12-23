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
        <li>এখানে পেস্ট করে নিচের Connect বাটনে চাপুন।</li>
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
