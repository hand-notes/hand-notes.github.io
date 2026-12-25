# handnote

Free public library of handwritten study notes. Guests can browse, preview, and download. Google-signed-in users can upload PDFs.

Live site target: [https://hand-notes.github.io/](https://hand-notes.github.io/)

## Local preview

In Command Prompt:

```bat
cd /d "D:\Personal Project\hand-notes.github.io"
copy .env.example .env
notepad .env
npm install
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173).

Production-like preview:

```bat
npm run build
npm run preview
```

Then open the URL printed in the terminal, usually [http://localhost:4173](http://localhost:4173).

## Environment variables

Create `.env` from `.env.example`:

```
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

If an older project still shows an **anon** key, use `VITE_SUPABASE_ANON_KEY` instead.

Use only the **anon / public / publishable** key. Never put the **service_role** key in `.env`, GitHub secrets used by the frontend build, or any client code.

## Supabase setup

1. Create a project at [https://supabase.com](https://supabase.com).
2. Open **Project Settings → API** and copy:
   - Project URL → `VITE_SUPABASE_URL`
   - `anon` `public` key → `VITE_SUPABASE_ANON_KEY`
   - or the **publishable** key → `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Open **SQL Editor**, paste `supabase/schema.sql`, and run it.
4. Paste `supabase/seed.sql` and run it.
5. Confirm **Storage** has a private bucket named `note-pdfs`.

## Google login setup

1. In Google Cloud Console, create an OAuth client of type **Web application**.
2. Add authorized JavaScript origins:
   - `http://localhost:5173`
   - `https://hand-notes.github.io`
3. Add the authorized redirect URI shown in Supabase:
   - `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
4. In Supabase, open **Authentication → Providers → Google**.
5. Enable Google and paste the Google client ID and client secret.
6. In **Authentication → URL Configuration**, set:
   - Site URL: `https://hand-notes.github.io`
   - Additional redirect URLs: `http://localhost:5173`

## First admin

1. Sign in once with the admin Google account.
2. In Supabase, open **Authentication → Users** and copy that user's UUID.
3. Run:

```sql
insert into public.admins (user_id)
values ('PASTE_ADMIN_USER_UUID');
```

Do not add a role column to `profiles`. Users cannot grant themselves admin.

## GitHub Pages secrets

This repository is set up to deploy with GitHub Actions. After you choose to push:

1. Open the GitHub repo **Settings → Secrets and variables → Actions**.
2. Add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY` or `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Open **Settings → Pages** and set the source to **GitHub Actions**.

The workflow builds with those two public values only.

## Seed notes before launch

Upload a few legitimate handwritten PDFs before inviting users. An empty library looks unfinished.

## Notes on free hosting

- PDF uploads are capped at 15 MB.
- Storage and bandwidth on the free tier are limited.
- Free Supabase projects can pause after inactivity.
- Do not promise permanent free availability.
