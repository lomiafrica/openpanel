# lomi.africa fork, OpenPanel 2.3.0: staff-only Google sign-in

`panel.lomi.africa` runs upstream OpenPanel **2.3.0** on Railway, in the `openpanel`
project. This branch is the upstream `v2.3.0` tag plus a staff-only sign-in rule.
The result matches lomi's other internal apps (admin, CRM, Plane): "Sign in with
Google", and only allowlisted lomi staff get in.

`main` in this fork is OpenPanel v3, which needs Kafka/Redpanda. Do not deploy
`main` to the current stack.

## What the rule does (server side, in `op-api`)

The rule lives in `packages/auth/src/email-policy.ts`.

| Path | Behaviour for an email outside the rule |
|---|---|
| Google callback (`apps/api/src/controllers/oauth-callback.controller.tsx`) | Redirects to `/login?error=…not allowed…`. No user and no session is created. Google must report `email_verified`. |
| GitHub callback | Refused outright when `DISABLE_GITHUB_AUTH=true`. Otherwise the same email rule applies. |
| `auth.signUpEmail`, `auth.signInEmail` (tRPC) | Refused (401) before any lookup. |
| `createSession` (`packages/auth/src/session.ts`) | Backstop on every sign-in path, 2FA included: no session for an email outside the rule. |
| `validateSessionToken` | Existing sessions of emails outside the rule stop resolving on the next request. |
| `DISABLE_PASSWORD_AUTH=true` | `signUpEmail`, `signInEmail`, `signInTotp`, `resetPassword` and `requestResetPassword` are refused. |

Matching is case-insensitive and exact on the domain (`a@lomi.africa` passes,
`a@x.lomi.africa` does not).

`hd=<domain>` is added to the Google authorize URL as a hint only. It is sent only
when exactly one domain is allowed and `ALLOWED_EMAILS` is empty. With
`ALLOWED_EMAILS` set it is not sent.

A staff member who already has an **email/password** account with an allowed
email gets their Google account linked on the first Google sign-in. Otherwise
they would be locked out once password sign-in is off. Linking applies to Google
only, because Google has verified the email.

The dashboard (`op-dashboard`) asks the API which methods are on (`auth.providers`).
It hides the GitHub button, the email form and the "Create one today" link
accordingly. **The dashboard needs no new env vars.**

## Environment variables, set on `op-api` only

| Variable | Value | Notes |
|---|---|---|
| `GOOGLE_CLIENT_ID` | client "lomi. panel" (`898344733727-k7bn0gtojl37088b1i5jf9vf551l409q.apps.googleusercontent.com`) | Already read by 2.3.0 |
| `GOOGLE_CLIENT_SECRET` | from the same client | Already read by 2.3.0 |
| `GOOGLE_REDIRECT_URI` | `https://panel.lomi.africa/api/oauth/google/callback` | The API route is `/oauth/google/callback` (`app.ts` registers the router under `/oauth`). `op-proxy` serves the API under `/api`. This value is already registered on the Google client. |
| `ALLOWED_EMAILS` | `babacar@lomi.africa,hachim@lomi.africa,housseinou@lomi.africa` | When set, it **replaces** the domain rule. |
| `ALLOWED_EMAIL_DOMAINS` | leave unset | Unset or blank means `lomi.africa`, and `*` lifts the rule. Ignored while `ALLOWED_EMAILS` is set. |
| `DISABLE_PASSWORD_AUTH` | `true` | `true` or `1` |
| `DISABLE_GITHUB_AUTH` | `true` | `true` or `1` |
| `ALLOW_REGISTRATION` / `ALLOW_INVITATION` | keep as they are | Open registration cannot bypass the allowlist. |

The Arctic OAuth clients read env at process start, so a redeploy or restart is
needed after changing these.

## Building on Railway

Railway already builds `lomiafrica/crm` from GitHub, so its GitHub app can see the
`lomiafrica` org. `lomiafrica/openpanel` is public. Confirm in the dashboard that
the app's repo selection includes `openpanel`.

Deploy from the branch `lomi/2.3.0` once this PR is merged into it. Do not use
`main`. For each service:

| Service | Source | Dockerfile path | Root dir | Start command |
|---|---|---|---|---|
| `op-api` | `lomiafrica/openpanel` @ `lomi/2.3.0` | `apps/api/Dockerfile` | `/` (repo root; the Dockerfile copies `packages/`) | keep the current one: `sh -c "echo Running migrations...; CI=true pnpm -r run migrate:deploy; exec pnpm start"` |
| `op-dashboard` | `lomiafrica/openpanel` @ `lomi/2.3.0` | `apps/start/Dockerfile` | `/` | image default (`node .output/server/index.mjs`) |
| `op-worker` | keep `lindesvard/openpanel-worker:2.3.0` | (`apps/worker/Dockerfile` if ever needed) | | unchanged |

`op-worker` does not import `@openpanel/auth` or `@openpanel/trpc`, so it does not
need rebuilding. Set the builder to `DOCKERFILE`; the services currently show
`RAILPACK` because they run images. Keep the healthchecks: `/healthcheck` on api,
`/api/healthcheck` on the dashboard. The upstream images were published from this
tag. There are no database migrations in this change.

Order: set the Google variables, `ALLOWED_EMAILS` and the two flags on `op-api`
with `skipDeploys`. Then switch `op-api` and `op-dashboard` to the repo, and deploy both.

## Risks

- Every account whose email is not in `ALLOWED_EMAILS` is locked out, and its
  sessions stop working. That includes anyone who signed up with another email.
- If the Google variables are wrong while `DISABLE_PASSWORD_AUTH=true`, nobody can sign in.
  To recover, unset `DISABLE_PASSWORD_AUTH` (allowlisted emails can then still use a password).
- Upstream upgrades of OpenPanel 2.x need this branch rebased onto the new tag.
