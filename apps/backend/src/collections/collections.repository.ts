import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { DatabaseService } from '../database/database.service';

type Client = Prisma.TransactionClient;
@Injectable()
export class CollectionsRepository {
  constructor(private readonly db: DatabaseService) {}
  transaction<T>(work: (tx: Client) => Promise<T>) { return this.db.$transaction(work); }
  async environment(projectId: string, environmentId: string, tx: Client = this.db) {
    const env = await tx.environment.findFirst({ where: { id: environmentId, projectId } });
    if (!env) throw new NotFoundException('Environment not found');
    return env;
  }
  async get(projectId: string, environmentId: string, collectionId: string, tx: Client = this.db) {
    const collection = await tx.collection.findFirst({ where: { id: collectionId, environmentId, environment: { projectId } }, include: { _count: { select: { records: true } } } });
    if (!collection) throw new NotFoundException('Collection not found');
    return collection;
  }
  list(environmentId: string, tx: Client = this.db) {
    return tx.collection.findMany({ where: { environmentId }, orderBy: { basePath: 'asc' }, include: { _count: { select: { records: true } } } });
  }
  paths(environmentId: string, tx: Client) { return tx.collection.findMany({ where: { environmentId }, select: { id: true, basePath: true } }); }
  async record(collectionId: string, key: string, tx: Client = this.db) {
    const row = await tx.mockRecord.findUnique({ where: { collectionId_recordKey: { collectionId, recordKey: key } } });
    if (!row) throw new NotFoundException('Record not found');
    return row;
  }
  records(collectionId: string, tx: Client = this.db) { return tx.mockRecord.findMany({ where: { collectionId } }); }
  runtime(projectSlug: string, environmentSlug: string, paths: string[]) {
    return this.db.collection.findFirst({ where: { enabled: true, basePath: { in: paths }, environment: { slug: environmentSlug, project: { slug: projectSlug } } }, include: { environment: { select: { projectId: true } } } });
  }
}
