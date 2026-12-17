import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, OnModuleDestroy, Param, Patch, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
import type { Environment } from '@prisma/client';
import type { Request, Response } from 'express';
import { DatabaseService } from '../database/database.service';
import { EnvironmentsService } from '../environments/environments.service';

const BUCKET_MS = 5 * 60_000;
const MAX_BUCKETS = 288;
const MAX_ENVIRONMENTS = 20;
const MAX_ROUTES = 25;
const METHODS = ['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'];
const OTHER = '[other configured routes]';
const startOfBucket = (now: number) => Math.floor(now / BUCKET_MS) * BUCKET_MS;
type Counts = Map<string, number>;
interface Bucket {
  total: number; success: number; failed: number; duration: number;
  methods: Counts; statuses: Uint32Array; routes: Counts;
}
type Series = Map<number, Bucket>;
function bucket(): Bucket {
  return { total: 0, success: 0, failed: 0, duration: 0, methods: new Map(), statuses: new Uint32Array(600), routes: new Map() };
}
function increment(map: Counts, key: string, value = 1) { map.set(key, (map.get(key) ?? 0) + value); }
function breakdown(map: Counts) {
  return [...map].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([label,count]) => ({label,count}));
}
class SettingsDto { @IsBoolean() enabled!: boolean; }

@Injectable()
export class MetricsService implements OnModuleDestroy {
  private readonly series = new Map<string, Series>();
  private readonly cleanup = setInterval(() => {
    const now=Date.now();
    for (const series of this.series.values()) this.prune(series,now);
  },BUCKET_MS).unref();
  onModuleDestroy() { clearInterval(this.cleanup); this.series.clear(); }
  constructor(private readonly db: DatabaseService, private readonly envs: EnvironmentsService) {}

  private prune(series: Series, now: number) {
    const first = startOfBucket(now) - (MAX_BUCKETS - 1) * BUCKET_MS;
    for (const key of series.keys()) if (key < first) series.delete(key);
  }
  private active(id: string) {
    let value = this.series.get(id);
    if (!value) value = new Map();
    this.series.delete(id);
    this.series.set(id, value);
    if (this.series.size > MAX_ENVIRONMENTS) this.series.delete(this.series.keys().next().value!);
    return value;
  }
  async settings(p: string, e: string) { return { enabled: (await this.envs.get(p,e)).metricsEnabled }; }
  async update(p: string, e: string, dto: SettingsDto) {
    await this.envs.get(p,e);
    await this.db.environment.update({where:{id:e,projectId:p},data:{metricsEnabled:dto.enabled}});
    if (!dto.enabled) this.series.delete(e);
    return this.settings(p,e);
  }
  async clear(p: string, e: string) { await this.envs.get(p,e); this.series.delete(e); }

  capture(env: Environment, req: Request, res: Response) {
    if (!env.metricsEnabled) return;
    const series = this.active(env.id);
    const started = performance.now();
    // In-flight callbacks cannot restore buffers discarded by clear, disable or eviction.
    res.once('finish', () => {
      if (this.series.get(env.id) !== series) return;
      const now = Date.now();
      this.active(env.id);
      this.prune(series, now);
      const at = startOfBucket(now);
      let b = series.get(at);
      if (!b) { b = bucket(); series.set(at,b); }
      const status = res.statusCode;
      b.total++;
      if (status >= 400) b.failed++; else b.success++;
      b.duration += Math.max(0, performance.now() - started);
      if (status >= 100 && status < 600) b.statuses[status] = (b.statuses[status] ?? 0) + 1;
      increment(b.methods, METHODS.includes(req.method) ? req.method : 'OTHER');
      // Only labels assigned from definitions or fixed categories, never the raw URL.
      const variant = res.locals['mockVariant'];
      const route = typeof res.locals['metricRoute'] === 'string' ? res.locals['metricRoute'] as string :
        variant === 'auth' ? '[mock authentication]' : variant === 'upstream' ? '[upstream fallback]' : '[unmatched or rejected]';
      increment(b.routes, b.routes.has(route) || b.routes.size < MAX_ROUTES ? route : OTHER);
    });
  }
  async summary(p: string, e: string, range: unknown) {
    if (range !== '1h' && range !== '6h' && range !== '24h') throw new BadRequestException('Invalid metrics range');
    const env = await this.envs.get(p,e);
    const now = Date.now(), last = startOfBucket(now), hours = range === '1h' ? 1 : range === '6h' ? 6 : 24;
    const count = hours * 12, first = last - (count - 1) * BUCKET_MS;
    const group = range === '1h' ? 1 : range === '6h' ? 2 : 12;
    const traffic = Array.from({length:count/group},(_,i)=>({at:new Date(first+i*group*BUCKET_MS).toISOString(),total:0,success:0,failed:0}));
    const methods: Counts = new Map(), statuses: Counts = new Map(), routes: Counts = new Map();
    const series = env.metricsEnabled ? this.series.get(e) : undefined;
    let total=0,success=0,failed=0,duration=0;
    if (series) {
      this.prune(series,now);
      for (const [at,b] of series) {
        if (at<first || at>last) continue;
        total+=b.total; success+=b.success; failed+=b.failed; duration+=b.duration;
        const point=traffic[Math.floor((at-first)/BUCKET_MS/group)]!;
        point.total+=b.total; point.success+=b.success; point.failed+=b.failed;
        for(const [k,v] of b.methods) increment(methods,k,v);
        for(let status=100;status<600;status++) if(b.statuses[status]) increment(statuses,String(status),b.statuses[status]);
        for(const [k,v] of b.routes) increment(routes,k,v);
      }
    }
    return {enabled:env.metricsEnabled,range,from:new Date(first).toISOString(),to:new Date(now).toISOString(),bucketMinutes:group*5,
      total,success,failed,averageDurationMs:total?Math.round(duration/total):0,traffic,methods:breakdown(methods),statuses:breakdown(statuses),
      topRoutes:breakdown(routes).filter(r=>r.label!==OTHER).slice(0,10),otherRoutes:routes.get(OTHER)??0};
  }
}
@ApiTags('Traffic dashboard')
@Controller('api/projects/:p/environments/:e/metrics')
export class MetricsController {
  constructor(private readonly metrics: MetricsService) {}
  @Get() summary(@Param('p') p:string,@Param('e') e:string,@Query('range') range:unknown) { return this.metrics.summary(p,e,range??'1h'); }
  @Get('settings') settings(@Param('p') p:string,@Param('e') e:string) { return this.metrics.settings(p,e); }
  @Patch('settings') update(@Param('p') p:string,@Param('e') e:string,@Body() dto:SettingsDto) { return this.metrics.update(p,e,dto); }
  @Delete() @HttpCode(204) clear(@Param('p') p:string,@Param('e') e:string) { return this.metrics.clear(p,e); }
}
