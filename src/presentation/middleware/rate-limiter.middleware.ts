import rateLimit from 'express-rate-limit';
import { ApiResponse } from '../responses/api-response';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return ApiResponse.error(
      res,
      'TOO_MANY_REQUESTS',
      'Too many authentication requests, please try again later.',
      429
    );
  },
});

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return ApiResponse.error(res, 'TOO_MANY_REQUESTS', 'Rate limit exceeded.', 429);
  },
});
