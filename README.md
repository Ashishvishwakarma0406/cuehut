## Project Name
Cuehut – authenticated prompt management and discovery platform built on Next.js App Router.

## Overview
Promteplat allows authenticated users to create, manage, and discover AI prompts with media attachments.  
It targets developers and power users who need a structured, searchable library of prompts with privacy controls, likes, and OTP-backed account flows.  
The system provides a full-stack implementation: JWT-based auth, OTP email verification, secure media uploads to Cloudinary, and a PostgreSQL-backed prompt store.

## Key Features
- **User accounts & OTP flows**: Email/username login with password, registration and password reset flows backed by email OTPs.
- **JWT-based authentication**: HTTP-only cookie session using signed JWTs with strict secret validation.
- **Prompt creation & editing**: Create, update, soft-delete, and hard-delete prompts with title, category, content, visibility, and media.
- **Public/private visibility**: Per-prompt visibility flag (`public` / `private`) with server-side enforcement and owner checks.
- **Media uploads**: Image/video uploads to Cloudinary with size/type validation and optimized upload options.
- **Likes system**: One-like-per-user-per-prompt, toggle semantics, and stored `likesCount` on the prompt.
- **Prompt discovery**: Public prompts listing with search, category filter, sort (recent/likes), cursor-based pagination, and sampling-based first paint.
- **“My Prompts” views**: User-specific views for all, public, private, and liked prompts.
- **Client-side caching**: In-memory + `sessionStorage` caching for prompts, categories, auth status, and “my prompts”.
- **Health check**: `/api/health` endpoint verifying environment and database connectivity.
- **Security hardening**: CSP, security headers, rate limiting, input validation, file upload hardening, and environment validation.

## Tech Stack

### Frontend
- **Framework**: Next.js 15 (App Router, `app/` directory).
- **UI runtime**: React 19.
- **Styling**: Tailwind CSS 4 (via `postcss.config.mjs` and `styles/globals.css`).
- **Icons**: `lucide-react`, `react-icons`.

### Backend
- **Runtime**: Next.js API Route Handlers (`app/api/**`) running on Node.js.
- **Language**: JavaScript (ES modules).
- **Server utilities**: Custom helpers in `lib/` and `services/` (auth, validation, caching, rate limiting).

### Database
- **Database**: PostgreSQL.
- **ORM**: Prisma (`@prisma/client`, `prisma/schema.prisma`).

### Infrastructure / Cloud
- **Next.js output**: `output: "standalone"` for containerized / Vercel-compatible deploys.
- **Security headers & CORS**: Configured via `next.config.mjs`.
- **Health check**: `/api/health` with DB connectivity check and env validation bootstrap.

### Authentication
- **Primary**: Custom JWT auth with HTTP-only cookie (`token`) using `jsonwebtoken`.
- **Password hashing**: `bcryptjs`.
- **OTP**: Email OTPs stored in `OTP` table, used for registration and password reset.
- **Note**: `next-auth` is present as a dependency but not wired into the current codebase (not implemented yet).

### Storage
- **Media**: Cloudinary via `lib/cloudinary.js`.
- **Static assets**: Next.js `public/` directory.

### Tooling
- **Linting**: ESLint 9 with `eslint-config-next`, configured in `eslint.config.mjs`.
- **Build tooling**: Next.js build pipeline, PostCSS/Tailwind.
- **Caching utilities**: Custom `lib/cache.js` and `lib/cachedApi.js`.
- **Environment validation**: `lib/env-validation.js` + `app/api/_init.js`.
- **Rate limiting**: `lib/rateLimit.js` (in-memory).

## Architecture

### App Router / API Flow
- UI pages live under `app/**` (e.g. `app/public-prompts/page.jsx`, `app/myprompt/page.jsx`).
- API routes live under `app/api/**` and are implemented as Next.js Route Handlers using `NextResponse`.
- Requests from client components call `/api/**` endpoints (often via `lib/cachedApi.js`) which talk to PostgreSQL through Prisma.

### Client–Server Interaction
- Client pages (e.g. `public-prompts`, `myprompt`, `create-prompt`) fetch data via:
  - `fetchAuthStatus`, `fetchCategories`, `fetchPrompts`, `fetchMyPrompts` from `lib/cachedApi.js`.
- Cached responses are stored either in memory or `sessionStorage` with TTLs.
- Prompt grids use `PromptGrid` and `PromptCard` components, which receive server data (including `owner.username`, `likesCount`, etc.).

### Auth Flow
- **Login**:
  - `POST /api/user/login` takes email/username and password.
  - Validates input, applies rate limiting, verifies password via `bcrypt`, and issues a JWT with `{ id, email }`.
  - JWT is stored in an HTTP-only `token` cookie (7 days).
- **Auth checks**:
  - `app/api/user/me/route.js` inspects `token` cookie, verifies JWT, and fetches user (`id`, `email`, `username`, `name`).
  - Server helpers (`getUserIdFromRequest`, `getAuthenticatedUser`, `requireAuth`) decode JWT and load user from Prisma.
- **Registration**:
  - `POST /api/user/send_register_otp` validates name/username/email/password, checks for duplicates, stores/updates an OTP entry, and emails the OTP.
  - `POST /api/user/verify_register_otp` validates OTP within 10 minutes, creates the user, deletes OTP, issues JWT, and sets cookie.
- **Password reset**:
  - `POST /api/user/forgot/send_otp` and `.../verify_otp` (not fully shown but referenced).
  - `POST /api/user/forgot/reset_password` validates password and OTP, updates password, and deletes OTP.
- **Logout**:
  - `POST /api/user/logout` (in `app/api/user/logout/route.js`, if present) should clear the `token` cookie.

### Data Flow
- Prompts, likes, and users are modeled in `prisma/schema.prisma`.
- API routes:
  - Read from/writes to Prisma.
  - Serialize entities into JSON for client consumption.
- Media:
  - Uploaded through multipart/form-data endpoints (`/api/prompts`, `/api/prompts/new`, `/api/upload`) and stored as URLs in the `Prompt.media` JSON field.
  - Cloudinary public IDs are deduced from URLs to support media cleanup on DELETE/PATCH.

## Project Structure

High-level structure:

```text
app/
  api/
    _init.js                 # Env validation bootstrap (server-only)
    health/route.js          # Health check
    auth/                    # NextAuth-style routes (partially implemented)
    categories/route.js      # Public categories list
    prompts/                 # Prompt CRUD and listing
      route.js               # List public prompts (simple GET) + create (POST with upload)
      new/route.js           # Prompt creation (multipart, stricter validation)
      publicprompt/route.js  # Public prompts w/ search, filter, sort, pagination
      mine/route.js          # Prompts owned by current user
      liked/route.js         # Prompts liked by current user
      privateprompt/route.js # Private prompts for current user
      [id]/route.js          # Get/update/delete single prompt
      [id]/like/route.js     # Like/unlike prompt + like status
    upload/route.js          # General media upload (Cloudinary)
    user/
      login/route.js         # Login
      logout/route.js        # Logout
      me/route.js            # Current user info
      send_register_otp/route.js
      verify_register_otp/route.js
      forgot/
        send_otp/route.js
        verify_otp/route.js
        reset_password/route.js
  create-prompt/
    page.jsx                 # Create-prompt landing
    submitprompt/page.jsx    # Full create form UI
  myprompt/page.jsx          # User’s prompts (all/public/private/liked view switching)
  public-prompts/page.jsx    # Public prompt discovery
  user/                      # Auth & profile pages
    login/page.jsx
    register/page.jsx
    profile/page.jsx
    forgot-password/page.jsx
  layout.jsx                 # Root layout & providers
  loading.jsx                # Global suspense fallback
  page.jsx                   # Landing/home

components/
  shared/                    # Navbar, Footer
  ui/                        # Hero and other UI primitives
  PromptCard.jsx
  PromptGrid.jsx
  PromptDetailModel.jsx
  LikeButton.jsx
  ShareMenu.jsx
  Toolbar.jsx
  DataState.jsx

lib/
  prisma.js                  # Prisma client singleton
  env-validation.js          # Env variable validation
  jwt-config.js              # JWT secret validation
  authHelper.js              # JWT/cookie helpers (server-side)
  apiHelpers.js              # Auth/ownership helpers for API handlers
  validation.js              # Input + file validation
  rateLimit.js               # In-memory rate limiting
  cache.js                   # Client cache utilities
  cachedApi.js               # Cached fetchers for prompts/auth/categories
  cloudinary.js              # Cloudinary config
  sendotp.js                 # Nodemailer SMTP wrapper
  error-handler.js           # Shared error helpers (where used)
  promptApi.js               # Higher-level client prompt helpers

prisma/
  schema.prisma              # DB schema (User, OTP, Prompt, Like)
  migrations/                # Prisma migrations

services/
  promptService.js           # Prompt CRUD helpers
  likeService.js             # Like/unlike helpers
  otpService.js
  userService.js

styles/
  globals.css                # Global styles (Tailwind layers)

config & root files:
  next.config.mjs, eslint.config.mjs, jsconfig.json,
  package.json, postcss.config.mjs, prisma.config.ts, README.md
```

## Environment Variables

### Required in Production

- **`DATABASE_URL`** – PostgreSQL connection string used by Prisma. **Required**.
- **`JWT_SECRET`** – Primary JWT signing secret; minimum length 32 enforced at boot. **Required**.
- **`CLOUDINARY_CLOUD_NAME`** – Cloudinary cloud name for media uploads. **Required**.
- **`CLOUDINARY_API_KEY`** – Cloudinary API key. **Required**.
- **`CLOUDINARY_API_SECRET`** – Cloudinary API secret. **Required**.

If `JWT_SECRET` is not set, `lib/jwt-config.js` will also accept **`JWT_SECRET_KEY`** as a fallback name but still enforce length and fail fast.

### Required in Development

- **`DATABASE_URL`** – Same as above. **Required**.
- All other production-required variables are strongly recommended but validated more leniently.

### Optional / Recommended

- **`NEXTAUTH_SECRET`** – For NextAuth (dependency present, flow not wired yet). **Optional (not implemented yet)**.
- **`MAIL_USER`** – SMTP username/email for OTP sending. **Optional but required for real email delivery**.
- **`MAIL_PASS`** – SMTP password/app password. **Optional but required for real email delivery**.
- **`SMTP_HOST`** – SMTP host, default `"smtp.gmail.com"`. **Optional**.
- **`SMTP_PORT`** – SMTP port, default `"465"`. **Optional**.
- **`SMTP_SECURE`** – `"true"` / `"false"` for TLS, default `"true"`. **Optional**.
- **`FROM_NAME`** – Display name for OTP emails, default `"Cuehut"`. **Optional**.
- **`FROM_EMAIL`** – From-address override; falls back to `MAIL_USER` or `no-reply@<NEXT_PUBLIC_SITE_DOMAIN>`. **Optional**.
- **`NEXT_PUBLIC_SITE_NAME`** – Public site name, default `"Promteplat"`. **Optional (client-exposed)**.
- **`NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`** – Cloudinary name exposed to client if needed. **Optional (client-exposed)**.
- **`NEXT_PUBLIC_SITE_URL`** – Base production URL used for CORS header in `next.config.mjs`. **Optional but recommended**.
- **`NEXT_PUBLIC_SITE_DOMAIN`** – Used to construct default `no-reply@...` in `sendotp`. **Optional**.

If optional mail variables are missing, OTPs are logged to the console in development and emails are not actually sent.

## Local Development Setup

### Prerequisites
- Node.js (LTS recommended, matching Next.js 15 / React 19 requirements).
- PostgreSQL instance accessible via `DATABASE_URL`.
- npm (or compatible package manager).

### Install Dependencies

   ```bash
   npm install
   ```

### Environment Setup

Create `.env.local` (or `.env`) at the project root with at least:

   ```env
DATABASE_URL=postgresql://user:password@localhost:5432/promteplat

JWT_SECRET=replace_with_long_random_secret_at_least_32_chars
   
   CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret

# Email (optional for dev, required for real OTP delivery)
MAIL_USER=your_smtp_user
MAIL_PASS=your_smtp_password
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
```

For full production readiness also set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SITE_NAME`, and `NEXT_PUBLIC_SITE_DOMAIN`.

### Database Setup

1. Ensure PostgreSQL is running and that `DATABASE_URL` points to an existing database.
2. Run Prisma migrations:

```bash
npx prisma migrate deploy
# or for first-time local development:
npx prisma migrate dev --name init
```

3. Optionally introspect or generate client:

```bash
npx prisma generate
```

### Running the App Locally

   ```bash
   npm run dev
   ```

The app will start in development mode (e.g. at `http://localhost:3000`).  
The health endpoint `/api/health` can be used to verify DB connectivity and env configuration.

## Database & ORM

- **ORM**: Prisma (`prisma/schema.prisma`).
- **Schema ownership**:
  - `User`: Stores `id`, `name`, `username` (unique), `email` (unique), `password` (bcrypt hash), `role`, timestamps.
  - `OTP`: Stores one OTP per email (unique) with code and creation time.
  - `Prompt`: Owned by `User` via `ownerId`, contains `title`, `category`, `visibility`, `promptContent`, `media` (JSON array of URLs), `likesCount`, soft-delete flags, timestamps.
  - `Like`: Many-to-many join between `User` and `Prompt` with compound uniqueness `@@unique([userId, promptId])`.
- **Migrations strategy**:
  - Managed via Prisma migrations (`prisma/migrations/**`, `prisma.config.ts`).
  - `npx prisma migrate deploy` is appropriate for production deployments.
- **Production safety**:
  - DB connection is created once per runtime in `lib/prisma.js` with safe logging (`query` logs only in development).
  - `prisma.$connect()` is skipped during `next build` via `NEXT_PHASE` guarding.
  - `onDelete: Cascade` for `Prompt` and `Like` relations ensures referential integrity on user deletion.

## API Overview

### Authentication & User APIs

- **`POST /api/user/login`**
  - Body: `{ email | username | usernameEmail, password }`.
  - Behavior: rate-limited; validates input, authenticates user, sets `token` HTTP-only cookie; returns user summary.
  - Protected: public endpoint, but rate-limited.

- **`GET /api/user/me`**
  - Reads `token` cookie, verifies JWT, fetches user, returns `{ user }` or `401`/`404`.
  - Protected: requires valid JWT.

- **`POST /api/user/logout`**
  - Clears auth cookie. **(Implementation required; not implemented if route is missing.)**

- **`POST /api/user/send_register_otp`**
  - Validates `name`, `username`, `email`, `password`; ensures usernames/emails are unique; issues OTP and sends email.
  - Rate-limited per-IP.

- **`POST /api/user/verify_register_otp`**
  - Validates OTP within 10 minutes; creates user; deletes OTP; issues JWT cookie.

- **Forgot password flow**:
  - `POST /api/user/forgot/send_otp` – send OTP.
  - `POST /api/user/forgot/verify_otp` – verify OTP.
  - `POST /api/user/forgot/reset_password` – validate email/OTP/password, update password, delete OTP.

### Prompt APIs

- **`GET /api/prompts`**
  - Returns up to 100 public, non-deleted prompts sorted by `createdAt desc` with owner details.
- **`POST /api/prompts`**
  - Auth-required (`getUserIdFromRequest`).
  - Accepts `FormData` with `title`, `category`, `visibility`, `prompt`, and `files[]`.
  - Sanitizes strings, validates file type/size/count, uploads to Cloudinary with compression, and creates prompt.

- **`POST /api/prompts/new`**
  - Similar to `/api/prompts` but with slightly different validation and media handling; primarily used by the create form.

- **`GET /api/prompts/publicprompt`**
  - Query params: `q`, `category`, `sort` (`recent`|`likes`), `limit` (1–50), `cursor`, `sample`.
  - Sample mode: randomly selects prompts (first paint) via raw SQL and attaches owner info manually.
  - Normal mode: Prisma `findMany` with filters and cursor-based pagination; returns `prompts`, `total`, `nextCursor`, `hasMore`.

- **`GET /api/prompts/mine`**
  - Auth-required; returns `{ prompts }` filtered to `ownerId` and `!isDeleted`.

- **`GET /api/prompts/privateprompt`**
  - Auth-required; optionally enforces `owner` query param matching current user; returns private prompts for that owner.

- **`GET /api/prompts/liked`**
  - Auth-required; finds likes for current user where prompt is public and not deleted; returns flattened prompts.

- **`GET /api/prompts/[id]`**
  - Validates UUID; fetches prompt with owner; enforces visibility (private prompts only for owner); returns prompt.

- **`PATCH /api/prompts/[id]`**
  - Auth-required; owner-only.
  - Supports updating `title`, `category`, `visibility`, `prompt`, and `media` with strong validation and Cloudinary cleanup when media is replaced.

- **`DELETE /api/prompts/[id]`**
  - Auth-required; owner-only.
  - Hard-delete with Cloudinary cleanup if `?hard=1|true`, else soft-delete via `isDeleted` and `deletedAt`.

### Like APIs

- **`POST /api/prompts/[id]/like`**
  - Auth-required; rate-limited (30 req/min per client).
  - Toggles like for a prompt (public, not deleted), updates `likesCount` transactionally; returns `{ liked, likes }`.

- **`GET /api/prompts/[id]/like`**
  - Public, but uses user (if authenticated) to determine `liked` state; returns `{ likes, liked }`.

### Categories & Misc APIs

- **`GET /api/categories`**
  - Returns static categories loaded from `data/categories.json`.

- **`POST /api/upload`**
  - Media upload endpoint using Cloudinary.

- **`GET /api/health`**
  - Imports `_init` to validate env, then checks DB connectivity; returns `healthy/unhealthy` JSON.

### Rate Limiting / Security Controls

- `POST /api/user/login`: 5 requests per 15 minutes per client IP.
- `POST /api/user/send_register_otp`: 5 requests per 15 minutes per client IP.
- `POST /api/user/verify_register_otp`: 10 requests per 15 minutes per client IP.
- `POST /api/user/forgot/reset_password`: 5 requests per 15 minutes per client IP.
- `POST /api/prompts/[id]/like`: 30 requests per minute per client IP.

## Authentication & Authorization

- **Authentication strategy**:
  - JWT tokens signed with `JWT_SECRET` and stored in HTTP-only cookies.
  - Auth helpers centralize token extraction and verification (`lib/apiHelpers.js`, `lib/authHelper.js`).
- **Session handling**:
  - JWT expires in 7 days; cookie includes `secure` in production and `sameSite="lax"`.
  - `/api/user/me` is the canonical way for clients to derive current auth state.
- **Authorization**:
  - Auth helpers `getUserIdFromRequest`, `requireAuth`, and `requireOwnership` enforce access in API handlers.
  - Private prompts and mutating operations check `ownerId === userId`.
  - Like, “mine”, “liked”, and “privateprompt” routes require authentication and enforce resource-level restrictions.
- **Roles/Permissions**:
  - `User.role` exists in schema but no explicit role-based branching is present. **Role-based authorization is not implemented yet.**

## Security Considerations

- **Input validation**:
  - `lib/validation.js` provides:
    - `sanitizeString` and `sanitizeSearchQuery` to prevent XSS and regex injection.
    - `isValidEmail`, `isValidUsername`, `isValidPassword` for strict auth input.
    - File type/size validation (`isValidFileType`, `isValidFileSize`).
  - Prompt routes sanitize and length-limit all user text fields.
- **Auth protection**:
  - Auth cookies are HTTP-only and `secure` in production.
  - JWT secret is validated at startup with minimum length and no fallbacks.
  - `getUserIdFromRequest` returns null on invalid tokens; protected routes respond with 401/403 accordingly.
- **File upload safety**:
  - Restricts uploads to `image/*` and `video/*`, with strict size limits (10MB images, 50MB videos).
  - Rejects suspicious file names (`..`, `/`, `\`) to mitigate path traversal attempts.
  - On prompt media updates/deletes, Cloudinary assets are cleaned up using extracted public IDs; only Cloudinary URLs are accepted on update.
- **Headers & CSP**:
  - `next.config.mjs` defines:
    - `X-Content-Type-Options: nosniff`
    - `X-Frame-Options: DENY`
    - `Referrer-Policy: strict-origin-when-cross-origin`
    - `Content-Security-Policy` limiting scripts, styles, images, fonts, connect-src, frame ancestors, base URI, and form actions.
  - CORS: `Access-Control-Allow-*` headers with configurable origin (via `NEXT_PUBLIC_SITE_URL` in production, `"*"` in dev).
  - API responses are set to `Cache-Control: no-store` to avoid caching sensitive data.
- **Environment validation**:
  - `app/api/_init.js` + `lib/env-validation.js` validate required env variables on server startup, failing fast if misconfigured.
- **Rate limiting**:
  - `lib/rateLimit.js` provides per-identifier (typically IP) throttling for sensitive endpoints.

## Performance & Optimization

- **Caching**:
  - `lib/cache.js` + `lib/cachedApi.js` provide:
    - In-memory caching (auth status, categories).
    - `sessionStorage` caching for prompt lists and “my prompts”.
  - Cache invalidation helpers such as `invalidatePromptCaches` and `invalidateMyPromptsCaches` are called when mutations occur.
- **Pagination & Sampling**:
  - Public prompts use cursor-based pagination (`limit` + `cursor`) and return `hasMore` and `nextCursor`.
  - Initial load may use a “sample” mode (random subset via SQL) for fast, varied first paint.
- **Query optimization**:
  - Prisma queries selectively `select` only needed fields, and indexes are defined on `Prompt` (`visibility`, `ownerId`, `category`, `createdAt`) and `User`/`OTP` tables for common access paths.
- **Media optimization**:
  - Cloudinary uploads set:
    - `fetch_format: "auto"`.
    - For videos: `quality: "auto:eco"`, `video_codec: "auto"`, `bit_rate: "auto"`.
    - For images: `quality: "auto:good"`, `flags: "progressive"`.
- **Runtime optimizations**:
  - `output: "standalone"` for efficient containers.
  - Production builds strip `console.*` (except `error`/`warn`) via `compiler.removeConsole`.

## Deployment

### Production Build Process

   ```bash
npm install
   npm run build
npm run start
```

- `next.config.mjs` is configured for standalone output, suitable for Docker or Node hosting.
- TypeScript errors fail the build; ESLint errors do not (`ignoreDuringBuilds: true`).

### Environment Setup

- Set all required environment variables for production (see Environment Variables section).
- Ensure `DATABASE_URL` points to production PostgreSQL.
- Configure Cloudinary credentials and SMTP credentials for OTP mail.

### Database Migrations

- On each deploy, run:

```bash
npx prisma migrate deploy
```

- For zero-downtime, apply migrations before or as part of the deployment pipeline.

### Hosting Considerations

- Any Node.js-capable host that supports Next.js standalone output is suitable (e.g. container orchestrators, PaaS).
- Ensure:
  - HTTPS termination for `secure` cookies.
  - Proxy forwards `x-forwarded-for` / `x-real-ip` for accurate rate limiting.
  - CORS allowed origin (`NEXT_PUBLIC_SITE_URL`) matches actual frontend URL.

## Monitoring & Logging

- **Logging**:
  - Server uses `console.error` and contextual logs in API route handlers for error reporting.
  - Prisma logs:
    - Development: `["query", "error", "warn"]`.
    - Production: `["error"]`.
- **Request tracing**:
  - `middleware.js` attaches a per-request `X-Request-ID` header generated via `crypto.randomUUID()` for easier correlation in logs.
- **Health checks**:
  - `/api/health` returns status, timestamp, and DB connectivity; suitable for uptime checks and load balancer health probes.
- **External observability**:
  - No integration with external APM/metrics providers is present. **Not implemented yet.**

## Contribution Guidelines

- **Branching**:
  - Use feature branches off `main` or `develop` (e.g. `feature/<short-description>`, `fix/<issue-id>`).
- **Commits**:
  - Write clear, atomic commits with descriptive messages (e.g. `feat: add prompt like toggle endpoint`, `fix: validate OTP expiration`).
  - Avoid mixing unrelated changes in a single commit.
- **Pull Requests**:
  - Keep PRs scoped and focused; include a summary, motivation, and testing notes.
  - Ensure all relevant pages and APIs compile and basic flows (auth, prompt CRUD) are verified.
  - Address review comments promptly and keep discussion technical and concise.
- **Code Quality**:
  - Run `npm run lint` before opening a PR.
  - Follow existing patterns for:
    - Input validation (use `lib/validation.js`).
    - Auth checks (`getUserIdFromRequest`, `requireAuth`, `requireOwnership`).
    - Error handling (consistent status codes and error shapes).
    - Logging (`console.error` with contextual identifiers).
  - When adding new endpoints:
    - Consider rate limiting if user-controllable or security-sensitive.
    - Include appropriate Prisma indexes when adding new query patterns.

## License

License information is not specified in the repository.  
Before public or commercial use, a suitable open-source or proprietary license should be chosen and added as `LICENSE` at the project root.
