# RupeeTrade Journal — Quotex Binary, Forex & SMC (INR / ₹)

A modern, installable PWA trading journal built specifically for **Quotex Binary Options (Live & OTC), Forex, and Smart Money Concepts (SMC)** — strictly in **Indian Rupees (`₹` / `INR`)** and **IST (`Asia/Kolkata`)**.

## Key Features
- **Authentication**: Sign Up, Sign In, Forgot Password, Sign Out & **Continue with Google (Gmail OAuth)** via Supabase (plus seamless Local Preview Mode when `.env.local` is empty).
- **Custom Log New Trade Modal**: Entry Price (`₹`), Profit Price (`₹`) with live payout & net P&L calculation, `WIN / LOSS / BREAK EVEN / HEDGE`, drag-and-drop + **`Ctrl+V` clipboard screenshot paste**, Chart TF, HTF Bias, Market Type, Killzone Session, Playbook Setup, SMC Confluences (`IFVG`, `FVG`, `CFVG`, `Trap`, `Gap Sweep`, `Bag`, `Liquidity Sweep`, `Order Block`, `BOS`, `CHoCH`, etc.), Emotion/Mistake tags, and live **Rule Checklist Score**.
- **Real-Time Forex Factory News (`/news`)**: Server-side `/api/news` proxy (5-min cache) showing this week's live events in **IST**, currency & Red/Orange/Yellow impact filters, **Next High-Impact Event Countdown**, and a global **10-Minute Pre-News `STOP TRADING` Guardian** (Browser Push Notification + Service Worker + 3-tone chime + sticky banner for **High & Medium** impact events).
- **Built-in Calculators & Analytics**: Compounding Plan & Martingale Recovery calculator, Live vs OTC leaderboard, Win Rate vs Break-Even WR, SMC Confluence & Martingale step analytics, Cost-of-Mistakes (`₹`), Discipline Score, IST Killzone Heatmap, P&L Calendar Heatmap, Multi-Account Ledger, and Shareable P&L Card (PNG with Hide-`₹` toggle).
- **Installable PWA**: Includes `manifest.webmanifest`, `icon.svg`, and `sw.js` service worker.
- **Imported DeltaTrade Backup**: 56 real trades (`46W / 10L`, **`+₹6,406`**), 53 extracted chart screenshots, 6 playbooks, and daily targets.

## Run Locally
```powershell
npm.cmd install
npm.cmd run dev
```
Open `http://localhost:3000`.

## Enable Real Google (Gmail) OAuth & Cloud Sync (Supabase)
1. Create a free project at [supabase.com](https://supabase.com).
2. Run [`supabase/schema.sql`](supabase/schema.sql) inside **Supabase → SQL Editor**.
3. Open **`.env.local`** and paste your project credentials from **Supabase → Project Settings → API**:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<your-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
   ```
4. In **Google Cloud Console**:
   - Create an **OAuth 2.0 Client ID** (Web application).
   - Add Authorized Redirect URI:
     `https://<your-ref>.supabase.co/auth/v1/callback`
5. In **Supabase → Authentication → Providers → Google**:
   - Enable Google, paste your **Client ID** & **Client Secret**, and Save.
6. In **Supabase → Authentication → URL Configuration**:
   - Set **Site URL** to your deployed Vercel URL (or `http://localhost:3000`).
   - Add **Redirect URLs**:
     - `http://localhost:3000/auth/callback`
     - `https://<your-app>.vercel.app/auth/callback`

## Deploy to Vercel (HTTPS for PWA + Notifications)
> **Privacy Note:** This project bundles your 56 real trades & 53 chart screenshots under `src/lib/imported-deltatrade.ts` and `public/imported-screenshots/`. Always push to a **Private** GitHub repository!

1. Push this repo to a **Private** GitHub repository.
2. Import it at [vercel.com/new](https://vercel.com/new).
3. Add Environment Variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) if using live Supabase Auth.
4. Click **Deploy** — Vercel handles Next.js + HTTPS + `/api/news` automatically!
