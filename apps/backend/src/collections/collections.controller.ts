import { Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Req } from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CollectionsService } from './collections.service';

const collectionSchema = { type: 'object' as const, properties: {
  name: { type: 'string', example: 'Products' }, basePath: { type: 'string', example: '/api/products' },
  enabled: { type: 'boolean', default: true }, initialRecords: { type: 'array', items: { type: 'object', additionalProperties: true }, example: [{ id: 1, name: 'Notebook' }] }
}, required: ['name', 'basePath'] };
const recordSchema = { type: 'object' as const, additionalProperties: true, example: { id: 1, name: 'Demo' } };

@ApiTags('Collections')
@Controller('api/projects/:projectId/environments/:environmentId/collections')
export class CollectionsController {
  constructor(private readonly collections: CollectionsService) {}
  @Post() @ApiBody({ schema: collectionSchema })
  create(@Param('projectId') p: string, @Param('environmentId') e: string, @Req() req: Request) { return this.collections.create(p, e, req.body); }
  @Get() list(@Param('projectId') p: string, @Param('environmentId') e: string) { return this.collections.list(p, e); }
  @Get(':id') get(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') c: string) { return this.collections.get(p, e, c); }
  @Patch(':id') @ApiBody({ schema: { type: 'object', additionalProperties: false, properties: { name: { type: 'string' }, basePath: { type: 'string' }, enabled: { type: 'boolean' } } } })
  update(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') c: string, @Req() req: Request) { return this.collections.update(p, e, c, req.body); }
  @Delete(':id') @HttpCode(204)
  delete(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') c: string) { return this.collections.delete(p, e, c); }
  @Post(':id/reset') @HttpCode(200) @ApiBody({ schema: { type: 'object', example: {} } })
  reset(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') c: string) { return this.collections.reset(p, e, c); }
  @Get(':id/records') listRecords(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') c: string, @Req() req: Request) { return this.collections.listRecords(p, e, c, req.query); }
  @Get(':id/records/:key') getRecord(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') c: string, @Param('key') key: string) { return this.collections.getRecord(p, e, c, key); }
  @Post(':id/records') @ApiBody({ schema: recordSchema })
  createRecord(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') c: string, @Req() req: Request) { return this.collections.createRecord(p, e, c, req.body); }
  @Put(':id/records/:key') @ApiBody({ schema: recordSchema })
  replaceRecord(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') c: string, @Param('key') key: string, @Req() req: Request) { return this.collections.updateRecord(p, e, c, key, req.body, false); }
  @Patch(':id/records/:key') @ApiBody({ schema: recordSchema })
  patchRecord(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') c: string, @Param('key') key: string, @Req() req: Request) { return this.collections.updateRecord(p, e, c, key, req.body, true); }
  @Delete(':id/records/:key') @HttpCode(204)
  deleteRecord(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') c: string, @Param('key') key: string) { return this.collections.deleteRecord(p, e, c, key); }
}
