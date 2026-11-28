import { AppError } from './errorMiddleware.js';

export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      const msg =
        allowedRoles.length === 1 && allowedRoles[0] === 'admin'
          ? 'Only administrators can perform this action.'
          : 'Access denied. You do not have permission to perform this action.';
      return next(new AppError(msg, 403));
    }
    return next();
  };
}
