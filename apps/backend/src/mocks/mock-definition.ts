import { BadRequestException } from '@nestjs/common';
import type { MockEndpoint } from '@prisma/client';
import { validateHeaderName, validateHeaderValue } from 'node:http';
import { routeShape } from '../phase-five/dynamic-path';
import { encodeRules, encodeSequence, validateResponse, type ResponseRule, type SequenceStep } from './response-controls';
import { CreateMockDto, UpdateMockDto, MAX_DELAY_MS, MOCK_METHODS } from './mock.dto';

export interface MockDefinition {
  name: string;
  method: string;
  path: string;
  routeShape: string;
  sequenceJson: string;
  sequenceMode: string;
  statusCode: number;
  delayMs: number;
  enabled: boolean;
  responseJson: string;
  responseMode: string;
  rulesJson: string;
  jitterMs: number;
  failureRate: number;
  failureStatus: number;
  headersJson: string;
}
const BODYLESS = new Set([204, 205, 304]);
export function hasNoBody(status: number): boolean { return BODYLESS.has(status); }

export function encodeResponse(value: unknown): string {
  if (value === undefined) throw new BadRequestException('response is required (null is permitted)');
  const encoded = JSON.stringify(value);
  if (encoded === undefined || Buffer.byteLength(encoded) > 128 * 1024) {
    throw new BadRequestException('response must be JSON and at most 128 KiB');
  }
  return encoded;
}

export function encodeHeaders(headers: Record<string, unknown>): string {
  const entries = Object.entries(headers);
  if (entries.length > 16) throw new BadRequestException('At most 16 response headers are permitted');
  const result: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const [name, value] of entries) {
    const normalized = name.toLowerCase();
    const allowed = /^(x-[a-z0-9-]+|cache-control|retry-after|etag)$/.test(normalized)
      && !/^(x-accel-|x-sendfile|x-powered-by)/.test(normalized);
    if (!allowed || typeof value !== 'string' || value.length > 512 || name.length > 64 || Object.hasOwn(result, normalized)) {
      throw new BadRequestException('Unsupported, duplicate or oversized response header');
    }
    try { validateHeaderName(normalized); validateHeaderValue(normalized, value); }
    catch { throw new BadRequestException('Invalid HTTP response header'); }
    result[normalized] = value;
  }
  return JSON.stringify(result);
}

export function validateDefinition(definition: MockDefinition): MockDefinition {
  definition.routeShape=routeShape(definition.path);
  if(!['hold','cycle'].includes(definition.sequenceMode))throw new BadRequestException('Invalid sequence mode');
  if (!MOCK_METHODS.some(method => method === definition.method) || !Number.isInteger(definition.delayMs)
      || definition.delayMs < 0 || definition.delayMs > MAX_DELAY_MS || !Number.isInteger(definition.statusCode)
      || definition.statusCode < 200 || definition.statusCode > 599) {
    throw new BadRequestException('Invalid HTTP method, status or delay');
  }
  if (hasNoBody(definition.statusCode) && definition.responseJson !== 'null') {
    throw new BadRequestException('Status 204, 205 or 304 requires a null response');
  }
  if (!Number.isInteger(definition.jitterMs) || definition.jitterMs < 0 || definition.delayMs + definition.jitterMs > MAX_DELAY_MS
    || !Number.isInteger(definition.failureRate) || definition.failureRate < 0 || definition.failureRate > 100 || ![503,504].includes(definition.failureStatus)) {
    throw new BadRequestException('Invalid network simulation settings');
  }
  validateResponse(JSON.parse(definition.responseJson), definition.responseMode, definition.statusCode);
  return definition;
}

export function createDefinition(dto: CreateMockDto): MockDefinition {
  return validateDefinition({
    name: dto.name.trim(), method: dto.method, path: dto.path, routeShape: '', sequenceJson: encodeSequence(dto.sequence===undefined?[]:dto.sequence), sequenceMode:dto.sequenceMode??'hold', statusCode: dto.statusCode ?? 200,
    delayMs: dto.delayMs ?? 0, enabled: dto.enabled ?? true,
    responseJson: encodeResponse(dto.response), responseMode: dto.responseMode ?? 'static',
    rulesJson: encodeRules(dto.rules === undefined ? [] : dto.rules), jitterMs: dto.jitterMs ?? 0, failureRate: dto.failureRate ?? 0, failureStatus: dto.failureStatus ?? 503, headersJson: encodeHeaders(dto.headers ?? {}),
  });
}

export function updateDefinition(current: MockEndpoint, dto: UpdateMockDto): MockDefinition {
  if (Object.values(dto).every(value => value === undefined)) throw new BadRequestException('Provide at least one field');
  return validateDefinition({
    name: dto.name?.trim() ?? current.name, method: dto.method ?? current.method, path: dto.path ?? current.path, routeShape: '', sequenceJson:dto.sequence===undefined?current.sequenceJson:encodeSequence(dto.sequence), sequenceMode:dto.sequenceMode??current.sequenceMode,
    statusCode: dto.statusCode ?? current.statusCode, delayMs: dto.delayMs ?? current.delayMs,
    enabled: dto.enabled ?? current.enabled,
    responseJson: dto.response === undefined ? current.responseJson : encodeResponse(dto.response),
    responseMode: dto.responseMode ?? current.responseMode,
    rulesJson: dto.rules === undefined ? current.rulesJson : encodeRules(dto.rules),
    jitterMs: dto.jitterMs ?? current.jitterMs, failureRate: dto.failureRate ?? current.failureRate, failureStatus: dto.failureStatus ?? current.failureStatus,
    headersJson: dto.headers === undefined ? current.headersJson : encodeHeaders(dto.headers),
  });
}

export function publicDefinition({ responseJson, headersJson, rulesJson, routeShape, sequenceJson, ...rest }: MockEndpoint) {
  return { ...rest, sequence:JSON.parse(sequenceJson) as SequenceStep[], response: JSON.parse(responseJson) as unknown, rules: JSON.parse(rulesJson) as ResponseRule[], headers: JSON.parse(headersJson) as Record<string, string> };
}
