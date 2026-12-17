import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface Namespace { id: string; name: string; slug: string; createdAt: string; updatedAt: string }
export interface Endpoint { id: string; name: string; method: string; path: string; statusCode: number; delayMs: number; enabled: boolean; response: unknown; headers: Record<string, string>; responseMode: string; rules: unknown[]; sequence:unknown[]; sequenceMode:string; sequenceIndex:number; jitterMs: number; failureRate: number; failureStatus: number }
export interface ApiKey { id: string; name: string; prefix: string; createdAt: string }
export interface RuntimeSettings { requireApiKey: boolean; keys: ApiKey[] }
export interface Collection { id: string; name: string; basePath: string; enabled: boolean; initialCount: number; recordCount: number }
export type JsonRecord = Record<string, unknown>;
export interface RecordPage { items: JsonRecord[]; total: number; page: number; pageSize: number }
export interface TestResult { status: number; duration: number; body: string; headers: Record<string, string> }
const segment = (id: string) => encodeURIComponent(id);
export const management = (projectId: string, environmentId?: string) => '/api/projects/' + segment(projectId) + '/environments' + (environmentId ? '/' + segment(environmentId) : '');
export const runtimeBase = (project: Namespace, env: Namespace) => '/mock/' + project.slug + '/' + env.slug;
export function pretty(value: unknown): string { return JSON.stringify(value, null, 2) ?? ''; }
export function message(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const detail = error.error?.message;
    if (Array.isArray(detail)) return detail.join(' · ');
    if (typeof detail === 'string') return detail;
    if (error.status === 0) return 'Connection error';
    return 'HTTP ' + error.status;
  }
  return error instanceof Error ? error.message : 'Request failed';
}
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  get<T>(path: string, params?: Record<string, string>) { return firstValueFrom(this.http.get<T>(path, { params: new HttpParams({ fromObject: params ?? {} }) })); }
  post<T>(path: string, body: unknown) { return firstValueFrom(this.http.post<T>(path, body)); }
  patch<T>(path: string, body: unknown) { return firstValueFrom(this.http.patch<T>(path, body)); }
  put<T>(path: string, body: unknown) { return firstValueFrom(this.http.put<T>(path, body)); }
  delete(path: string) { return firstValueFrom(this.http.delete<void>(path)); }
  async test(method: string, path: string, body?: unknown, headers: Record<string,string> = {}): Promise<TestResult> {
    const start = performance.now();
    try {
      const result = await firstValueFrom(this.http.request(method, path, { body, headers: new HttpHeaders(headers), observe: 'response', responseType: 'text' }));
      return { status: result.status, duration: Math.round(performance.now() - start), body: result.body ?? '', headers: Object.fromEntries(result.headers.keys().map(key => [key, result.headers.get(key) ?? ''])) };
    } catch (error) {
      if (!(error instanceof HttpErrorResponse) || error.status === 0) throw error;
      return { status: error.status, duration: Math.round(performance.now() - start), body: typeof error.error === 'string' ? error.error : pretty(error.error), headers: Object.fromEntries(error.headers.keys().map(key => [key, error.headers.get(key) ?? ''])) };
    }
  }
}
