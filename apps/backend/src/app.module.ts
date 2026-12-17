import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { ProjectsModule } from './projects/projects.module';
import { EnvironmentsModule } from './environments/environments.module';
import { MocksModule } from './mocks/mocks.module';
import { HealthController } from './health.controller';

@Module({ imports: [DatabaseModule, ProjectsModule, EnvironmentsModule, MocksModule], controllers: [HealthController] })
export class AppModule {}
