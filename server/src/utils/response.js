export function sendSuccess(res, { statusCode = 200, message = 'Success', data = null, pagination = undefined } = {}) {
  const body = {
    success: true,
    message,
    data,
  };
  if (pagination) {
    body.pagination = pagination;
  }
  return res.status(statusCode).json(body);
}

export function buildPagination({ page = 1, limit = 10, total = 0 }) {
  const safeLimit = Math.max(1, Number(limit) || 10);
  const safePage = Math.max(1, Number(page) || 1);
  return {
    page: safePage,
    limit: safeLimit,
    total,
    totalPages: Math.ceil(total / safeLimit) || 1,
  };
}
