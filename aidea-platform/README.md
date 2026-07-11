This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Operations Runbook

### Environment setup
Copy `.env.example` to `.env.local` and fill in real values (Clerk, Neon, Upstash, Vercel Blob, Inngest, AWS Bedrock). Never commit `.env.local`.

### Database
- `npm run db:generate` — generate a new Drizzle migration from schema changes (review the SQL in `db/migrations/` before applying).
- `npm run db:migrate` — apply pending migrations to whatever `DATABASE_URL` is set. **Production migrations run only via the `deploy.yml` GitHub Actions workflow**, using a dedicated migration-role connection string (`PRODUCTION_MIGRATION_DATABASE_URL` secret) — the app's runtime role has no DDL grants (see Neon dashboard role config).
- `npm run db:seed` — loads reference/seed data (maturity bands, assessment templates, calculator templates, etc.) — safe to re-run (uses `onConflictDoNothing`).

### Deployment
- Vercel auto-deploys on push to `main` (production) via its GitHub integration.
- `.github/workflows/ci.yml` runs typecheck/lint/unit/integration/E2E on every PR and push to `main`; agent evals run only on `main` merges (`CI_RUN_EVALS=true`, gated to avoid unnecessary live AI costs on every PR).
- `.github/workflows/deploy.yml` runs the production migration job (manual-approval-gated via GitHub Environments) and a post-deploy E2E regression pass.

### First production setup
See `docs/engineering/platform/implementation-plan/N-deployment-infra.md` section N.8 for the full checklist (Clerk live keys, Inngest production app, first PLATFORM_ADMIN invite, etc.).
