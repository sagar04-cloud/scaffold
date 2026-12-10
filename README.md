# paste

A minimalist, anonymous paste-and-share web app built with **Next.js (App Router)** and **Upstash Redis**. Paste text or code, choose an expiry duration, get a shareable link, and watch a live countdown until the content automatically expires.

## Features

- **Anonymous & instant**: No login or accounts required.
- **Native Redis TTL auto-expiry**: Pastes are stored in Upstash Redis with `EX` TTL so expired content is automatically deleted server-side, plus an explicit server-side timestamp check on read.
- **Live countdown**: Both the publisher and any visitor see a live `mm:ss` / `hh:mm:ss` countdown that swaps to an expired state at zero.
- **Custom expiry picker**: Quick presets (`5m`, `15m`, `1h`, `6h`, `24h`, `7d`) plus a custom duration input (1 minute to 30 days).
- **Security & abuse baseline**:
  - IP-based sliding-window rate limiting on `POST /api/paste` (`15` requests/minute) via `@upstash/ratelimit`
  - Strict `200 KB` UTF-8 size limit (`413` on oversized input, never silently truncated)
  - Plain-text React rendering (no `dangerouslySetInnerHTML`)
  - Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`) and `noindex` on paste pages

## Environment Setup

Copy `.env.example` to `.env.local` and fill in your Upstash Redis credentials:

```bash
cp .env.example .env.local
```

```env
UPSTASH_REDIS_REST_URL=https://your-db.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-token
```

> **Note:** In local development (`next dev`), if `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are not set, the app falls back to an in-memory TTL store so you can test locally right away. In production (`NODE_ENV=production`), Upstash Redis credentials are required (`UPSTASH_REDIS_REST_*` or Vercel KV `KV_REST_API_*`).

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification

```bash
npm run typecheck
npm run lint
npm run build
```

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com).
3. Connect an **Upstash Redis** database from the Vercel Marketplace (which sets `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` automatically).
4. Deploy.
