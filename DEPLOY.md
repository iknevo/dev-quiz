# Deploying DevQuiz

A checklist for the first production deploy: Vercel for the app, MongoDB Atlas for the data, and Gmail for email. Work through it top to bottom. `<APP_URL>` stands for your production address, for example `https://devquiz.vercel.app` or your own domain. It has no trailing slash.

## 1. MongoDB Atlas

1. Create a cluster. The free M0 tier is enough to start, and every Atlas cluster is a replica set, which Better Auth's transactions need.
2. Under **Database Access**, create a user with read and write access to one database, for example `dev-quiz`.
3. Under **Network Access**, allow Vercel to connect. The simplest option is `0.0.0.0/0`, since Vercel's IPs change. The Atlas ↔ Vercel integration is the tidier alternative.
4. Copy the connection string (`mongodb+srv://…`). That's `MONGODB_URI`. Choose the database name; that's `MONGODB_DB`.

## 2. Gmail (verification, magic link and password-reset emails)

1. Turn on 2-Step Verification for the Google account that will send mail.
2. Create an **App Password** (Google Account → Security → App passwords).
3. `GMAIL_USER` is the address and `GMAIL_APP_PASSWORD` is the 16-character app password.

Without these, the production server refuses to start sending mail, because `src/services/email/transport.ts` throws. That's deliberate: auth emails are never silently dropped.

## 3. OAuth apps (optional: GitHub and Google sign-in)

The GitHub and Google buttons only appear when their keys are set.

- **GitHub:** create an OAuth App for production, separate from the dev one, because a GitHub OAuth App allows only one callback URL.
  - Homepage URL: `<APP_URL>`
  - Callback URL: `<APP_URL>/api/auth/callback/github`
- **Google:** in your Cloud project's Web client, add `<APP_URL>` to the authorized origins and `<APP_URL>/api/auth/callback/google` to the redirect URIs. While the consent screen is in Testing mode, only listed test users can sign in. Publish the app to open it up.

## 4. Vercel

1. Import the GitHub repo. The framework preset is Next.js, and Bun is picked up from the lockfile.
2. Set these environment variables for **Production**. They're validated by `src/lib/env.ts`.

| Variable                                   | Value                                                 |
| ------------------------------------------ | ----------------------------------------------------- |
| `MONGODB_URI`                              | the Atlas connection string                           |
| `MONGODB_DB`                               | the database name, for example `dev-quiz`             |
| `BETTER_AUTH_SECRET`                       | 32+ random characters, from `openssl rand -base64 32` |
| `BETTER_AUTH_URL`                          | `<APP_URL>`                                           |
| `NEXT_PUBLIC_APP_URL`                      | `<APP_URL>`                                           |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD`         | from step 2                                           |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | optional, from step 3                                 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional, from step 3                                 |

**Never set these in production:**

- `EMAIL_TRANSPORT=console`: emails would only be logged.
- `AUTH_RATE_LIMIT=off`: it disables sign-in rate limiting and exists for e2e runs only.
- `EMAIL_OUTBOX_FILE`: e2e only.

`BETTER_AUTH_SECRET` also signs the ban notices on the sign-in page. Changing it logs everyone out.

3. Deploy.

## 5. Database setup (once, from your machine)

The scripts read `.env.local` by default. For production, point them at Atlas explicitly. Your own shell values win over `.env.local`.

```bash
export MONGODB_URI='mongodb+srv://…' MONGODB_DB='dev-quiz'

bun src/scripts/ensure-indexes.ts                          # indexes, including the guest-attempt TTL
NODE_ENV=production bun src/scripts/seed.ts --yes          # categories + React and h5bp questions (skips what exists)
```

Then sign up on the live site, confirm your email, and make yourself admin:

```bash
bun src/scripts/promote-admin.ts you@example.com
```

Sign out and back in. From then on, promote other admins from **Admin → Users**.

## 6. Smoke test

- [ ] Sign up with a real address. The verification email arrives and the link signs you in.
- [ ] A magic-link sign-in email arrives and works.
- [ ] GitHub and Google sign-in work, if you configured them.
- [ ] Play a quiz as a guest, then sign in. The quiz shows up on your profile.
- [ ] Miss a question: it appears under **Review mistakes**, and answering it right clears it.
- [ ] As admin, ban a test account. Its sign-in shows the reason and the support link. Unban it.
- [ ] `/robots.txt` and `/sitemap.xml` use `<APP_URL>`.
- [ ] Response headers include `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff`.

## Follow-ups (not done yet)

- **Rate-limit client IP:** check the Vercel logs for Better Auth's warning that it "could not determine a client IP". If it appears, set `advanced.ipAddress.ipAddressHeaders: ["x-forwarded-for"]` in `src/lib/auth.ts`, so the limits apply per visitor instead of one shared bucket.
- **Content-Security-Policy:** not set yet. Tone.js, the WebGL background and inline styles need nonces or hashes first.
- **OAuth on preview deploys:** preview URLs change on every deploy, so GitHub and Google sign-in only work in production unless Better Auth's `oAuthProxy` plugin is added. Email and password sign-in works everywhere.
- **Custom domain:** when you add one, update `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` and both OAuth callback URLs, then redeploy.
