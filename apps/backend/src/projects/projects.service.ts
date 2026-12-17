import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateNamespaceDto, UpdateNamespaceDto } from '../common/namespace.dto';
import { ProjectsRepository } from './projects.repository';

@Injectable()
export class ProjectsService {
  constructor(private readonly repository: ProjectsRepository) {}
  create(dto: CreateNamespaceDto) { return this.repository.create({ name: dto.name.trim(), slug: dto.slug }); }
  list() { return this.repository.list(); }
  async get(id: string) {
    const project = await this.repository.find(id);
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }
  update(id: string, dto: UpdateNamespaceDto) {
    if (dto.name === undefined && dto.slug === undefined) throw new BadRequestException('Provide at least one field');
    return this.repository.update(id, { name: dto.name?.trim(), slug: dto.slug });
  }
  async delete(id: string): Promise<void> { await this.repository.delete(id); }
}
