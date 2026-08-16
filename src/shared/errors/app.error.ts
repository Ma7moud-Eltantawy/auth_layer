export abstract class AppError extends Error {
  public abstract readonly statusCode: number;
  public abstract readonly code: string;
  public readonly details: any;

  constructor(message: string, details: any = null) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  public readonly statusCode = 400;
  public readonly code = 'VALIDATION_ERROR';
}

export class BadRequestError extends AppError {
  public readonly statusCode = 400;
  public readonly code = 'BAD_REQUEST';
}

export class UnauthorizedError extends AppError {
  public readonly statusCode = 401;
  public readonly code = 'UNAUTHORIZED';
}

export class InvalidCredentialsError extends AppError {
  public readonly statusCode = 401;
  public readonly code = 'INVALID_CREDENTIALS';
}

export class InvalidTokenError extends AppError {
  public readonly statusCode = 401;
  public readonly code = 'INVALID_TOKEN';
}

export class ForbiddenError extends AppError {
  public readonly statusCode = 403;
  public readonly code = 'FORBIDDEN';
}

export class UserInactiveError extends AppError {
  public readonly statusCode = 403;
  public readonly code = 'USER_INACTIVE';
}

export class NotFoundError extends AppError {
  public readonly statusCode = 404;
  public readonly code = 'NOT_FOUND';
}

export class UserNotFoundError extends AppError {
  public readonly statusCode = 404;
  public readonly code = 'USER_NOT_FOUND';
}

export class ConflictError extends AppError {
  public readonly statusCode = 409;
  public readonly code = 'CONFLICT';
}

export class UserAlreadyExistsError extends AppError {
  public readonly statusCode = 409;
  public readonly code = 'USER_ALREADY_EXISTS';
}

export class InternalServerError extends AppError {
  public readonly statusCode = 500;
  public readonly code = 'INTERNAL_SERVER_ERROR';
}
