import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { ProjectsModule } from './projects/projects.module';
import { EnvironmentsModule } from './environments/environments.module';
import { MocksModule } from './mocks/mocks.module';
import { AdminAuthModule } from './auth/admin-auth';
import { RuntimeAccessModule } from './runtime-access/runtime-access';
import { DemoModule } from './demo/demo.module';
import { HealthController } from './health.controller';

@Module({ imports: [DatabaseModule, AdminAuthModule, RuntimeAccessModule, ProjectsModule, EnvironmentsModule, MocksModule, DemoModule], controllers: [HealthController] })
export class AppModule {}
