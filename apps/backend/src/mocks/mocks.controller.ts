import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { getMockJson } from './mock-json';
import { ApiTags } from '@nestjs/swagger';
import { CreateMockDto, UpdateMockDto } from './mock.dto';
import { MocksService } from './mocks.service';

@ApiTags('Mock endpoints')
@Controller('api/projects/:projectId/environments/:environmentId/endpoints')
export class MocksController {
  constructor(private readonly mocks: MocksService) {}
  @Post() create(@Param('projectId') p: string, @Param('environmentId') e: string, @Body() dto: CreateMockDto, @Req() req: Request) { return this.mocks.create(p, e, { ...dto, ...getMockJson(req) }); }
  @Get() list(@Param('projectId') p: string, @Param('environmentId') e: string) { return this.mocks.list(p, e); }
  @Get(':id') get(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') id: string) { return this.mocks.get(p, e, id); }
  @Patch(':id') update(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') id: string, @Body() dto: UpdateMockDto, @Req() req: Request) { return this.mocks.update(p, e, id, { ...dto, ...getMockJson(req) }); }
  @Post(':id/reset-sequence') @HttpCode(200) reset(@Param('projectId') p:string,@Param('environmentId') e:string,@Param('id') id:string){return this.mocks.resetSequence(p,e,id);}
  @Delete(':id') @HttpCode(204) delete(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') id: string) { return this.mocks.delete(p, e, id); }
}
