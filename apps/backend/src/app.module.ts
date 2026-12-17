import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { ProjectsModule } from './projects/projects.module';
import { EnvironmentsModule } from './environments/environments.module';
import { MocksModule } from './mocks/mocks.module';
import { AdminAuthModule } from './auth/admin-auth';
import { RuntimeAccessModule } from './runtime-access/runtime-access';
import { HealthController } from './health.controller';

@Module({ imports: [DatabaseModule, AdminAuthModule, RuntimeAccessModule, ProjectsModule, EnvironmentsModule, MocksModule], controllers: [HealthController] })
export class AppModule {}
