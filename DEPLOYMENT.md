# Live Deployment Guide — `https://cartoon.mehmedit.com`

এই গাইড অনুসরণ করে খুব সহজেই **ToonGram 2D Studio** আপনার সাবডোমেইন **`https://cartoon.mehmedit.com`**-এ লাইভ করতে পারবেন।

---

## ধাপ ১: Google Cloud Console থেকে `GOOGLE_CLIENT_ID` তৈরি করা (Continue with Google-এর জন্য)

১. ভিজিট করুন: https://console.cloud.google.com/apis/credentials
২. নতুন প্রজেক্ট তৈরি করুন বা আগের প্রজেক্ট সিলেক্ট করুন।
৩. **OAuth consent screen**-এ অ্যাপের নাম দিন `ToonGram 2D` এবং User Type দিন **External**।
৪. **Credentials → + Create Credentials → OAuth client ID** সিলেক্ট করুন:
   - **Application type**: `Web application`
   - **Name**: `ToonGram cartoon.mehmedit.com`
   - **Authorized JavaScript origins**-এ নিচের URL যোগ করুন:
     - `https://cartoon.mehmedit.com`
     - *(লোকাল পিসিতে টেস্ট করার জন্য)*: `http://localhost:4000` এবং `http://localhost:5173`
   - **Authorized redirect URIs**-এ যোগ করুন:
     - `https://cartoon.mehmedit.com`
৫. **Create**-এ ক্লিক করলে একটি **Client ID** পাবেন (`xxxxx.apps.googleusercontent.com`)। এটি কপি করে রাখুন।

---

## ধাপ ২: `.env` ফাইল কনফিগার করা

প্রজেক্টের মূল ফোল্ডারে `.env.example` কপি করে `.env` নামে সেভ করুন এবং আপনার Google Client ID বসান:

```env
NODE_ENV=production
PORT=4000
PUBLIC_DOMAIN=cartoon.mehmedit.com
PUBLIC_URL=https://cartoon.mehmedit.com
GOOGLE_CLIENT_ID=আপনার-ক্লায়েন্ট-আইডি.apps.googleusercontent.com
```

---

## ধাপ ৩: `cartoon.mehmedit.com`-এ লাইভ করার মাধ্যমসমূহ

### পদ্ধতি A: VPS (Ubuntu / Debian + Nginx + PM2 + Free SSL)
১. আপনার ডোমেইন DNS প্যানেলে (যেমন Cloudflare বা Namecheap) একটি **A Record** যোগ করুন:
   - **Type**: `A`
   - **Name / Host**: `cartoon`
   - **Value**: আপনার VPS Server IP
২. সার্ভারে প্রজেক্ট আপলোড বা `git clone` করে বিল্ড ও রান করুন:
   ```bash
   npm install
   npm --prefix client install
   npm run build
   pm2 start ecosystem.config.cjs
   pm2 save
   ```
৩. Nginx কনফিগ কপি ও ফ্রি HTTPS SSL চালু করুন:
   ```bash
   sudo cp deploy/nginx-cartoon.mehmedit.com.conf /etc/nginx/sites-available/cartoon.mehmedit.com
   sudo ln -s /etc/nginx/sites-available/cartoon.mehmedit.com /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d cartoon.mehmedit.com
   ```

### পদ্ধতি B: Docker / Coolify / Dokploy / Railway / Render
প্রজেক্টে [Dockerfile](./Dockerfile) এবং [docker-compose.yml](./docker-compose.yml) রেডি করা আছে:
```bash
docker compose up -d --build
```
*(Coolify বা Dokploy ব্যবহার করলে শুধু ডোমেইন ফিল্ডে `https://cartoon.mehmedit.com`, পোর্ট `4000`, এবং Environment Variable-এ `GOOGLE_CLIENT_ID` বসিয়ে Deploy ক্লিক করলেই অটো SSL সহ সাইট লাইভ হয়ে যাবে!)*

### পদ্ধতি C: Cloudflare Tunnel (নিজের পিসি বা সার্ভার থেকে পোর্ট ওপেন ছাড়াই লাইভ)
যদি `mehmedit.com` Cloudflare-এ কানেক্ট করা থাকে:
```bash
npm run build
npm start
cloudflared tunnel --url http://localhost:4000
```
Cloudflare Zero Trust Dashboard → **Tunnels → Public Hostname**-এ গিয়ে Subdomain `cartoon`, Domain `mehmedit.com`, এবং Service `http://localhost:4000` সেট করলেই সাথে সাথে `https://cartoon.mehmedit.com` লাইভ হয়ে যাবে!
