import { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/errors/app.error';
import { ApiResponse } from '../responses/api-response';
import { logger } from '../../shared/utils/logger';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof AppError) {
    logger.warn(`Handled application error [${err.code}]: ${err.message}`);
    return ApiResponse.error(res, err.code, err.message, err.statusCode, err.details);
  }

  logger.error(`Unhandled system exception: ${err.message}`, { stack: err.stack });

  return ApiResponse.error(
    res,
    'INTERNAL_SERVER_ERROR',
    'An unexpected internal server error occurred',
    500
  );
};
