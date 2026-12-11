import * as pageService from '../services/pageService.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';

// Traffic cop only: ask the service, render the view. Token is passed to the
// view separately (form action target for Session 3), never inside the DTO.
export const renderClientForm = asyncHandler(async (req, res, next) => {
  const { token } = req.params;
  const page = await pageService.getPublicPage(token);
  if (!page) {
    const err = new Error('This onboarding link is invalid or expired.');
    err.status = 404;
    return next(err);
  }
  res.render('client-form', { page, token, title: `Onboarding - ${page.clientName}` });
});

// POST /api/submit/:token — service does the mapping/saving; unknown token -> 404 page.
export const submitOnboarding = asyncHandler(async (req, res, next) => {
  const { token } = req.params;
  const formData = req.body;
  const result = await pageService.processSubmission(token, formData);
  if (!result) {
    const err = new Error('This onboarding link is invalid or expired.');
    err.status = 404;
    return next(err);
  }
  res.render('success', result);
});
