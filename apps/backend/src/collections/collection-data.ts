import { BadRequestException, ConflictException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { MockRecord } from '@prisma/client';

export type JsonRecord = Record<string, unknown>;
export const MAX_RECORDS = 1000;
const MAX_RECORD_BYTES = 16 * 1024;
const ID = /^[A-Za-z0-9_~.-]{1,128}$/;
const PATH = /^\/(?:[A-Za-z0-9_~.-]+\/)*[A-Za-z0-9_~.-]+$/;
const FIELD = /^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/;

export function object(value: unknown, label = 'body'): JsonRecord {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException(label + ' must be a JSON object');
  }
  return value as JsonRecord;
}

export function recordKey(id: unknown): string {
  if (typeof id !== 'string' && !(typeof id === 'number' && Number.isSafeInteger(id))) {
    throw new BadRequestException('id must be a URL-safe string or safe integer');
  }
  const key = String(id);
  if (!ID.test(key) || key === '.' || key === '..') throw new BadRequestException('id must be a URL-safe path segment');
  return key;
}

export function decodeRecord(row: Pick<MockRecord, 'dataJson'>): JsonRecord {
  return JSON.parse(row.dataJson) as JsonRecord;
}

export function encodeRecord(input: unknown, existing?: JsonRecord, patch = false): { recordKey: string; dataJson: string; value: JsonRecord } {
  const data = object(input, 'record');
  let id = Object.hasOwn(data, 'id') ? data['id'] : existing ? existing['id'] : randomUUID();
  if (existing && !Object.is(existing['id'], id)) throw new BadRequestException('Record id is immutable');
  const key = recordKey(id);
  // Object spread defines own properties, even for user-supplied __proto__ keys.
  const value = { ...(patch ? existing : {}), ...data, id };
  const dataJson = JSON.stringify(value);
  if (Buffer.byteLength(dataJson) > MAX_RECORD_BYTES) throw new BadRequestException('Record exceeds 16 KiB');
  return { recordKey: key, dataJson, value };
}

export function parseSeed(input: unknown): ReturnType<typeof encodeRecord>[] {
  if (!Array.isArray(input) || input.length > MAX_RECORDS) throw new BadRequestException('initialRecords must be an array of at most 1000 records');
  const encoded = input.map(value => encodeRecord(value));
  if (new Set(encoded.map(row => row.recordKey)).size !== encoded.length) throw new ConflictException('Duplicate record id in initialRecords');
  return encoded;
}

export interface CollectionSettings { name: string; basePath: string; enabled: boolean }
export function settings(input: unknown, current?: CollectionSettings): CollectionSettings {
  const body = object(input);
  const fields = current ? ['name', 'basePath', 'enabled'] : ['name', 'basePath', 'enabled', 'initialRecords'];
  if (!Object.keys(body).length || Object.keys(body).some(key => !fields.includes(key))) throw new BadRequestException('Unsupported or missing collection fields');
  const field = (key: keyof CollectionSettings) => Object.hasOwn(body, key) ? body[key] : current?.[key];
  const name = field('name'), basePath = field('basePath'), enabled = field('enabled');
  if (typeof name !== 'string' || !name.trim() || name.length > 100) throw new BadRequestException('name must have 1–100 characters');
  if (typeof basePath !== 'string' || basePath.length > 256 || !PATH.test(basePath) || basePath.split('/').some(s => s === '.' || s === '..')) throw new BadRequestException('basePath must be a literal path without a trailing slash or dot segments');
  if (enabled !== undefined && typeof enabled !== 'boolean') throw new BadRequestException('enabled must be boolean');
  return { name: name.trim(), basePath, enabled: enabled ?? true };
}

export function overlappingPath(a: string, b: string): boolean {
  return a === b || a.startsWith(b + '/') || b.startsWith(a + '/');
}

type Scalar = string | number | boolean | null;
const scalar = (v: unknown): v is Scalar => v === null || ['string', 'number', 'boolean'].includes(typeof v);
const own = (r: JsonRecord, key: string) => Object.hasOwn(r, key) ? r[key] : undefined;

function compare(a: unknown, b: unknown): number {
  if (Object.is(a, b)) return 0;
  if (!scalar(a) || a === null) return (!scalar(b) || b === null) ? 0 : 1;
  if (!scalar(b) || b === null) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
}

export function queryRecords(rows: JsonRecord[], query: Record<string, unknown>) {
  const read = (key: string, fallback: string) => {
    const result = query[key];
    if (result === undefined) return fallback;
    if (typeof result !== 'string' || result.length > 128) throw new BadRequestException('Invalid query parameter: ' + key);
    return result;
  };
  const number = (key: string, fallback: string, max: number) => {
    const raw = read(key, fallback);
    const n = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(n) || n < 1 || n > max) throw new BadRequestException('Invalid query parameter: ' + key);
    return n;
  };
  const page = number('page', '1', 100000), pageSize = number('pageSize', '25', 100);
  const q = read('q', '').toLowerCase(), sort = read('sort', 'id'), order = read('order', 'asc');
  if (!FIELD.test(sort) || !['asc', 'desc'].includes(order)) throw new BadRequestException('Invalid sort or order');
  const filters = Object.keys(query).filter(key => key.startsWith('filter.')).map(key => {
    const field = key.slice(7);
    if (!FIELD.test(field)) throw new BadRequestException('Invalid filter field');
    return [field, read(key, '')] as const;
  });
  if (filters.length > 10) throw new BadRequestException('At most 10 filters are supported');
  if (Object.keys(query).some(key => !['page', 'pageSize', 'q', 'sort', 'order'].includes(key) && !key.startsWith('filter.'))) throw new BadRequestException('Unsupported query parameter');
  const filtered = rows.filter(row => (!q || Object.values(row).some(v => scalar(v) && String(v).toLowerCase().includes(q))) && filters.every(([key, expected]) => {
    const v = own(row, key); return scalar(v) && String(v) === expected;
  }));
  filtered.sort((a, b) => {
    const left = own(a, sort), right = own(b, sort);
    // Missing or null values are always last; ties are broken by record ID.
    const empty = (v: unknown) => !scalar(v) || v === null;
    if (empty(left) !== empty(right)) return empty(left) ? 1 : -1;
    return (order === 'asc' ? 1 : -1) * compare(left, right) || compare(a['id'], b['id']);
  });
  return { items: filtered.slice((page - 1) * pageSize, page * pageSize), total: filtered.length, page, pageSize };
}
