# SHAHNATI (شحنتي) — Enterprise Shipping Aggregation SaaS Platform

منصة SaaS متكاملة لإدارة وتجميع خدمات الشحن والتوصيل في المملكة العربية السعودية (SAR / `Asia/Riyadh` / Arabic RTL & English LTR).

## Architecture Overview

- **Monorepo:** `pnpm` Workspaces
- **Frontend (`apps/web`):** Next.js 15 (App Router) + React 19 + TypeScript (Strict) + Tailwind CSS
- **Backend (`apps/api`):** NestJS 11 + TypeScript (Strict) + Prisma ORM + BullMQ/Redis + Swagger/OpenAPI
- **Database & Storage:** Supabase PostgreSQL + Supabase Private Storage (backend-only)
- **Deployment:** Render Web Services (`render.yaml`)

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   pnpm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` values into `apps/api/.env` and `apps/web/.env.local`.
3. **Generate Prisma Client:**
   ```bash
   pnpm prisma:generate
   ```
4. **Run development servers:**
   ```bash
   pnpm dev
   ```
   - Frontend: `http://localhost:3000`
   - Backend API: `http://localhost:4000/api/v1`
   - Health Check: `http://localhost:4000/api/v1/health`
   - Swagger Docs (dev only): `http://localhost:4000/api/docs`

## Quality & Verification Commands

```bash
pnpm lint          # ESLint across all workspaces
pnpm typecheck     # TypeScript strict checks across all workspaces
pnpm test          # Unit & integration tests across all workspaces
pnpm build         # Production build for shared, api, and web
pnpm format:check  # Prettier formatting verification
```

## Documentation

- [Engineering Blueprint v1.0.2](docs/ENGINEERING_BLUEPRINT.md)
