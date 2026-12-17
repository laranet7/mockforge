import { ConflictException, Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type { MockDefinition } from './mock-definition';

@Injectable()
export class MocksRepository {
  constructor(private readonly db: DatabaseService) {}
  create(environmentId: string, data: MockDefinition) { return this.db.$transaction(async tx => {
    const env = await tx.environment.findUniqueOrThrow({where:{id:environmentId}});
    if (env.mockAuthEnabled && (data.path === '/auth' || data.path.startsWith('/auth/'))) throw new ConflictException('Path reserved for mock authentication');
    return tx.mockEndpoint.create({data:{...data,environmentId}});
  }); }
  list(projectId: string, environmentId: string) { return this.db.mockEndpoint.findMany({ where: { environmentId, environment: { projectId } }, orderBy: [{ path: 'asc' }, { method: 'asc' }] }); }
  find(projectId: string, environmentId: string, id: string) { return this.db.mockEndpoint.findFirst({ where: { id, environmentId, environment: { projectId } } }); }
  async update(projectId: string, environmentId: string, id: string, data: MockDefinition) {
    // The service has already validated the scoped parent. Environment ownership is immutable.
    return this.db.$transaction(async tx => {
      const env = await tx.environment.findUniqueOrThrow({where:{id:environmentId,projectId}});
      if(env.mockAuthEnabled && (data.path === '/auth' || data.path.startsWith('/auth/'))) throw new ConflictException('Path reserved for mock authentication');
      return tx.mockEndpoint.update({where:{id,environmentId,environment:{projectId}},data});
    });
  }
  delete(projectId: string, environmentId: string, id: string) { return this.db.mockEndpoint.delete({ where: { id, environmentId, environment: { projectId } } }); }
  match(projectSlug: string, environmentSlug: string, method: string, path: string) {
    return this.db.mockEndpoint.findFirst({ where: { method, path, enabled: true, environment: { slug: environmentSlug, project: { slug: projectSlug } } } });
  }
}
