import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { json, type Request, type Response, type NextFunction } from 'express';
import { captureMockJson } from './mocks/mock-json';
import { DatabaseExceptionFilter } from './common/database-exception.filter';

function limitJsonDepth(req: Request, res: Response, next: NextFunction): void {
  const pending: Array<{ value: unknown; depth: number }> = [{ value: req.body, depth: 0 }];
  while (pending.length) {
    const item = pending.pop();
    if (!item || !item.value || typeof item.value !== 'object') continue;
    if (item.depth >= 32) {
      res.status(400).json({ statusCode: 400, message: 'JSON nesting exceeds 32 levels' });
      return;
    }
    for (const value of Object.values(item.value)) pending.push({ value, depth: item.depth + 1 });
  }
  next();
}

export function configureApp(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  app.disable('etag');
  const origins = (process.env.CORS_ORIGINS ?? '').split(',').map(origin => origin.trim()).filter(Boolean);
  // Phase 1 is local and unauthenticated. Prevent browser requests through an arbitrary DNS host.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.hostname !== '127.0.0.1' && req.hostname !== 'localhost') {
      res.status(403).json({ statusCode: 403, message: 'Use localhost or 127.0.0.1' });
      return;
    }
    next();
  });
  if (origins.length) app.enableCors({ origin: origins, exposedHeaders: ['x-total-count', 'x-page', 'x-page-size', 'location'] });
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const origin = req.get('origin');
    if (origin && origin !== `http://${req.get('host')}` && !origins.includes(origin)) {
      res.status(403).json({ statusCode: 403, message: 'Origin is not allowed' });
      return;
    }
    if (['POST', 'PUT', 'PATCH'].includes(req.method) && !req.is('application/json')) {
      res.status(415).json({ statusCode: 415, message: 'Use application/json for management requests' });
      return;
    }
    next();
  });
  app.use(json({ limit: '256kb' }));
  app.use(limitJsonDepth);
  app.use((req: Request, _res: Response, next: NextFunction) => { captureMockJson(req); next(); });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true, validationError: { target: false, value: false } }));
  app.useGlobalFilters(new DatabaseExceptionFilter());
  const config = new DocumentBuilder().setTitle('MockForge management API').setDescription('Create projects, environments and static HTTP mocks and persistent collections. Runtime: /mock/{projectSlug}/{environmentSlug}/<path>').setVersion('0.2.0').build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
}
