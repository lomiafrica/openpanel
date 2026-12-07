# lomi.africa fork: staff-only Google sign-in

This fork of OpenPanel runs at `panel.lomi.africa` (Railway services `op-api`,
`op-dashboard`, `op-proxy`) and only lets lomi staff in, the same way the admin
app, the CRM and Plane do: Google sign-in, `@lomi.africa` accounts only.

## How it is enforced (server side, `op-api`)

All of it lives in `packages/core/src/modules/auth/src/better-auth.ts`, with the
rule itself in `email-policy.ts`.

| Where | What happens to an email outside the rule |
|---|---|
| Google / GitHub profile lookup | No user is returned unless the provider verified the email **and** it passes the rule. |
| Before any user is created (Google, GitHub, email sign-up, invitations, open registration) | Refused with 403 `EMAIL_NOT_ALLOWED`, before `ALLOW_REGISTRATION` / `ALLOW_INVITATION` are even consulted. An invite cannot get an outside email in. |
| Before any session is created (every sign-in path, 2FA included) | Refused with 403. Accounts that already exist but are outside the rule can no longer sign in. |
| Every request (`resolveSession`) | A session or legacy cookie that belongs to an outside email stops resolving. Existing sessions of non-staff accounts end on the next request. |

The check is case-insensitive and exact on the domain: `a@lomi.africa` passes,
`a@evil.lomi.africa` and `a@lomi.africa.evil.com` do not.

`hd=lomi.africa` is sent to Google's authorize URL as a hint only, so the
account picker favours Workspace accounts. It is not the check. The server rule
above is. The hint is sent only when exactly one domain is allowed and
`ALLOWED_EMAILS` is empty.

## Environment variables (`op-api` service)

| Variable | Value for panel.lomi.africa | Notes |
|---|---|---|
| `GOOGLE_CLIENT_ID` | from the Google OAuth client | required for the Google button to show |
| `GOOGLE_CLIENT_SECRET` | from the Google OAuth client | required |
| `GOOGLE_REDIRECT_URI` | `https://<op-api public host>/oauth/google/callback` | required, must equal the URI registered at Google exactly (see below) |
| `ALLOWED_EMAIL_DOMAINS` | `lomi.africa` | comma-separated. Unset or blank means `lomi.africa`. `*` lifts the domain rule (not recommended). |
| `ALLOWED_EMAILS` | unset | optional comma-separated exact emails. When set it **replaces** the domain rule. |
| `DISABLE_PASSWORD_AUTH` | `true` | hides the email forms, "forgot password" and sign-up form, and unmounts `/api/auth/sign-in/email`, `/sign-up/email`, `/request-password-reset`, `/reset-password` (404). Also hides the dev login. |
| `DISABLE_GITHUB_AUTH` | `true` | hides the GitHub button and refuses GitHub sign-in even if `GITHUB_CLIENT_*` are set. |
| `ALLOW_REGISTRATION` | `true` or unset is fine | open registration cannot bypass the domain rule. Keeping it `false` plus `ALLOW_INVITATION=true` also works, and is the tighter choice. |
| `GITHUB_CLIENT_ID/SECRET` | leave unset | |

The dashboard (`op-dashboard`) needs no new variables: it reads which methods
are on from the API (`auth.providers`).

## Google OAuth client setup

1. Google Cloud console, project used for lomi: APIs & Services, OAuth consent
   screen. Set User type to **Internal** (Workspace) so only `@lomi.africa`
   accounts can even reach consent. This is a second layer, not a replacement for
   the server rule.
2. Credentials, Create credentials, OAuth client ID, type **Web application**.
3. Authorized redirect URI: exactly the value you will put in `GOOGLE_REDIRECT_URI`.
   The callback path is `/oauth/google/callback` on the **API** host, which
   `packages/core/src/modules/auth/auth.routes.ts` forwards to better-auth's
   `/api/auth/callback/google`. For the lomi deploy, if the API is served on the
   same host through `op-proxy`, that is
   `https://panel.lomi.africa/oauth/google/callback`. Otherwise use the public
   `op-api` host, for example `https://<op-api-host>/oauth/google/callback`.
   Check the real host in Railway before registering it.
4. Copy the client ID and secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
   `GSC_GOOGLE_REDIRECT_URI` (Search Console) reuses the same client and is not needed
   for sign-in.
5. Redeploy `op-api`. Open `/login`: only "Sign in with Google" shows.

## Risks and notes

- Set `GOOGLE_*` before `DISABLE_PASSWORD_AUTH=true`, or nobody can sign in.
- The first user is not special-cased: the domain rule applies to them too.
- Staff who currently sign in with a non-lomi email (or a password account on one)
  are locked out after deploy. Add them to `ALLOWED_EMAILS` or change their email.
- `ALLOWED_EMAILS` replaces the domain rule completely; it does not add to it.
- Share links and public dashboards (`signInShare`) are separate from user
  accounts and are not affected.
