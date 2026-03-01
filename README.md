# ClipForge 🎬⚡

> AI-powered video repurposing platform — turn long videos into viral short clips with automatic captions, smart reframing, B-roll insertion, voice-over generation, and social scheduling.

---

## Features

| Feature | Description |
|---|---|
| 🤖 AI Clip Detection | GPT-4o finds your best moments (hands-free or custom prompt) |
| 🎙️ Whisper Transcription | Word-level timestamps from OpenAI Whisper |
| 💬 Auto Captions | Animated ASS subtitles burned via FFmpeg |
| 📐 Smart Reframing | Auto-converts to 9:16, 1:1, 16:9 |
| 🎬 B-Roll Search | Pexels/Pixabay royalty-free stock video |
| 🎙️ Voice-Over | OpenAI TTS in 6 voice styles |
| 📅 Social Calendar | Schedule to TikTok, YouTube Shorts, Instagram, LinkedIn |
| 🔄 Job Queue | BullMQ + Redis with retry & dead-letter queue |
| 🌍 i18n | EN, ES, FR at launch |

---

## Tech Stack

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS v4, `next-intl`
- **Backend:** Next.js API Routes + BullMQ + Redis
- **Database:** PostgreSQL via Prisma ORM
- **Auth:** NextAuth v5 (Google + GitHub OAuth)
- **AI:** OpenAI Whisper + GPT-4o + TTS (Groq fallback)
- **Video:** FFmpeg (`fluent-ffmpeg`) + `yt-dlp`
- **Storage:** Cloudinary (or local `/public/clips` in dev)
- **Hosting:** Railway / Fly.io (Docker)

---

## Prerequisites

- Node.js 20+
- PostgreSQL (or `docker-compose up postgres redis`)
- Redis
- FFmpeg: `choco install ffmpeg` (Windows) / `brew install ffmpeg` (Mac)
- `yt-dlp`: `pip install yt-dlp`

---

## Quick Start

```bash
# 1. Clone and install
git clone <repo-url>
cd clipforge
npm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local with your API keys (see .env.example for all vars)

# 3. Set up the database
npm run db:migrate

# 4. Start the development server
npm run dev

# 5. In a second terminal, start the background worker
npm run worker:dev
```

Open [http://localhost:3000](http://localhost:3000) — you should see the ClipForge landing page.

---

## Environment Variables

See [`.env.example`](./.env.example) for the full list. Required for MVP:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | NextAuth JWT secret (`openssl rand -base64 32`) |
| `AUTH_GOOGLE_ID/SECRET` | Google OAuth credentials |
| `OPENAI_API_KEY` | For Whisper, GPT-4o, and TTS |
| `CLOUDINARY_*` | Or set `STORAGE_PROVIDER=local` for dev |
| `REDIS_URL` | Redis connection (default: `redis://localhost:6379`) |
| `PEXELS_API_KEY` | B-roll search |

---

## Project Structure

```
clipforge/
├── src/
│   ├── app/
│   │   ├── api/           # All API routes
│   │   │   ├── auth/      # NextAuth
│   │   │   ├── projects/  # Project CRUD
│   │   │   ├── clip/      # Clip generation
│   │   │   ├── captions/  # Caption burn-in
│   │   │   ├── broll/     # B-roll search
│   │   │   ├── voiceover/ # TTS voice-over
│   │   │   ├── schedule/  # Social calendar
│   │   │   └── status/    # SSE real-time updates
│   │   ├── dashboard/
│   │   ├── projects/
│   │   │   ├── new/
│   │   │   └── [id]/
│   │   │       └── clips/[clipId]/
│   │   └── page.tsx       # Landing page
│   ├── lib/               # Service wrappers
│   │   ├── auth.ts        # NextAuth config
│   │   ├── prisma.ts      # Prisma client singleton
│   │   ├── whisper.ts     # Transcription
│   │   ├── gpt.ts         # Clip analysis
│   │   ├── ffmpeg.ts      # Video processing
│   │   ├── storage.ts     # Cloudinary / local
│   │   ├── broll.ts       # Pexels / Pixabay
│   │   ├── tts.ts         # OpenAI TTS
│   │   └── queue.ts       # BullMQ setup
│   ├── worker/
│   │   └── index.ts       # Background job processor
│   ├── i18n.ts
│   └── middleware.ts
├── messages/
│   ├── en.json
│   ├── es.json
│   └── fr.json
├── prisma/
│   └── schema.prisma
├── Dockerfile
├── .env.example
└── package.json
```

---

## Docker Deployment (Railway / Fly.io)

```bash
# Build image
docker build -t clipforge .

# Run
docker run -p 3000:3000 \
  -e DATABASE_URL="..." \
  -e AUTH_SECRET="..." \
  -e OPENAI_API_KEY="..." \
  clipforge
```

> FFmpeg and yt-dlp are pre-installed in the Docker image — no host setup needed.

---

## Testing

```bash
# Unit tests (Vitest)
npm run test

# E2E tests (Playwright — requires dev server running)
npm run test:e2e
```

---

## Phase Roadmap

| Phase | Timeline | Status |
|---|---|---|
| 1 — MVP (ingest → clip → caption → download) | Weeks 1–4 | ✅ Complete |
| 2 — Growth (B-roll, voice-over, brand templates, teams) | Weeks 5–8 | 🔜 |
| 3 — Monetisation (social publishing, Stripe, analytics API) | Weeks 9–12 | 🔜 |

---

## License

MIT — See [LICENSE](./LICENSE)

---

## GDPR Compliance

- EU-hosted database (Railway Frankfurt)
- Data retention: clips 30 days, audio deleted immediately post-transcription
- One-click account deletion available in Settings
- Cookie consent banner on landing page
- See [Privacy Policy](/privacy) for full details
