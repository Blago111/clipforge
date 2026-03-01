# ─────────────────────────────────────────────────────
# ClipForge — Production Dockerfile
# Includes: Node 20, FFmpeg, yt-dlp
# ─────────────────────────────────────────────────────

FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ─────────────────────────
FROM node:20-alpine AS builder
RUN apk add --no-cache python3 py3-pip
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

# ─────────────────────────
FROM node:20-alpine AS runner
# Install FFmpeg and yt-dlp
RUN apk add --no-cache ffmpeg python3 py3-pip curl
RUN pip3 install yt-dlp --break-system-packages

WORKDIR /app
ENV NODE_ENV=production

# Create non-root user for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
