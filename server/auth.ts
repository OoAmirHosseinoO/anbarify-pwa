import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import type { AuthUser, UserRole } from '../src/types/pharmacy.ts';

interface StoredUser extends AuthUser {
  passwordSalt: string;
  passwordHash: string;
}

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 16; // 16 hours

const users: StoredUser[] = [];
let adminClaimed = false;

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(user: AuthUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub: string;
      username: string;
      fullName: string;
      role: UserRole;
      exp: number;
    };
    if (typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return {
      id: data.sub,
      username: data.username,
      fullName: data.fullName,
      role: data.role,
    };
  } catch {
    return null;
  }
}

export function hasEnvAdminPassword(): boolean {
  return Boolean(process.env.ANBARIFY_ADMIN_PASSWORD && process.env.ANBARIFY_ADMIN_PASSWORD.trim().length > 0);
}

export function isSetupNeeded(): boolean {
  return !hasEnvAdminPassword() && !adminClaimed;
}

export function toPublicUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
  };
}

export function claimInitialAdmin(
  usernameRaw: string,
  fullNameRaw: string,
  passwordRaw: string
): { user: AuthUser; token: string } | { error: string; status: number } {
  if (!isSetupNeeded()) {
    return { error: 'تنظیم اولیه قبلاً انجام شده است.', status: 409 };
  }
  const username = usernameRaw.trim().toLowerCase();
  const fullName = fullNameRaw.trim() || 'مدیر داروخانه';
  if (username.length < 3 || username.length > 32) {
    return { error: 'نام کاربری باید بین ۳ تا ۳۲ کاراکتر باشد.', status: 400 };
  }
  if (passwordRaw.length < 6) {
    return { error: 'رمز عبور باید حداقل ۶ کاراکتر باشد.', status: 400 };
  }
  const { salt, hash } = hashPassword(passwordRaw);
  const adminUser: StoredUser = {
    id: `usr-${crypto.randomUUID()}`,
    username,
    fullName,
    role: 'admin',
    passwordSalt: salt,
    passwordHash: hash,
  };
  users.push(adminUser);
  adminClaimed = true;
  const pub = toPublicUser(adminUser);
  return { user: pub, token: signToken(pub) };
}

export function authenticateUser(
  usernameRaw: string,
  passwordRaw: string
): { user: AuthUser; token: string } | { error: string; status: number } {
  const username = usernameRaw.trim().toLowerCase();
  if (!username || !passwordRaw) {
    return { error: 'نام کاربری و رمز عبور الزامی است.', status: 400 };
  }

  // Env-configured admin password always takes precedence when set.
  const envAdminPass = process.env.ANBARIFY_ADMIN_PASSWORD?.trim();
  const envAdminUser = (process.env.ANBARIFY_ADMIN_USERNAME?.trim() || 'admin').toLowerCase();
  if (envAdminPass && username === envAdminUser) {
    const { salt, hash } = hashPassword(envAdminPass);
    if (verifyPassword(passwordRaw, salt, hash)) {
      const pub: AuthUser = {
        id: 'usr-env-admin',
        username: envAdminUser,
        fullName: 'مدیر داروخانه',
        role: 'admin',
      };
      return { user: pub, token: signToken(pub) };
    }
    return { error: 'نام کاربری یا رمز عبور اشتباه است.', status: 401 };
  }

  const found = users.find((u) => u.username === username);
  if (!found || !verifyPassword(passwordRaw, found.passwordSalt, found.passwordHash)) {
    return { error: 'نام کاربری یا رمز عبور اشتباه است.', status: 401 };
  }
  const pub = toPublicUser(found);
  return { user: pub, token: signToken(pub) };
}

export function listUsers(): AuthUser[] {
  const base = users.map(toPublicUser);
  if (hasEnvAdminPassword()) {
    const envAdminUser = (process.env.ANBARIFY_ADMIN_USERNAME?.trim() || 'admin').toLowerCase();
    if (!base.some((u) => u.username === envAdminUser)) {
      base.unshift({
        id: 'usr-env-admin',
        username: envAdminUser,
        fullName: 'مدیر داروخانه',
        role: 'admin',
      });
    }
  }
  return base;
}

export function createStaffUser(
  usernameRaw: string,
  fullNameRaw: string,
  passwordRaw: string,
  roleRaw: string
): { user: AuthUser } | { error: string; status: number } {
  const username = usernameRaw.trim().toLowerCase();
  const fullName = fullNameRaw.trim();
  const role: UserRole =
    roleRaw === 'pharmacist' || roleRaw === 'technician' || roleRaw === 'admin'
      ? roleRaw
      : 'technician';

  if (username.length < 3 || username.length > 32) {
    return { error: 'نام کاربری باید بین ۳ تا ۳۲ کاراکتر باشد.', status: 400 };
  }
  if (!fullName) {
    return { error: 'نام و نام خانوادگی کاربر را وارد کنید.', status: 400 };
  }
  if (passwordRaw.length < 6) {
    return { error: 'رمز عبور باید حداقل ۶ کاراکتر باشد.', status: 400 };
  }
  if (users.some((u) => u.username === username)) {
    return { error: 'این نام کاربری قبلاً ثبت شده است.', status: 409 };
  }

  const { salt, hash } = hashPassword(passwordRaw);
  const newUser: StoredUser = {
    id: `usr-${crypto.randomUUID()}`,
    username,
    fullName,
    role,
    passwordSalt: salt,
    passwordHash: hash,
  };
  users.push(newUser);
  return { user: toPublicUser(newUser) };
}

export interface AuthedRequest extends Request {
  user?: AuthUser;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'نشست کاربری معتبر نیست. لطفاً دوباره وارد شوید.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const user = verifyToken(token);
  if (!user) {
    res.status(401).json({ error: 'اعتبار ورود منقضی شده است. لطفاً دوباره وارد شوید.' });
    return;
  }
  req.user = user;
  next();
}
