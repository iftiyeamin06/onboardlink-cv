import jwt from 'jsonwebtoken';
import { jwtSecret } from '../config/jwt.js';

// Unauthenticated browser hits go to /login; API hits get a plain 401.
function deny(req, res) {
  if (req.originalUrl?.startsWith('/api')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  return res.redirect('/login');
}

// Token sources, in order: httpOnly cookie (browser), Authorization: Bearer (API clients).
export function authenticateToken(req, res, next) {
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : null;
  const token = req.cookies?.token || bearer;
  if (!token) return deny(req, res);
  try {
    req.user = jwt.verify(token, jwtSecret()); // { userId, role, agencyId, iat, exp }
    return next();
  } catch {
    return deny(req, res);
  }
}

// Usage: requireRole('admin') — run after authenticateToken.
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role === role) return next();
    if (req.originalUrl?.startsWith('/api')) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    return res.status(403).render('error', { status: 403, message: 'Forbidden: insufficient permissions.' });
  };
}
