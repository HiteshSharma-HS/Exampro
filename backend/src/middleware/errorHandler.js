export const notFound = (req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });

export const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  let status = err.status || 500;
  let message = err.message || 'Server error';
  if (err.name === 'ValidationError') {
    status = 422;
    message = Object.values(err.errors || {}).map((e) => e.message)[0] || message;
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier';
  } else if (err.code === 11000) {
    status = 409;
    message = `${Object.keys(err.keyValue || { value: 1 })[0]} already exists`;
  } else if (message === 'Not allowed by CORS') {
    status = 403;
  }
  if (status >= 500) console.error(err);
  const safe = status >= 500 && process.env.NODE_ENV === 'production' ? 'Internal server error' : message;
  res.status(status).json({ message: safe, ...(err.extra || {}) });
};
