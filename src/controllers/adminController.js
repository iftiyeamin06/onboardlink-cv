import * as store from '../repositories/store.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';

// Protected by authMiddleware (see adminRoutes.js). req.user comes from the verified JWT.
export const listSubmissions = asyncHandler(async (req, res) => {
  const submissions = await store.getAllSubmissions();
  res.render('admin-submissions', { submissions, user: req.user });
});
