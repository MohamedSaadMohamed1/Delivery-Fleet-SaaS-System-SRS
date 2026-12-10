import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class GlobalHttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalHttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'حدث خطأ داخلي في الخادم — يرجى المحاولة لاحقاً';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const msg = (body as any).message;
        message = msg || exception.message;
      }
    } else {
      const errObj = exception as any;
      // Handle Prisma unique constraint violation cleanly
      if (errObj?.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        message = 'السجل موجود مسبقاً (تعارض في البيانات الفريدة)';
      } else if (errObj?.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        message = 'السجل المطلوب غير موجود';
      } else {
        this.logger.error(
          `Unhandled error on ${req.method} ${req.url}: ${errObj?.message || exception}`,
          errObj?.stack,
        );
      }
    }

    res.status(status).json({
      success: false,
      statusCode: status,
      error: Array.isArray(message) ? message.join(' • ') : message,
      message,
      timestamp: new Date().toISOString(),
      path: req.url,
    });
  }
}
