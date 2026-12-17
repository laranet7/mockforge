import { BadRequestException } from '@nestjs/common';
import { randomInt, randomUUID } from 'node:crypto';
import { validateTemplate } from '../phase-five/request-template';
import { forbiddenField } from '../phase-five/dynamic-path';
import type { Request } from 'express';

type Scalar = string | number | boolean | null;
type Conditions = { params?: Record<string,string>; query?: Record<string, string>; headers?: Record<string, string>; body?: Record<string, Scalar> };
export interface ResponseRule { when: Conditions; statusCode: number; response: unknown; responseMode: 'static' | 'generated' | 'template' }
const MAX = 128 * 1024;
const bad = (message: string): never => { throw new BadRequestException(message); };
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const scalar = (value: unknown): value is Scalar => value === null || typeof value === 'string' || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value));
const bytes = (value: unknown) => Buffer.byteLength(JSON.stringify(value) ?? '');
function exactKeys(value: Record<string, unknown>, allowed: string[]) {
  if (Object.keys(value).some(key => !allowed.includes(key))) bad('Unexpected rule or generator property');
}
function bodyless(status: number) { return [204, 205, 304].includes(status); }
function validateMode(value: unknown): 'static' | 'generated' | 'template' {
  if (value === 'static' || value === 'generated' || value === 'template') return value;
  return bad('responseMode must be static, generated or template');
}
/** Calculate an upper bound without expanding repeat templates or generating random values. */
function estimate(value: unknown, depth = 0): number {
  if (depth > 32) return bad('Generated JSON nesting exceeds 32 levels');
  if (Array.isArray(value)) return 2 + Math.max(0, value.length - 1) + value.reduce((total, child) => total + estimate(child, depth + 1), 0);
  if (!object(value)) return bytes(value);
  if (!Object.hasOwn(value, '$generate')) {
    return 2 + Math.max(0, Object.keys(value).length - 1) + Object.entries(value).reduce((total, [key, child]) => total + bytes(key) + 1 + estimate(child, depth + 1), 0);
  }
  switch (value.$generate) {
    case 'uuid': exactKeys(value, ['$generate']); return 38;
    case 'boolean': exactKeys(value, ['$generate']); return 5;
    case 'name': exactKeys(value, ['$generate']); return 24;
    case 'email': exactKeys(value, ['$generate']); return 40;
    case 'timestamp': exactKeys(value, ['$generate']); return 26;
    case 'integer': {
      exactKeys(value, ['$generate','min','max']);
      const { min, max } = value;
      if (typeof min !== 'number' || typeof max !== 'number' || !Number.isInteger(min) || !Number.isInteger(max) || min < -1000000000 || max > 1000000000 || min > max) return bad('Integer generator requires min/max within ±1000000000');
      return 12;
    }
    case 'choice': {
      exactKeys(value, ['$generate','values']);
      if (!Array.isArray(value.values) || value.values.length < 1 || value.values.length > 100) return bad('Choice generator requires 1–100 literal values');
      return Math.max(...value.values.map(bytes));
    }
    case 'repeat': {
      exactKeys(value, ['$generate','count','template']);
      if (typeof value.count !== 'number' || !Number.isInteger(value.count) || value.count < 1 || value.count > 100 || !Object.hasOwn(value,'template')) return bad('Repeat generator requires count 1–100 and template');
      return 2 + value.count - 1 + value.count * estimate(value.template, depth + 1);
    }
    default: return bad('Unknown JSON generator');
  }
}
export function validateResponse(value: unknown, mode: unknown, status: number) {
  const selected = validateMode(mode);
  if (value === undefined || bytes(value) > MAX) bad('Response JSON must be at most 128 KiB');
  if (bodyless(status) && value !== null) bad('Status 204, 205 or 304 requires a null response');
  if (selected === 'generated' && estimate(value) > MAX) bad('Generated JSON may exceed 128 KiB');
  if (selected === 'template') validateTemplate(value);
  return selected;
}
export function generate(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(generate);
  if (!object(value)) return value;
  if (!Object.hasOwn(value, '$generate')) return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, generate(child)]));
  switch (value.$generate) {
    case 'uuid': return randomUUID();
    case 'boolean': return randomInt(2) === 1;
    case 'name': return 'Demo User ' + randomInt(10000, 100000);
    case 'email': return 'demo-' + randomInt(10000, 100000) + '@example.invalid';
    case 'timestamp': return new Date().toISOString();
    case 'integer': return randomInt(value.min as number, (value.max as number) + 1);
    case 'choice': { const values = value.values as unknown[]; return structuredClone(values[randomInt(values.length)]); }
    case 'repeat': return Array.from({length: value.count as number}, () => generate(value.template));
    default: return bad('Unknown JSON generator');
  }
}
function parseConditions(value: unknown): Conditions {
  if (!object(value)) return bad('Rule when must be an object');
  exactKeys(value, ['query','headers','body','params']);
  const result: Conditions = {};
  let count = 0;
  for (const field of ['query','headers','body','params'] as const) {
    if (!Object.hasOwn(value, field)) continue;
    const entries = value[field];
    if (!object(entries) || Object.keys(entries).length > 10) return bad('Use at most 10 conditions per category');
    const normalized: Record<string, Scalar> = Object.create(null) as Record<string, Scalar>;
    for (const [key, expected] of Object.entries(entries)) {
      const name = field === 'headers' ? key.toLowerCase() : key;
      if (!/^[a-zA-Z0-9_.-]{1,64}$/.test(name) || Object.hasOwn(normalized, name) || !scalar(expected) || (field !== 'body' && typeof expected !== 'string') || (typeof expected === 'string' && expected.length > 256)) return bad('Invalid rule condition');
      if (field === 'params' && forbiddenField.test(name)) return bad('Invalid parameter condition');
      if (field === 'headers' && (!/^x-[a-z0-9-]+$/.test(name) || /(?:key|token|auth|cookie|secret|password|signature)/.test(name))) return bad('Use non-sensitive x-* request headers in matching rules');
      normalized[name] = expected; count++;
    }
    if (field === 'body') result.body = normalized;
    else result[field] = normalized as Record<string,string>;
  }
  if (!count) return bad('At least one rule condition is required');
  return result;
}
export function encodeRules(value: unknown): string {
  if (!Array.isArray(value) || value.length > 10 || bytes(value) > MAX) return bad('Rules must be an array of at most 10 variants and 128 KiB');
  const rules = value.map((rule): ResponseRule => {
    if (!object(rule)) return bad('Each rule must be an object');
    exactKeys(rule, ['when','statusCode','response','responseMode']);
    const status = rule.statusCode;
    if (typeof status !== 'number' || !Number.isInteger(status) || status < 200 || status > 599) return bad('Invalid rule HTTP status');
    return { when: parseConditions(rule.when), statusCode: status, response: rule.response, responseMode: validateResponse(rule.response, rule.responseMode === undefined ? 'static' : rule.responseMode, status) };
  });
  return JSON.stringify(rules);
}
function matchEntries(actual: unknown, expected?: Record<string, Scalar>): boolean {
  if (!expected || !Object.keys(expected).length) return true;
  return object(actual) && Object.entries(expected).every(([key, value]) => Object.hasOwn(actual, key) && actual[key] === value);
}
export function matchRule(rules: ResponseRule[], req: Request, params:Record<string,string> = {}): ResponseRule | undefined {
  return rules.find(rule => matchEntries(params,rule.when.params) && matchEntries(req.query, rule.when.query) && matchEntries(req.headers, rule.when.headers) && matchEntries(req.body, rule.when.body));
}
export function networkOutcome(baseDelay: number, jitter: number, rate: number, failureStatus: number) {
  return { delay: baseDelay + (jitter ? randomInt(jitter + 1) : 0), failure: rate && randomInt(100) < rate ? failureStatus : null };
}

export type SequenceStep = Omit<ResponseRule,'when'>;
export function encodeSequence(value:unknown):string {
  if(!Array.isArray(value)||value.length>20||bytes(value)>MAX)return bad('Sequence must contain at most 20 steps and 128 KiB');
  return JSON.stringify(value.map((step):SequenceStep=>{
    if(!object(step))return bad('Each sequence step must be an object');
    exactKeys(step,['statusCode','response','responseMode']);
    const status=step.statusCode;
    if(typeof status!=='number'||!Number.isInteger(status)||status<200||status>599)return bad('Invalid sequence HTTP status');
    return {statusCode:status,response:step.response,responseMode:validateResponse(step.response,step.responseMode??'static',status)};
  }));
}
