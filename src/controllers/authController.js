import * as authService from '../services/authService.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};
const TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // matches the 7d JWT expiry

export function loginPage(req, res) {
  res.render('login', { error: null });
}

// Browser form posts redirect to /admin/submissions; JSON API clients get { token }.
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  const token = await authService.login(email, password);
  if (!token) {
    return res.status(401).render('login', { error: 'Invalid email or password.' });
  }
  res.cookie('token', token, { ...COOKIE_OPTS, maxAge: TOKEN_MAX_AGE });
  if (req.is('application/json')) return res.json({ token });
  return res.redirect('/admin/submissions');
});

export function logout(req, res) {
  res.clearCookie('token', COOKIE_OPTS);
  return res.redirect('/login');
}
