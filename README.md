# Philippine Ironwood (Magkuno) Product Hero

Static product hero with a Supabase-backed Owner Center (`/admin`) for updating marketplace links (`Shopee`, `TikTok Shop`, `Lazada`) without touching code. If Supabase is unconfigured or offline, the public site falls back to `products.js`.

## 1. Create the Supabase Project

1. Open [Supabase](https://supabase.com/) and create a new project.
2. Go to **Authentication -> Providers -> Email** (or **Authentication -> Sign In / Providers**) and disable public sign-ups (**Allow new users to sign up** = off).
3. Go to **Authentication -> Users**, click **Add user -> Create new user** to create the single owner account (email + password), and copy the owner's **User UID**.
4. Open `supabase/schema.sql`, replace `<OWNER_UID>` (all 4 occurrences) with that owner User UID, and paste + run the entire file in **Supabase -> SQL Editor -> New query**.

## 2. Configure Project URL & Anon Key

1. In Supabase, go to **Project Settings -> API** and copy your **Project URL** and **anon public** key.
2. Open `supabase-config.js` and paste them into `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
   - The Project URL and anon key are public by design; all write protection is enforced by Supabase Auth and Row Level Security in `supabase/schema.sql`. Never commit passwords or secret keys.

## 3. Add Product Cutouts Before Pushing

Commit your three transparent PNG cutouts to the repository (each under ~1 MB):

- `assets/products/slide1.png`
- `assets/products/slide2.png`
- `assets/products/slide3.png`

## 4. Deploy on Vercel from GitHub

1. Push this repository to GitHub (`.gitignore` excludes `node_modules/`, `.env*`, `*.log`, `.DS_Store`, and key files).
2. In [Vercel](https://vercel.com/), click **Add New -> Project** and import your GitHub repository.
3. Configure the build settings:
   - **Framework Preset:** `Other`
   - **Build Command:** *(leave empty / none)*
   - **Output Directory:** `.` *(project root)*
4. Click **Deploy**.

## 5. Post-Deploy Checklist

- [ ] In **Supabase -> Authentication -> URL Configuration**, set **Site URL** to your live Vercel URL (e.g. `https://your-site.vercel.app`) and add any custom domain under **Redirect URLs**.
- [ ] Visit `/admin` (or `/#admin`), sign in with your owner email and password, and save your Shopee, TikTok Shop, and Lazada links.
- [ ] Reload the public site and test **Shop Now** and **Where to Buy** to verify only marketplaces with links appear, outbound links open in a new tab, and click counts update in `/admin`.
