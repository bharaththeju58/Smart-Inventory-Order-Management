export class AppError extends Error {
  constructor(message, statusCode = 500, errors = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path || 'resource'}.`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const details = Object.values(err.errors || {}).map((e) => e.message);
    message = details[0] || 'Validation failed.';
    errors = details;
  } else if (err.code === 11000) {
    statusCode = 409;
    const keys = Object.keys(err.keyPattern || err.keyValue || {});
    if (keys.includes('SKU')) {
      message = 'Product SKU already exists.';
    } else if (keys.includes('email')) {
      message = 'A user with this email already exists.';
    } else if (keys.includes('categoryName')) {
      message = 'Category name already exists.';
    } else if (keys.includes('orderNumber')) {
      message = 'Order number already exists.';
    } else {
      message = 'Duplicate record conflict.';
    }
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired or invalid authentication token. Please sign in again.';
  } else if (statusCode >= 500 && process.env.NODE_ENV === 'production') {
    message = 'An unexpected server error occurred. Please try again.';
  }

  const payload = {
    success: false,
    message,
  };
  if (errors) {
    payload.errors = errors;
  }

  return res.status(statusCode).json(payload);
}
