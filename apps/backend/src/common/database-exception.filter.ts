import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError, Prisma.PrismaClientInitializationError)
export class DatabaseExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DatabaseExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError | Prisma.PrismaClientInitializationError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const code = exception instanceof Prisma.PrismaClientKnownRequestError ? exception.code : exception.errorCode;
    if (code === 'P2002') {
      response.status(409).json({ statusCode: 409, message: 'A resource with this identifier already exists' });
    } else if (code === 'P2034') {
      response.status(409).json({ statusCode: 409, message: 'Concurrent storage update; retry the request' });
    } else if (code === 'P2003' || code === 'P2014') {
      response.status(409).json({ statusCode: 409, message: 'The resource is referenced by another resource' });
    } else if (code === 'P2025') {
      response.status(404).json({ statusCode: 404, message: 'Resource not found' });
    } else {
      this.logger.error(`Storage operation failed (${code ?? 'unknown'})`);
      response.status(503).json({ statusCode: 503, message: 'Storage unavailable' });
    }
  }
}
