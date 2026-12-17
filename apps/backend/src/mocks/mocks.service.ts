import { Injectable, NotFoundException } from '@nestjs/common';
import { EnvironmentsService } from '../environments/environments.service';
import { CreateMockDto, UpdateMockDto } from './mock.dto';
import { createDefinition, publicDefinition, updateDefinition } from './mock-definition';
import type { SequenceStep } from './response-controls';
import { MocksRepository } from './mocks.repository';

@Injectable()
export class MocksService {
  constructor(private readonly repository: MocksRepository, private readonly environments: EnvironmentsService) {}
  async create(projectId: string, environmentId: string, dto: CreateMockDto) {
    await this.environments.get(projectId, environmentId);
    return publicDefinition(await this.repository.create(environmentId, createDefinition(dto)));
  }
  async list(projectId: string, environmentId: string) {
    await this.environments.get(projectId, environmentId);
    return (await this.repository.list(projectId, environmentId)).map(publicDefinition);
  }
  private async find(projectId: string, environmentId: string, id: string) {
    const endpoint = await this.repository.find(projectId, environmentId, id);
    if (!endpoint) throw new NotFoundException('Mock endpoint not found');
    return endpoint;
  }
  async get(projectId: string, environmentId: string, id: string) { return publicDefinition(await this.find(projectId, environmentId, id)); }
  async update(projectId: string, environmentId: string, id: string, dto: UpdateMockDto) {
    const current = await this.find(projectId, environmentId, id);
    return publicDefinition(await this.repository.update(projectId, environmentId, id, updateDefinition(current, dto)));
  }
  async delete(projectId: string, environmentId: string, id: string): Promise<void> { await this.repository.delete(projectId, environmentId, id); }
  async resetSequence(p:string,e:string,id:string){return publicDefinition(await this.repository.reset(p,e,id));}
  advance(id:string,environmentId:string,steps:SequenceStep[],mode:string){return this.repository.advance(id,environmentId,steps,mode);}
  async tryResolve(projectSlug: string, environmentSlug: string, method: string, path: string) {
    const endpoint = await this.repository.match(projectSlug, environmentSlug, method, path);
    return endpoint ? { ...publicDefinition(endpoint.row), params:endpoint.params } : null;
  }
}
