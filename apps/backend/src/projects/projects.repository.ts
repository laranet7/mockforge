import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class ProjectsRepository {
  constructor(private readonly db: DatabaseService) {}
  create(data: Prisma.ProjectCreateInput) { return this.db.project.create({ data }); }
  list() { return this.db.project.findMany({ orderBy: { slug: 'asc' } }); }
  find(id: string) { return this.db.project.findUnique({ where: { id } }); }
  update(id: string, data: Prisma.ProjectUpdateInput) { return this.db.project.update({ where: { id }, data }); }
  delete(id: string) { return this.db.project.delete({ where: { id } }); }
}
