# Abhishek Boys Hostel — Free-Tier Deployment Guide (GitHub + Supabase + Vercel)

This guide walks through deploying the **Abhishek Boys Hostel Management System** using free-tier services (**GitHub**, **Supabase PostgreSQL + Auth**, **Google Cloud OAuth**, and **Vercel**).

---

## 1. Prerequisites

- A free [GitHub](https://github.com) account
- A free [Supabase](https://supabase.com) account
- A [Google Cloud Console](https://console.cloud.google.com) project (free for OAuth 2.0)
- A free [Vercel](https://vercel.com) account

---

## 2. Supabase Project & PostgreSQL Migration

1. Create a new project on **Supabase** (Free Tier).
2. In **Supabase Dashboard → Project Settings → Database**, copy the **Connection String (URI)** (Session/Transaction pooler for `DATABASE_URL`).
3. In **Supabase Dashboard → SQL Editor**, open [`supabase/migrations/001_initial_schema_and_rls.sql`](./supabase/migrations/001_initial_schema_and_rls.sql), paste its contents, and click **Run**.
   - This creates all required tables (`User`, `profiles`, `Student`, `Room`, `Bed`, `bed_assignments`, `Payment`, `fee_records`, `Receipt`, `Complaint`, `complaint_history`, `Announcement`, `HostelNotice`, `audit_logs`), foreign keys, unique constraints, indexes, and **Row Level Security (RLS)** policies.
4. In **Supabase Dashboard → Project Settings → API**, copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

> **Note:** `scripts/prepare-prisma.js` automatically switches `prisma/schema.prisma` to PostgreSQL (`prisma/schema.postgresql.prisma`) whenever `DATABASE_URL` begins with `postgres://` or `postgresql://`.

---

## 3. Google Cloud OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com) → **APIs & Services → OAuth consent screen**.
   - Choose **External**, enter App Name (`Abhishek Boys Hostel`), Support Email, and Developer Contact.
   - Add scopes: `openid`, `email`, `profile`.
2. Go to **APIs & Services → Credentials → Create Credentials → OAuth 2.0 Client ID** (Application type: **Web application**).
3. Add **Authorized JavaScript origins**:
   - `http://localhost:3000`
   - `https://<your-vercel-domain>.vercel.app`
4. Add **Authorized redirect URIs**:
   - **If using Supabase Auth (Recommended):**
     - `https://<your-supabase-project-ref>.supabase.co/auth/v1/callback`
   - **If using Direct Google OAuth (without Supabase Auth):**
     - `http://localhost:3000/api/auth/google/callback`
     - `https://<your-vercel-domain>.vercel.app/api/auth/google/callback`
5. Copy the **Client ID** and **Client Secret**:
   - **For Supabase Auth:** Open **Supabase Dashboard → Authentication → Providers → Google**, toggle **Enabled**, paste the Google Client ID & Client Secret, and save. Also add `http://localhost:3000/api/auth/google/callback` and `https://<your-vercel-domain>.vercel.app/api/auth/google/callback` under **Supabase → Authentication → URL Configuration → Redirect URLs**.
   - **For Direct Google OAuth:** Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env` / Vercel.

---

## 4. Vercel Free-Tier Deployment

1. Push this repository to **GitHub** (verify `.env` and `prisma/dev.db` are **NOT** committed; `.env` is ignored in `.gitignore`).
2. Log in to [Vercel](https://vercel.com) → **Add New → Project** → Import your GitHub repository.
3. Configure **Environment Variables** in Vercel:
   - `DATABASE_URL` = your Supabase PostgreSQL URI
   - `NEXT_PUBLIC_APP_NAME` = `Abhishek Boys Hostel`
   - `NEXT_PUBLIC_DEFAULT_FEE` = `5000`
   - `NEXT_PUBLIC_APP_URL` = `https://<your-vercel-domain>.vercel.app`
   - `AUTH_SECRET` = strong 64-char random hex secret (`openssl rand -hex 32`)
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon key
   - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, `ADMIN_PASSWORD` = initial admin seed values
4. Click **Deploy**.
   - Vercel runs `npm run build`, which runs `scripts/prepare-prisma.js` (switching to PostgreSQL), `prisma generate`, `prisma db push --accept-data-loss`, `node prisma/seed.js` (non-destructive if users already exist), and `next build`.

---

## 5. Production Verification Checklist

- [ ] Open `https://<your-vercel-domain>.vercel.app/login` and verify both **Student Portal** and **Admin Portal** tabs render.
- [ ] Click **Continue with Google** on Student Portal: verify redirect to Google consent screen, successful return to `/student`, and automatic `STUDENT` role + `profiles` + `Student` creation.
- [ ] Verify a newly registered Google Student **cannot** access `/admin`, `/api/students`, `/api/admin/users`, or other students' receipts (receives `403` / redirect to `/student`).
- [ ] Sign in as Admin (`/login?portal=admin`) and verify `/admin` dashboard stats, monthly chart, Rooms/Beds, Students, Fees, Receipts, Complaints, Announcements, Reports CSV exports, and Settings → User Accounts role management.
- [ ] Verify `audit_logs` records login, registration, bed assignment, fee payment, and admin role changes.
- [ ] Verify no secrets (`AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`) appear in browser network responses or client bundles.
