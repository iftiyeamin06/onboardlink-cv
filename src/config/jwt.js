// Single source for the signing secret (authService signs, authMiddleware verifies).
export function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET env var is required in production');
  }
  return secret || 'dev-only-secret-change-me'; // local demo only — set JWT_SECRET in .env / Render
}
