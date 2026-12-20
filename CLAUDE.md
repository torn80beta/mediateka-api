# AGENTS.md

## Docs

- `PRD.md` — Read before changing account access, media identity, list behavior, status transitions, ratings, or completion dates.
- `README.md` — Read for local setup, server startup, and manual API requests.
- `ROADMAP.md` — Read when choosing the next task.
- `specs/` — Read the relevant feature specification before implementing or changing that feature.
- `docs/openapi.yaml` — Update the OpenAPI description whenever an API endpoint changes.

## Reuse

- Use `validate` from `src/middleware/validate.ts` in routers. Read the parsed body from `req.body` and the parsed query and route parameters from `res.locals.query` and `res.locals.params`. Keep field-level validation responses in `src/middleware/error-handler.ts`.
- Use `registerSchema` and `loginSchema` from `src/auth/auth.schema.ts` for auth request bodies. Share their existing email normalization and use the inferred input types in controllers and services.
- Use `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, and `mediaIdParamsSchema` from `src/media/media.schema.ts`. Reuse its title, rating, and Prisma-backed enum schemas when extending media validation.
- Use `authenticate` and `getAuthUser` from `src/middleware/authenticate.ts` for protected routes. Use `readSessionToken`, `setSessionCookie`, and `clearSessionCookie` for session cookies. Keep token hashing in `src/helpers/hash-token.ts` and session lookup in `src/auth/auth.service.ts`.
- Use `applyCompletionRule` from `src/media/completion-rule.ts` for create and update. Pass the persisted item on update so the rule can use its existing status, rating, and completion date.
- Use `env` from `src/config/env.ts` for validated configuration and `prisma` from `src/db/prisma.ts` for database access. Scope media queries to the authenticated user ID.

## Checks

Run from the repository root with Node.js 24 or later. In Windows PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`.

- `npm.cmd run lint` runs ESLint.
- `npm.cmd run typecheck` runs TypeScript with `noEmit`.
- `npm.cmd run format:check` checks formatting across the repository. In the restricted workspace it exits with `EPERM` on `.env.example`.
- `node ./node_modules/prettier/bin/prettier.cjs --check "*.md"` checks formatting of root Markdown files.

## Pitfalls

- Vitest global setup deletes `test.db` and applies Prisma migrations to recreate it. Use the read-only checks above when database or file changes are out of scope. Setup, database reset, seed, and format-write scripts also make changes.
- Keep environment files and session cookie jars private. Use `src/config/env.ts` to look up configuration variable names.
- Prisma generates `generated/prisma/` from `prisma/schema.prisma`. Make schema edits at the source when authorized.
- Use `curl.exe` for the README examples on Windows. Pick the quoting example for the installed PowerShell version.
