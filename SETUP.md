# Mini Museum Admin Panel — Setup & Deployment Guide

This guide explains how to run **Mini Museum Admin Panel** locally and deploy **2 separate environments** (`dev` for testing and `main` for production) using **GitHub + Supabase + Cloudinary + Vercel**.

---

## 1. Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.
- Without `.env.local`, the app automatically runs in **Local JSON Fallback Mode** (`.minimuseum-local-db.json`, pre-seeded with all 31 real Mini Museum details + 2 sample museum orders) and **Base64 Data URL** image uploads so you can test every feature immediately.

---

## 2. GitHub Branches (`dev` & `main`)

1. Create a new GitHub repository (e.g., `mini-museum-admin-panel`).
2. Push your code to `main`, then create a `dev` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial Mini Museum Admin Panel"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USER>/mini-museum-admin-panel.git
   git push -u origin main

   git checkout -b dev
   git push -u origin dev
   ```
3. **Workflow:** Always develop & test on `dev` first. Once verified on the Vercel Preview URL, merge `dev` into `main` to deploy to Production.

---

## 3. Supabase PostgreSQL (`minimuseum-dev` & `minimuseum-prod`)

Create **two separate free projects** in [supabase.com](https://supabase.com):
1. **`minimuseum-dev`** (for `dev` branch)
2. **`minimuseum-prod`** (for `main` branch)

For **each** project:
1. Open **SQL Editor → New Query**.
2. Copy and paste the full contents of `supabase/schema.sql` and click **Run**.
3. Go to **Project Settings → API** and copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY`

---

## 4. Cloudinary Image Storage (`minimuseum-dev` & `minimuseum-prod`)

Create **one free account** at [cloudinary.com](https://cloudinary.com):
1. From the Cloudinary Dashboard, copy:
   - `Cloud Name` → `CLOUDINARY_CLOUD_NAME`
   - `API Key` → `CLOUDINARY_API_KEY`
   - `API Secret` → `CLOUDINARY_API_SECRET`
2. Set `CLOUDINARY_FOLDER=minimuseum-dev` for Development/Preview and `CLOUDINARY_FOLDER=minimuseum-prod` for Production. Cloudinary creates each folder automatically on first upload.

---

## 5. Vercel Hosting & Environment Variables

1. Import your GitHub repository into [vercel.com](https://vercel.com).
2. In **Project Settings → Environment Variables**, add the 6 variables **twice** with scoped environments:

| Variable | Preview (`dev` branch) | Production (`main` branch) |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `minimuseum-dev` Project URL | `minimuseum-prod` Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | `minimuseum-dev` service_role key | `minimuseum-prod` service_role key |
| `CLOUDINARY_CLOUD_NAME` | Your Cloud Name | Your Cloud Name |
| `CLOUDINARY_API_KEY` | Your API Key | Your API Key |
| `CLOUDINARY_API_SECRET` | Your API Secret | Your API Secret |
| `CLOUDINARY_FOLDER` | `minimuseum-dev` | `minimuseum-prod` |

3. Redeploy both `dev` (Preview) and `main` (Production).

---

## 6. Automatic Keep-Alive (Preventing Supabase Free-Tier Pause)

Supabase pauses inactive free projects after 7 days. This repository includes `.github/workflows/keep-alive.yml` which pings `/api/keep-alive` every **5 days**.

To activate it:
1. Go to your GitHub repo → **Settings → Secrets and variables → Actions**.
2. Add two Repository Secrets:
   - `DEV_APP_URL`: e.g. `https://mini-museum-admin-git-dev-yourname.vercel.app` (no trailing slash)
   - `PROD_APP_URL`: e.g. `https://mini-museum-admin.vercel.app` (no trailing slash)
3. Test manually under **Actions → Keep-Alive Supabase Ping → Run workflow**.
