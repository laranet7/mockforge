import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateNamespaceDto, UpdateNamespaceDto } from '../common/namespace.dto';
import { EnvironmentsService } from './environments.service';

@ApiTags('Environments')
@Controller('api/projects/:projectId/environments')
export class EnvironmentsController {
  constructor(private readonly environments: EnvironmentsService) {}
  @Post() create(@Param('projectId') projectId: string, @Body() dto: CreateNamespaceDto) { return this.environments.create(projectId, dto); }
  @Get() list(@Param('projectId') projectId: string) { return this.environments.list(projectId); }
  @Get(':id') get(@Param('projectId') projectId: string, @Param('id') id: string) { return this.environments.get(projectId, id); }
  @Patch(':id') update(@Param('projectId') projectId: string, @Param('id') id: string, @Body() dto: UpdateNamespaceDto) { return this.environments.update(projectId, id, dto); }
  @Delete(':id') @HttpCode(204) delete(@Param('projectId') projectId: string, @Param('id') id: string) { return this.environments.delete(projectId, id); }
}
