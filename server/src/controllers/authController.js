import { AUTH_COOKIE_NAME } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { getAuthSetupStatus, loginUser, setupInitialAdmin } from '../services/authService.js';
import { sendSuccess } from '../utils/response.js';

function getCookieOptions(req, rememberMe = false) {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isHttps = req.secure || forwardedProto === 'https';

  const base = {
    httpOnly: true,
    secure: Boolean(isHttps),
    sameSite: isHttps ? 'none' : 'lax',
    path: '/',
  };
  if (isHttps) {
    base.partitioned = true;
  }
  if (rememberMe) {
    base.maxAge = 7 * 24 * 60 * 60 * 1000;
  } else {
    base.maxAge = 8 * 60 * 60 * 1000;
  }
  return base;
}

export const setupStatus = asyncHandler(async (_req, res) => {
  const status = await getAuthSetupStatus();
  return sendSuccess(res, {
    message: 'Setup status retrieved',
    data: status,
  });
});

export const setupAdmin = asyncHandler(async (req, res) => {
  const { name, email, password, seedSampleData } = req.body;
  const { user, token } = await setupInitialAdmin({
    name,
    email,
    password,
    seedSampleData: seedSampleData !== false,
  });

  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions(req, false));
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Administrator account initialized successfully',
    data: { user, token },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe } = req.body;
  const { user, token } = await loginUser({ email, password });

  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions(req, Boolean(rememberMe)));
  return sendSuccess(res, {
    message: 'Signed in successfully',
    data: { user, token },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const opts = getCookieOptions(req, false);
  delete opts.maxAge;
  res.clearCookie(AUTH_COOKIE_NAME, opts);
  return sendSuccess(res, {
    message: 'Signed out successfully',
    data: null,
  });
});

export const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Authenticated user retrieved',
    data: { user: req.user },
  });
});
