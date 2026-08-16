import { Response } from 'express';

export class ApiResponse {
  public static success(res: Response, data: any = {}, statusCode = 200, meta: Record<string, any> = {}): Response {
    const requestId = (res.req as any)?.requestId || meta.requestId;
    return res.status(statusCode).json({
      success: true,
      data,
      meta: {
        requestId,
        timestamp: new Date().toISOString(),
        ...meta,
      },
    });
  }

  public static error(
    res: Response,
    code: string,
    message: string,
    statusCode = 400,
    details: any = null,
    meta: Record<string, any> = {}
  ): Response {
    const requestId = (res.req as any)?.requestId || meta.requestId;
    return res.status(statusCode).json({
      success: false,
      error: {
        code,
        message,
        details,
      },
      meta: {
        requestId,
        timestamp: new Date().toISOString(),
        ...meta,
      },
    });
  }
}
