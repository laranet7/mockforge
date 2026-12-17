import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import type { Collection, Prisma } from '@prisma/client';
import { CollectionsRepository } from './collections.repository';
import { decodeRecord, encodeRecord, MAX_RECORDS, object, overlappingPath, parseSeed, queryRecords, recordKey, settings } from './collection-data';

type CountedCollection = Collection & { _count: { records: number } };
function view({ seedJson, _count, ...metadata }: CountedCollection) {
  return { ...metadata, initialCount: (JSON.parse(seedJson) as unknown[]).length, recordCount: _count.records };
}
@Injectable()
export class CollectionsService {
  constructor(private readonly repository: CollectionsRepository) {}
  private async checkPath(environmentId: string, basePath: string, tx: Prisma.TransactionClient, id?: string) {
    const env=await tx.environment.findUniqueOrThrow({where:{id:environmentId}});
    if(env.mockAuthEnabled&&(basePath==='/auth'||basePath.startsWith('/auth/')))throw new ConflictException('Path reserved for mock authentication');
    const paths = await this.repository.paths(environmentId, tx);
    if (paths.some(other => other.id !== id && overlappingPath(basePath, other.basePath))) {
      throw new ConflictException('Collection base paths cannot overlap in the same environment');
    }
  }
  async create(p: string, e: string, input: unknown) {
    const body = object(input), config = settings(body);
    const rows = parseSeed(Object.hasOwn(body, 'initialRecords') ? body['initialRecords'] : []);
    return this.repository.transaction(async tx => {
      await this.repository.environment(p, e, tx);
      await this.checkPath(e, config.basePath, tx);
      const collection = await tx.collection.create({ data: { ...config, environmentId: e, seedJson: JSON.stringify(rows.map(row => row.value)) } });
      if (rows.length) await tx.mockRecord.createMany({ data: rows.map(({ recordKey, dataJson }) => ({ collectionId: collection.id, recordKey, dataJson })) });
      return view(await this.repository.get(p, e, collection.id, tx));
    });
  }
  async list(p: string, e: string) {
    await this.repository.environment(p, e);
    return (await this.repository.list(e)).map(view);
  }
  async get(p: string, e: string, c: string) { return view(await this.repository.get(p, e, c)); }
  async update(p: string, e: string, c: string, input: unknown) {
    return this.repository.transaction(async tx => {
      const current = await this.repository.get(p, e, c, tx);
      const config = settings(input, current);
      await this.checkPath(e, config.basePath, tx, c);
      await tx.collection.update({ where: { id: c }, data: config });
      return view(await this.repository.get(p, e, c, tx));
    });
  }
  async delete(p: string, e: string, c: string) {
    await this.repository.transaction(async tx => {
      await this.repository.get(p, e, c, tx);
      await tx.collection.delete({ where: { id: c } });
    });
  }
  async reset(p: string, e: string, c: string) {
    return this.repository.transaction(async tx => {
      const collection = await this.repository.get(p, e, c, tx);
      const rows = parseSeed(JSON.parse(collection.seedJson));
      await tx.mockRecord.deleteMany({ where: { collectionId: c } });
      if (rows.length) await tx.mockRecord.createMany({ data: rows.map(({ recordKey, dataJson }) => ({ collectionId: c, recordKey, dataJson })) });
      return view(await this.repository.get(p, e, c, tx));
    });
  }
  async listRecords(p: string, e: string, c: string, query: Record<string, unknown>) {
    await this.repository.get(p, e, c);
    return queryRecords((await this.repository.records(c)).map(decodeRecord), query);
  }
  async getRecord(p: string, e: string, c: string, key: string) {
    await this.repository.get(p, e, c);
    return decodeRecord(await this.repository.record(c, recordKey(key)));
  }
  async createRecord(p: string, e: string, c: string, body: unknown) {
    const row = encodeRecord(body);
    return this.repository.transaction(async tx => {
      const collection = await this.repository.get(p, e, c, tx);
      if (collection._count.records >= MAX_RECORDS) throw new ConflictException('Collection capacity reached');
      const saved = await tx.mockRecord.create({ data: { collectionId: c, recordKey: row.recordKey, dataJson: row.dataJson } });
      return decodeRecord(saved);
    });
  }
  async updateRecord(p: string, e: string, c: string, key: string, body: unknown, patch: boolean) {
    return this.repository.transaction(async tx => {
      await this.repository.get(p, e, c, tx);
      const current = await this.repository.record(c, recordKey(key), tx);
      const data = object(body, 'record');
      if (patch && !Object.keys(data).length) throw new BadRequestException('Provide at least one field');
      const row = encodeRecord(data, decodeRecord(current), patch);
      return decodeRecord(await tx.mockRecord.update({ where: { id: current.id }, data: { dataJson: row.dataJson } }));
    });
  }
  async deleteRecord(p: string, e: string, c: string, key: string) {
    await this.repository.transaction(async tx => {
      await this.repository.get(p, e, c, tx);
      const row = await this.repository.record(c, recordKey(key), tx);
      await tx.mockRecord.delete({ where: { id: row.id } });
    });
  }
  async match(projectSlug: string, environmentSlug: string, path: string) {
    const parent = path.slice(0, path.lastIndexOf('/'));
    if (path.endsWith('/')) return null;
    const result = await this.repository.runtime(projectSlug, environmentSlug, [path, parent]);
    if (!result) return null;
    const key = result.basePath === path ? undefined : path.slice(parent.length + 1);
    if (key !== undefined) recordKey(key);
    return { projectId: result.environment.projectId, environmentId: result.environmentId, collectionId: result.id, key, basePath: result.basePath };
  }
}
