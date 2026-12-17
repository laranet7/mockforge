import { Module } from '@nestjs/common';
import { CollectionsModule } from '../collections/collections.module';
import { EnvironmentsModule } from '../environments/environments.module';
import { MockRuntimeController } from './mock-runtime.controller';
import { MocksController } from './mocks.controller';
import { MocksRepository } from './mocks.repository';
import { RuntimeAccessModule } from '../runtime-access/runtime-access';
import { MocksService } from './mocks.service';

@Module({ imports: [EnvironmentsModule, CollectionsModule, RuntimeAccessModule], controllers: [MocksController, MockRuntimeController], providers: [MocksRepository, MocksService] })
export class MocksModule {}
