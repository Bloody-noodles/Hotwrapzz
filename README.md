# Hotwrapzzz

A multi-page food ordering website for Hotwrapzzz, Jahi, Abuja.

## Stack

- Astro + TypeScript
- Plain CSS with the Hotwrapzzz burgundy, gold, cream and teal palette
- Browser audio for the background playlist
- WhatsApp handoff for order submission

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Astro.

## Pages

- `/` — Home
- `/menu` — Menu catalogue and category filters
- `/gallery` — Food photography and brand video
- `/about` — About Hotwrapzzz
- `/contact` — Location and contact information

## AI food guide

The typed food guide uses the Gemini API through the server-side route at `src/pages/api/assistant/chat.ts`. The API key is read only on the server; never expose it through a `PUBLIC_` environment variable.

For local development, create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_google_ai_studio_api_key
```

For deployment, add `GEMINI_API_KEY` in the Vercel project environment variables and redeploy. The assistant uses Gemini Flash-Lite with a Flash fallback. Without the key, the storefront and regular WhatsApp cart continue to work, while the assistant displays a clear setup message.

This server-rendered API route uses the Astro Vercel adapter. Deploy the project to Vercel, or switch to the adapter for the chosen host before deployment.

## Ordering

The menu catalogue lives in `src/data/menu.ts`. The cart persists in local storage, validates restored line items against the catalogue, calculates the subtotal in the browser and prepares a WhatsApp order message for customer review.

Delivery charges and coverage are not guessed; the checkout message asks the team to confirm any applicable fee.

## Soundtrack

The background player is in `src/components/BackgroundMusic.astro`. It plays one local track at a time in sequence after the visitor presses Play. The player is kept mounted during internal navigation.

## Brand assets

- Product photography: `public/images/`
- Showcase video: `public/2026-12-09_09-11-32_0.mp4`
- Mochilo display font: `public/mochilo.otf.ttf`
- Audio files: `public/audio/`

The original `images/` directory is retained in the repository as the source collection.

## Before launch

- Add the approved Hotwrapzzz logo file to `public/images/` and replace the temporary text mark in `src/components/SiteHeader.astro`.
- Confirm menu item descriptions and product-photo matching with the business.
- Confirm delivery areas, fees, payment instructions and any order minimums.
- Run `npm run build` and test the full ordering flow on mobile and desktop.
- Confirm the business has permission for any music recordings used on the public website.
