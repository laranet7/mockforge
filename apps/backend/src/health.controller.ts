import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { PublicRoute } from './auth/admin-auth';

@PublicRoute()
@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get() get(): { status: 'ok' } { return { status: 'ok' }; }
}
