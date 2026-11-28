import User from '../models/User.js';
import { verifyAuthToken } from '../utils/jwt.js';
import { AppError, asyncHandler } from './errorMiddleware.js';

export const AUTH_COOKIE_NAME = 'sioms_token';

export const protect = asyncHandler(async (req, _res, next) => {
  let token = null;
  let usedCookie = false;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    token = req.cookies[AUTH_COOKIE_NAME];
    usedCookie = true;
  } else if (req.headers.cookie) {
    const cookies = Object.fromEntries(
      req.headers.cookie.split(';').map((part) => {
        const idx = part.indexOf('=');
        if (idx === -1) return [part.trim(), ''];
        return [part.slice(0, idx).trim(), decodeURIComponent(part.slice(idx + 1).trim())];
      })
    );
    if (cookies[AUTH_COOKIE_NAME]) {
      token = cookies[AUTH_COOKIE_NAME];
      usedCookie = true;
    }
  }

  if (!token) {
    throw new AppError('Authentication required. Please sign in.', 401);
  }

  // CSRF check for cookie-authenticated mutations
  if (usedCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
    const origin = req.headers.origin;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    let sameOrigin = false;
    if (origin && host) {
      try {
        sameOrigin = new URL(origin).host === host;
      } catch {
        sameOrigin = false;
      }
    }
    if (!hasCustomHeader && !sameOrigin) {
      throw new AppError('Invalid request origin for state-changing operation.', 403);
    }
  }

  const decoded = verifyAuthToken(token);
  const user = await User.findById(decoded.id);

  if (!user) {
    throw new AppError('User account no longer exists.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  req.user = user;
  next();
});
