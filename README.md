# WishTree 🎄

A collaborative Christmas wish tree. Visitors write a wish or select a random message, choose a design, and hang a card on the shared tree. The tree grows as cards accumulate, Santa celebrates new wishes, and each card can be exported as a 1080 × 1920 story image or shared via a unique link.

## Stack
Next.js, React, TypeScript, CSS, Canvas and Supabase PostgreSQL. No account required for visitors. API requests and database keys remain server-side. The shared database is persistent; cards are refreshed every 12 seconds. Rate limiting and basic personal-information/link checks are included, but this release does not have full moderation.

## Database
1. Create a Supabase project.
2. In its SQL Editor, run `db/schema.sql`.
3. Obtain the project URL and server-only service-role key from project settings. Never put the service-role key in client code, public repositories, screenshots or social posts.
4. Copy `.env.example` to `.env.local` and set its values. Generate a random rate-limit secret (e.g. `openssl rand -hex 32`).

## Local development
Use Node.js 22+.
```sh
npm install
npm run dev
```
Open http://localhost:3000.

## Vercel
Import this GitHub repository as a Next.js project. Set the three environment variables from `.env.example` in the project environment settings. Deploy. Vercel can build and run the Next.js API routes; a separate backend service is not required.

## Render
Create a Web Service connected to this repo. Use Node.js 22+, build command `npm install && npm run build`, start command `npm start`. Set the three environment variables in the service settings. Render supplies PORT automatically.

Both hosts use the same Supabase database if you configure the same project URL and key. The existing ChatGPT-hosted preview uses its own D1 database, which is not automatically migrated.

## Smoke test after deployment
Open the URL in two browser sessions, submit a festive wish in one, and confirm the counter and ornament update in the second within 12 seconds. Check story download, mobile native sharing or fallback, and the individual card link. Test only with non-sensitive content because cards are public.

The wish counter counts submitted cards, not unique visitors. Enable host analytics separately if you want to track visits for a portfolio case study. Report only measured results.
