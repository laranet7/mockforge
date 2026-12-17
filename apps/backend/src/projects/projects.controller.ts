import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateNamespaceDto, UpdateNamespaceDto } from '../common/namespace.dto';
import { ProjectsService } from './projects.service';

@ApiTags('Projects')
@Controller('api/projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}
  @Post() create(@Body() dto: CreateNamespaceDto) { return this.projects.create(dto); }
  @Get() list() { return this.projects.list(); }
  @Get(':id') get(@Param('id') id: string) { return this.projects.get(id); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateNamespaceDto) { return this.projects.update(id, dto); }
  @Delete(':id') @HttpCode(204) delete(@Param('id') id: string) { return this.projects.delete(id); }
}
