import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, Module, Param, Patch, Post, UnauthorizedException } from '@nestjs/common';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsString, Length, Matches } from 'class-validator';
import type { Environment } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import { DatabaseService } from '../database/database.service';
import { EnvironmentsModule } from '../environments/environments.module';
import { EnvironmentsService } from '../environments/environments.service';

const digest = (token: string) => createHash('sha256').update(token).digest('hex');
const publicFields = { id: true, name: true, prefix: true, createdAt: true } as const;
class KeyDto { @ApiProperty({ example: 'Test client' }) @IsString() @Length(1, 100) @Matches(/\S/) name!: string; }
class RuntimeSettingsDto { @ApiProperty({ example: true }) @IsBoolean() requireApiKey!: boolean; }

@Injectable()
export class RuntimeAccessService {
  constructor(private readonly db: DatabaseService, private readonly envs: EnvironmentsService) {}
  async settings(p: string, e: string) {
    const environment = await this.envs.get(p, e);
    return { requireApiKey: environment.requireApiKey, keys: await this.db.mockApiKey.findMany({ where: { environmentId: e }, select: publicFields, orderBy: { createdAt: 'desc' } }) };
  }
  async update(p: string, e: string, requireApiKey: boolean) {
    await this.envs.get(p, e);
    await this.db.environment.update({ where: { id: e, projectId: p }, data: { requireApiKey } });
    return this.settings(p, e);
  }
  async create(p: string, e: string, name: string) {
    await this.envs.get(p, e);
    const token = 'mf_' + randomBytes(32).toString('hex');
    return this.db.$transaction(async tx => {
      if (await tx.mockApiKey.count({ where: { environmentId: e } }) >= 20) throw new BadRequestException('At most 20 keys per environment');
      const key = await tx.mockApiKey.create({ data: { environmentId: e, name: name.trim(), digest: digest(token), prefix: token.slice(0, 11) }, select: publicFields });
      return { ...key, token };
    });
  }
  async revoke(p: string, e: string, id: string) {
    await this.envs.get(p, e);
    await this.db.mockApiKey.delete({ where: { id, environmentId: e, environment: { projectId: p } } });
  }
  resolve(projectSlug: string, environmentSlug: string) {
    return this.db.environment.findFirst({ where: { slug: environmentSlug, project: { slug: projectSlug } } });
  }
  async authorize(env: Environment | null, token: string | undefined) {
    if (!env?.requireApiKey) return env;
    if (!token || !/^mf_[a-f0-9]{64}$/.test(token)) throw new UnauthorizedException('Mock API key required');
    const found = await this.db.mockApiKey.findFirst({ where: { environmentId: env.id, digest: digest(token) }, select: { id: true } });
    if (!found) throw new UnauthorizedException('Invalid mock API key');
    return env;
  }
}
@ApiTags('Runtime access')
@Controller('api/projects/:projectId/environments/:environmentId/runtime-settings')
export class RuntimeAccessController {
  constructor(private readonly access: RuntimeAccessService) {}
  @Get()
  settings(@Param('projectId') p: string, @Param('environmentId') e: string) { return this.access.settings(p, e); }
  @Patch()
  update(@Param('projectId') p: string, @Param('environmentId') e: string, @Body() dto: RuntimeSettingsDto) { return this.access.update(p, e, dto.requireApiKey); }
  @Post('keys')
  create(@Param('projectId') p: string, @Param('environmentId') e: string, @Body() dto: KeyDto) { return this.access.create(p, e, dto.name); }
  @Delete('keys/:id') @HttpCode(204)
  revoke(@Param('projectId') p: string, @Param('environmentId') e: string, @Param('id') id: string) { return this.access.revoke(p, e, id); }
}
@Module({ imports: [EnvironmentsModule], controllers: [RuntimeAccessController], providers: [RuntimeAccessService], exports: [RuntimeAccessService] })
export class RuntimeAccessModule {}
