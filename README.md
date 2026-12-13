# Angels Woodcraft — Philippine Ironwood (Magkuno) Storefront

Static product hero and Supabase-backed Owner Center (`/admin`) for **Angels Woodcraft** in Bretania, San Agustin, Surigao del Sur. If Supabase is unreachable or empty, the public site falls back to `products.js` and built-in defaults.

## 1. Create & Configure Supabase

1. Open [Supabase](https://supabase.com/) and create a project.
2. Go to **Authentication -> Providers -> Email** and disable public sign-ups (**Allow new users to sign up** = off).
3. Go to **Authentication -> Users**, click **Add user -> Create new user** to create the single owner account (email + password), and copy the owner's **User UID**.
4. **Initial schema (`supabase/schema.sql`)**: if setting up from scratch, replace `<OWNER_UID>` in `supabase/schema.sql` with the owner UID and run it in **SQL Editor -> New query**.
5. **Phase 5 content & storage migration (`supabase/migrations/002_content.sql`)**:
   - Open `supabase/migrations/002_content.sql` and replace `<OWNER_UID>` **once** inside `public.is_owner()`.
   - Paste and run the entire file in **Supabase -> SQL Editor -> New query** (safe to re-run; preserves existing `products` and `clicks` rows and creates the `site-images` storage bucket).
6. **Phase 5.1 pages & journal posts migration (`supabase/migrations/003_pages.sql`)**:
   - Paste and run `supabase/migrations/003_pages.sql` in **Supabase -> SQL Editor -> New query** (reuses `public.is_owner()`, adds custom-page support to `pages`, and creates the `posts` table).
7. **Phase 5.2 brand theme & logo settings migration (`supabase/migrations/004_brand.sql`)**:
   - Paste and run `supabase/migrations/004_brand.sql` in **Supabase -> SQL Editor -> New query** (adds `logo_shape` and `show_brand_text` to `site_settings` and adds the `cream` hero stage theme to `products`).
8. **Phase 7 WebP thumbnails migration (`supabase/migrations/005_thumbs.sql`)**:
   - Paste and run `supabase/migrations/005_thumbs.sql` in **Supabase -> SQL Editor -> New query** (adds `cutout_thumb_url` and `gallery_thumbs` to `products` and `logo_thumb_url` to `site_settings`).

## 2. Configure Project URL & Anon Key

1. In Supabase, go to **Project Settings -> API** and copy your **Project URL** and **anon / publishable** key.
2. Paste them into `supabase-config.js` (`SUPABASE_URL` and `SUPABASE_ANON_KEY`).
   - These client keys are public by design; all write protection is enforced by Supabase Auth and Row Level Security (`public.is_owner()`). Never commit passwords or secret keys.

## 3. Add Product Cutouts Before Pushing

Commit your three transparent PNG cutouts to the repository (each under ~1 MB):

- `assets/products/slide1.png`
- `assets/products/slide2.png`
- `assets/products/slide3.png`

## 4. Deploy on Vercel from GitHub

1. Push this repository to GitHub (`.gitignore` excludes `node_modules/`, `.env*`, `*.log`, `.DS_Store`, and key files).
2. `vercel.json` enables `cleanUrls: true` for static routes (`/admin` and future pages) with no server code.
3. In [Vercel](https://vercel.com/), click **Add New -> Project**, import your GitHub repository, and set:
   - **Framework Preset:** `Other`
   - **Build Command:** *(leave empty / none)*
   - **Output Directory:** `.` *(project root)*
4. Click **Deploy**.

## 5. Post-Deploy Checklist

- [ ] In **Supabase -> Authentication -> URL Configuration**, set **Site URL** to your live Vercel URL (e.g. `https://your-site.vercel.app`) and add any custom domain under **Redirect URLs**.
- [ ] Visit `/admin` (or `/#admin`), sign in with your owner email and password, and manage **Products** (cutouts, WebP galleries with automatic `640px` WebP thumbnails, click **Generate thumbnails for existing products** once to backfill existing uploads + 192px logo thumbnail, marketplace links, hero order/themes including `Cream`), **Categories**, **Nav bar**, **Brand & Contact** (upload your logo under **Logo & Header Lockup**—square PNG `512px+` works best, choose **Circle crop** or **Original**, toggle brand text, and preview on dark brown, amber, and cream), **Pages** (built-in `story`/`contact`/`journal` + custom pages with safe Markdown preview and `/p/<slug>` nav links), and **Journal** (posts with cover images and drafts).
- [ ] Run the safe rich-text security test (`node tests/richtext.test.mjs`) and the automated mobile/desktop header layout check (`node tests/header-layout.test.mjs`) locally anytime.
- [ ] Verify on the live site that **Shop Now** and **Where to Buy** show only marketplaces with links, open saved URLs, and record click counts in `/admin`.
