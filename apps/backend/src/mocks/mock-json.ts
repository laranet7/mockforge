import type { Request } from 'express';

// ValidationPipe may remove special object property names to protect DTOs. Keep the
// original JSON data as data only; it is never merged into a class or evaluated.
const rawMockJson = new WeakMap<Request, { response: unknown; rules: unknown; sequence: unknown; headers: Record<string, unknown> | undefined }>();

export function captureMockJson(req: Request): void {
  if (req.method !== 'POST' && req.method !== 'PATCH') return;
  if (!req.path.toLowerCase().startsWith('/api/projects/') || !req.path.toLowerCase().includes('/endpoints')) return;
  if (req.body === null || typeof req.body !== 'object') return;
  const body = req.body as Record<string, unknown>;
  rawMockJson.set(req, {
    sequence: Object.hasOwn(body,'sequence') ? structuredClone(body.sequence) : undefined,
    rules: Object.hasOwn(body, 'rules') ? structuredClone(body.rules) : undefined,
    response: Object.hasOwn(body, 'response') ? structuredClone(body.response) : undefined,
    headers: Object.hasOwn(body, 'headers') ? structuredClone(body.headers) as Record<string, unknown> : undefined,
  });
}

export function getMockJson(req: Request) {
  return rawMockJson.get(req) ?? { response: undefined, rules: undefined, sequence: undefined, headers: undefined };
}
