import { All, Controller, Param, Req, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { setTimeout } from 'node:timers/promises';
import { hasNoBody } from './mock-definition';
import { MocksService } from './mocks.service';

@ApiExcludeController()
@Controller('mock')
export class MockRuntimeController {
  constructor(private readonly mocks: MocksService) {}

  @All(':projectSlug/:environmentSlug/*path')
  async dispatch(@Param('projectSlug') projectSlug: string, @Param('environmentSlug') environmentSlug: string,
    @Req() req: Request, @Res() res: Response): Promise<void> {
    // Preserve the literal raw path: do not decode percent escapes, trim slash or evaluate patterns.
    const path = '/' + req.path.split('/').slice(4).join('/');
    const endpoint = await this.mocks.resolve(projectSlug, environmentSlug, req.method, path);
    if (endpoint.delayMs > 0) await setTimeout(endpoint.delayMs);
    if (res.destroyed) return;
    res.set(endpoint.headers).status(endpoint.statusCode);
    if (hasNoBody(endpoint.statusCode)) res.end();
    else res.type('application/json').end(JSON.stringify(endpoint.response));
  }
}
