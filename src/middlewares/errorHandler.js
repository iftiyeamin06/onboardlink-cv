export function notFound(req, res, next) {
  const err = new Error('Not found');
  err.status = 404;
  next(err);
}

// Express needs the 4-arg signature to recognise this as error middleware.
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).render('error', {
    status,
    message: status === 404 ? 'This link is invalid or expired.' : 'Something went wrong. Please try again.',
  });
}
