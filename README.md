# Later

Later is an app for managing fleeting notes.

- [`CLAUDE.md`](CLAUDE.md): commands, architecture and conventions.
- [`docs/code-style.md`](docs/code-style.md): every code style rule, and what enforces it.
- [`docs/sdd-workflow.md`](docs/sdd-workflow.md): the change loop.
- [`docs/branching-and-releases.md`](docs/branching-and-releases.md): branching, versioning and releases.

## Getting started

You need Node 24.11 or later, pnpm 9 and Docker.

```sh
pnpm install

# Local Postgres 17 on port 5432
cd apps/api && docker compose up -d && cd ../..
```

Create `apps/api/.env`:

```sh
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/later
FRONTEND_URL=http://localhost:5175
PORT=3000
JWT_ACCESS_SECRET=<any random string, e.g. from `openssl rand -hex 32`>
JWT_REFRESH_SECRET=<another random string>
```

Create `apps/web/.env`:

```sh
VITE_BASE_URL=http://localhost:3000/api
```

Then apply the migrations, generate the Prisma client and start both apps:

```sh
pnpm --filter api run db:migrate:local
pnpm --filter api exec prisma generate
pnpm dev    # api on http://localhost:3000 (Swagger at /api/docs), web on http://localhost:5175
```

New users can't log in until they're verified. After you register in the app, verify your user by hand via DBeaver.
