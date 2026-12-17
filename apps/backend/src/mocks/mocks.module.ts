import { Module } from '@nestjs/common';
import { CollectionsModule } from '../collections/collections.module';
import { EnvironmentsModule } from '../environments/environments.module';
import { MockRuntimeController } from './mock-runtime.controller';
import { MocksController } from './mocks.controller';
import { MocksRepository } from './mocks.repository';
import { MocksService } from './mocks.service';

@Module({ imports: [EnvironmentsModule, CollectionsModule], controllers: [MocksController, MockRuntimeController], providers: [MocksRepository, MocksService] })
export class MocksModule {}
