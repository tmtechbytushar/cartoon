# ToonGram 2D — Animation Web Studio & Portable REST Web API

A full-stack **2D Animation Web Studio** powered by a shared **Node.js + Express JSON Scene REST Web API** so both the Web Studio and external Mobile Apps (Flutter, React Native, Android, iOS) can run, customize, and sync animations from the exact same API.

## Key Features
- **6 Ready-to-Use Default Animations**: Instant 1-click load and easy customization (*Chayer Dokane Adda*, *Nodir Pare Golpo*, *School-er Class*, *Shohorer Rastay Bondhur Dekha*, *Ghore Dadir Mukhe Golpo*, *Khelar Mathe Vijoy Ullas*).
- **Up to 3-Minute (`180s`) Video Length & Zoomable Timeline**: Create short clips (`10s`–`30s`) or full **3-minute (`180s`)** stories with `Fit / 2x / 4x / 8x` horizontal timeline zoom.
- **18 Animated 2D Scenes** (with Day / Bikel Sunset / Night lighting):
  1. `village` — Gram (Village)
  2. `river` — Nodir Par (Riverbank & gliding Nouka)
  3. `town` — Shohor (Town Street)
  4. `living-room` — Ghore (Indoor Living Room)
  5. `bazar` — Gramer Bazar / Chayer Dokan
  6. `forest` — Bon o Pahari Rasta (Forest & Hills)
  7. `classroom` — School / Classroom
  8. `playground` — Khelar Math (Playground)
  9. `paddy-field` — Dhan Khet (Golden-Green Paddy Field & Scarecrow)
  10. `railway-station` — Rail Station (Suburban Platform & Tracks)
  11. `hospital` — Hospital / Doctor Cabin (Animated ECG & Medical Bed)
  12. `office` — Modern Office Room (Skyline Glass & Workstations)
  13. `restaurant` — Restaurant / Cafe
  14. `rooftop` — Shohure Chhad (City Rooftop Garden & Fairy Lights)
  15. `mosque-eidgah` — Masjid / Eidgah Maidan
  16. `sea-beach` — Cox's Bazar Sea Beach
  17. `wedding-stage` — Biyer Moncho (Festive Wedding Stage)
  18. `haor-bridge` — Basher Shako (Canal Bamboo Bridge & Shapla)
- **10 Lifelike 2.5D Illustrated Male & Female Characters**:
  - **Male (5)**: Rahim (Villager), Arafat (College Youth), Karim Chacha (Tea Stall Elder), Rafi (School Boy), Sajid (City Executive)
  - **Female (5)**: Rima (Grameen Nari), Nadia (University/Office Woman), Shila Apa (School Teacher), Tania (School Girl), Rahima Dadi (Grandmother)
  - Customize dress colors (Top, Bottom/Saree/Lungi, Accent, Hair), size, direction, movement paths, facial expressions, and actions.
- **Deep Scene Customizer & Atmospheric Details**:
  - Customize **Scene Signboards / Chalkboards / Wedding Banners** live in any scene.
  - Switch **Weather & Atmosphere** (`Clear`, `Rain / Brishti + Splash`, `Fog / Kuasha`, `Fireflies / Jonaki`, `Flower Petals / Phul Brishti`), **Cinema Color Moods**, **Camera Zoom & Pan**, and toggleable **Foreground Parallax & Architectural Details**.
- **OpenRouter API Key TTS + Free Browser TTS + Mic Lip-Sync**:
  - Enter your **OpenRouter API Key** (`sk-or-v1-...`) to load live Voice/Speech/Audio & Free AI models — **all FREE (`$0`) models are automatically sorted to the top** so you can pick any free or voice model with 1 click!
  - Type any short topic/prompt (Bangla, Banglish, or English) to auto-generate character dialogue and convert it to voice for **free** using Browser `window.speechSynthesis` voices with custom Pitch & Speed + 25-FPS Phonetic Mouth Lip-Sync.
  - Also supports Live Microphone Recording & Audio File Upload (`.mp3`, `.wav`, `.webm`, `.ogg`) with real-time Web Audio frequency-to-viseme lip-sync.
- **Easy Block + Multi-Track Timeline & `.webm` Video Export**.

## Quick Start

### 1. Run Full Production Build on One Port (`http://localhost:4000`)
```powershell
npm.cmd run build
npm.cmd start
```

### 2. Development Mode (Backend API on `:4000` + Vite HMR on `:5173`)
```powershell
# Terminal 1
npm.cmd run dev:server

# Terminal 2
npm.cmd run dev:client
```

## Portable REST Web API Endpoints (`/api/v1`)
- `GET /api/v1/health` — API health & catalog counts
- `GET /api/v1/docs` — Interactive JSON schema & mobile integration specification
- `GET /api/v1/catalog` — Bootstrap all 8 scenes, 10 characters, 10 actions, props & 6 templates
- `GET /api/v1/scenes` — List all 8 scenes
- `GET /api/v1/characters` — List all 10 male/female characters (`?gender=male|female`)
- `GET /api/v1/templates` — List ready-to-use default animations
- `GET /api/v1/projects` / `POST /api/v1/projects` / `PUT /api/v1/projects/:id` / `DELETE /api/v1/projects/:id` — Save & manage user animation projects
- `POST /api/v1/voice/upload` — Upload base64 audio + 25-FPS `lipSyncEnvelope` array and get streamable `audioUrl`

## License
Released under the [MIT License](LICENSE). Libraries from npm keep their own licences. The sample voices in `client/public/story-voices` were made with an AI voice service, whose terms also apply to them.
