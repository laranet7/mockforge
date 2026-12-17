import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateNamespaceDto, UpdateNamespaceDto } from '../common/namespace.dto';
import { ProjectsService } from '../projects/projects.service';
import { EnvironmentsRepository } from './environments.repository';

@Injectable()
export class EnvironmentsService {
  constructor(private readonly repository: EnvironmentsRepository, private readonly projects: ProjectsService) {}
  async create(projectId: string, dto: CreateNamespaceDto) {
    await this.projects.get(projectId);
    return this.repository.create(projectId, { name: dto.name.trim(), slug: dto.slug });
  }
  async list(projectId: string) {
    await this.projects.get(projectId);
    return this.repository.list(projectId);
  }
  async get(projectId: string, id: string) {
    const environment = await this.repository.find(projectId, id);
    if (!environment) throw new NotFoundException('Environment not found');
    return environment;
  }
  update(projectId: string, id: string, dto: UpdateNamespaceDto) {
    if (dto.name === undefined && dto.slug === undefined) throw new BadRequestException('Provide at least one field');
    return this.repository.update(projectId, id, { name: dto.name?.trim(), slug: dto.slug });
  }
  async delete(projectId: string, id: string): Promise<void> { await this.repository.delete(projectId, id); }
}
