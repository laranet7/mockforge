import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module';
import { EnvironmentsController } from './environments.controller';
import { EnvironmentsRepository } from './environments.repository';
import { EnvironmentsService } from './environments.service';

@Module({ imports: [ProjectsModule], controllers: [EnvironmentsController], providers: [EnvironmentsRepository, EnvironmentsService], exports: [EnvironmentsService] })
export class EnvironmentsModule {}
