import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  session: {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));
vi.mock('@openpanel/db', () => ({ db }));

const { createSession, validateSessionToken, EMPTY_SESSION } = await import(
  './session'
);
const { EmailNotAllowedError } = await import('./email-policy');

const FUTURE = () => new Date(Date.now() + 1000 * 60 * 60 * 24 * 29);

beforeEach(() => {
  vi.stubEnv('ALLOWED_EMAILS', 'babacar@lomi.africa,hachim@lomi.africa');
  vi.stubEnv('DEMO_USER_ID', '');
  for (const fn of [
    db.user.findUnique,
    db.session.create,
    db.session.findUnique,
  ]) {
    fn.mockReset();
  }
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('createSession (lomi staff rule)', () => {
  it('mints a session for an allowed email', async () => {
    db.user.findUnique.mockResolvedValue({ email: 'Babacar@lomi.africa' });
    const session = await createSession('token', 'user_1');
    expect(session.userId).toBe('user_1');
    expect(db.session.create).toHaveBeenCalledOnce();
  });

  it('refuses an email outside ALLOWED_EMAILS, even on the right domain', async () => {
    db.user.findUnique.mockResolvedValue({ email: 'someone@lomi.africa' });
    await expect(createSession('token', 'user_2')).rejects.toBeInstanceOf(
      EmailNotAllowedError
    );
    expect(db.session.create).not.toHaveBeenCalled();
  });

  it('refuses a user that does not exist', async () => {
    db.user.findUnique.mockResolvedValue(null);
    await expect(createSession('token', 'ghost')).rejects.toBeInstanceOf(
      EmailNotAllowedError
    );
  });
});

describe('validateSessionToken (lomi staff rule)', () => {
  it('keeps a live session of an allowed email', async () => {
    db.session.findUnique.mockResolvedValue({
      id: 's1',
      userId: 'user_1',
      expiresAt: FUTURE(),
      user: { id: 'user_1', email: 'hachim@lomi.africa' },
    });
    const result = await validateSessionToken('token');
    expect(result.userId).toBe('user_1');
  });

  it('drops a live session whose email is no longer allowed', async () => {
    db.session.findUnique.mockResolvedValue({
      id: 's2',
      userId: 'user_2',
      expiresAt: FUTURE(),
      user: { id: 'user_2', email: 'outsider@gmail.com' },
    });
    expect(await validateSessionToken('token')).toEqual(EMPTY_SESSION);
  });
});
