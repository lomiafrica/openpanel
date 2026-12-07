// lomi.africa: staff-only sign-in. See LOMI.md.

/** Unset or blank ALLOWED_EMAIL_DOMAINS means this; `*` lifts the domain rule. */
const DEFAULT_ALLOWED_EMAIL_DOMAINS = ['lomi.africa'];
const ANY_EMAIL_DOMAIN = '*';
const TRUE_VALUES = new Set(['true', '1']);

export const EMAIL_NOT_ALLOWED_MESSAGE =
  'This email address is not allowed to sign in here. Use your work Google account.';

export interface AuthPolicy {
  /** Empty (with `allowedEmails` empty) means no restriction. */
  allowedEmailDomains: string[];
  /** When non-empty, only these exact emails; the domain rule is ignored. */
  allowedEmails: string[];
  disablePasswordAuth: boolean;
  disableGithubAuth: boolean;
}

type Env = Record<string, string | undefined>;

function splitList(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
}

function isTrue(value: string | undefined): boolean {
  return TRUE_VALUES.has((value ?? '').trim().toLowerCase());
}

/** Read on every call so a test (or a restart with new env) sees the current values. */
export function getAuthPolicy(env: Env = process.env): AuthPolicy {
  const rawDomains = env.ALLOWED_EMAIL_DOMAINS?.trim();
  let allowedEmailDomains = rawDomains
    ? splitList(rawDomains).map((domain) => domain.replace(/^@/, ''))
    : DEFAULT_ALLOWED_EMAIL_DOMAINS;
  if (allowedEmailDomains.includes(ANY_EMAIL_DOMAIN)) {
    allowedEmailDomains = [];
  }
  return {
    allowedEmailDomains,
    allowedEmails: splitList(env.ALLOWED_EMAILS),
    disablePasswordAuth: isTrue(env.DISABLE_PASSWORD_AUTH),
    disableGithubAuth: isTrue(env.DISABLE_GITHUB_AUTH),
  };
}

/**
 * Whether this email may hold an account and a session here. Case-insensitive;
 * the domain must match exactly (`@lomi.africa`, not `@x.lomi.africa`).
 */
export function isEmailAllowed(
  email: string | null | undefined,
  policy: AuthPolicy = getAuthPolicy()
): boolean {
  const { allowedEmailDomains, allowedEmails } = policy;
  if (allowedEmails.length === 0 && allowedEmailDomains.length === 0) {
    return true;
  }
  if (!email) {
    return false;
  }
  const normalized = email.trim().toLowerCase();
  if (allowedEmails.length > 0) {
    return allowedEmails.includes(normalized);
  }
  const at = normalized.lastIndexOf('@');
  if (at < 1) {
    return false;
  }
  return allowedEmailDomains.includes(normalized.slice(at + 1));
}

/** Google's `hd` hint: only for a single allowed domain and no exact list. */
export function googleHostedDomainHint(
  policy: AuthPolicy = getAuthPolicy()
): string | undefined {
  if (policy.allowedEmails.length > 0) {
    return undefined;
  }
  return policy.allowedEmailDomains.length === 1
    ? policy.allowedEmailDomains[0]
    : undefined;
}

export class EmailNotAllowedError extends Error {
  constructor() {
    super(EMAIL_NOT_ALLOWED_MESSAGE);
    this.name = 'EmailNotAllowedError';
  }
}
