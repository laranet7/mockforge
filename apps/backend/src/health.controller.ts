import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { DatabaseService } from './database/database.service';
import { PublicRoute } from './auth/admin-auth';

@PublicRoute()
@ApiTags('Health')
@Controller()
export class HealthController {
  constructor(private readonly db:DatabaseService) {}
  @Get('health') get(): { status: 'ok' } { return { status: 'ok' }; }
  @Get('ready') async ready() {
    try { await this.db.environment.count(); return { status: 'ready' }; }
    catch { throw new ServiceUnavailableException('Database is not ready'); }
  }
}
