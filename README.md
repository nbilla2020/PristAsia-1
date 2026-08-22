# CardForge AI Studio

A Next.js app that generates premium, prompt-driven front-and-back business
card artwork (via the OpenAI images API) and lets you customize logo, details,
and color theme before exporting as SVG/PNG.

## Prerequisites

- Node.js `>=22.13.0`
- An OpenAI API key with access to image generation

## Setup

```bash
npm install
cp .env.example .env.local
# edit .env.local and set OPENAI_API_KEY
npm run dev
```

## Scripts

- `npm run dev`: start the Next.js development server
- `npm run build`: production build
- `npm run start`: run the production build
- `npm run lint`: run ESLint

## Included Shape

- `app/page.tsx`: the studio UI (client component)
- `app/api/generate/route.ts`: server route that calls the OpenAI images API
- `app/layout.tsx`, `app/globals.css`: root layout and styling (Tailwind)

## Deployment

This is a standard Next.js app and deploys to [Vercel](https://vercel.com) out
of the box. Set the `OPENAI_API_KEY` environment variable in the Vercel
project settings before deploying.
