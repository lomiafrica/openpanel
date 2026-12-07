import type { AuthConfig } from '../../../config';

type EmailPolicy = Pick<AuthConfig, 'allowedEmailDomains' | 'allowedEmails'>;

function normalize(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Whether this email may hold an account here. `allowedEmails`, when set,
 * replaces the domain rule; with neither set there is no restriction. The
 * domain must match exactly (`@lomi.africa`, not `@evil.lomi.africa`), and the
 * comparison is case-insensitive.
 */
export function isEmailAllowed(
  policy: EmailPolicy,
  email: string | null | undefined
): boolean {
  const { allowedEmailDomains, allowedEmails } = policy;
  if (allowedEmails.length === 0 && allowedEmailDomains.length === 0) {
    return true;
  }
  if (!email) {
    return false;
  }
  const normalized = normalize(email);
  if (allowedEmails.length > 0) {
    return allowedEmails.some((allowed) => normalize(allowed) === normalized);
  }
  const at = normalized.lastIndexOf('@');
  if (at < 1) {
    return false;
  }
  const domain = normalized.slice(at + 1);
  return allowedEmailDomains.some((allowed) => normalize(allowed) === domain);
}

/**
 * The Google `hd` hint, only when exactly one domain is allowed and no exact
 * list overrides it. A hint: the server still checks every email itself.
 */
export function googleHostedDomainHint(
  policy: EmailPolicy
): string | undefined {
  if (policy.allowedEmails.length > 0) {
    return;
  }
  return policy.allowedEmailDomains.length === 1
    ? normalize(policy.allowedEmailDomains[0] as string)
    : undefined;
}
