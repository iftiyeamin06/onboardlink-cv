import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import * as store from '../repositories/store.js';
import { jwtSecret } from '../config/jwt.js';

// Returns a signed JWT on valid credentials, null otherwise (never throws on bad login).
// Token payload: { userId, role, agencyId } (+ iat/exp added by jsonwebtoken).
export async function login(email, password) {
  if (!email || !password) return null;
  const user = await store.getUserByEmail(String(email).trim().toLowerCase());
  if (!user) return null;
  if (!(await bcrypt.compare(password, user.password_hash))) return null;
  return jwt.sign(
    { userId: user.id, role: user.role, agencyId: user.agency_id ?? null },
    jwtSecret(),
    { expiresIn: '7d' },
  );
}
