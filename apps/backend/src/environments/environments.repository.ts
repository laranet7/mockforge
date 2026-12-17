import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class EnvironmentsRepository {
  constructor(private readonly db: DatabaseService) {}
  create(projectId: string, data: { name: string; slug: string }) { return this.db.environment.create({ data: { ...data, projectId } }); }
  list(projectId: string) { return this.db.environment.findMany({ where: { projectId }, orderBy: { slug: 'asc' } }); }
  find(projectId: string, id: string) { return this.db.environment.findFirst({ where: { projectId, id } }); }
  update(projectId: string, id: string, data: Prisma.EnvironmentUpdateInput) { return this.db.environment.update({ where: { id, projectId }, data }); }
  delete(projectId: string, id: string) { return this.db.environment.delete({ where: { id, projectId } }); }
}
