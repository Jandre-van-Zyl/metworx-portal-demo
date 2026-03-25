// HTTP Error Classes
export class HttpError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const BadRequestError = (message = "Bad request", details = null) =>
  new HttpError(400, "BAD_REQUEST", message, details);

export const UnauthorizedError = (message = "Unauthorized") =>
  new HttpError(401, "UNAUTHORIZED", message);

export const ForbiddenError = (message = "Forbidden") =>
  new HttpError(403, "FORBIDDEN", message);

export const NotFoundError = (message = "Resource not found") =>
  new HttpError(404, "NOT_FOUND", message);

export const ConflictError = (message = "Resource conflict") =>
  new HttpError(409, "CONFLICT", message);

export const InternalServerError = (message = "Internal server error") =>
  new HttpError(500, "INTERNAL_ERROR", message);

// Pagination Utilities
export const getPaginationParams = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10));
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

export const createPaginationResponse = (data, total, page, limit) => ({
  data,
  pagination: {
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  },
});
