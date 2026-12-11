import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Endpoint not found',
    path: req.originalUrl,
  });
}

export function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const message =
    status >= 500 && env.nodeEnv === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error';

  res.status(status).json({
    error: message,
  });
}
