import { Module } from '@nestjs/common';
import { CollectionsModule } from '../collections/collections.module';
import { EnvironmentsModule } from '../environments/environments.module';
import { MockRuntimeController } from './mock-runtime.controller';
import { MocksController } from './mocks.controller';
import { MocksRepository } from './mocks.repository';
import { RuntimeAccessModule } from '../runtime-access/runtime-access';
import { PhaseFiveModule } from '../phase-five/phase-five.module';
import { PhaseFourModule } from '../phase-four/phase-four.module';
import { PhaseSixModule } from '../phase-six/phase-six.module';
import { MocksService } from './mocks.service';

@Module({ imports: [EnvironmentsModule, CollectionsModule, RuntimeAccessModule, PhaseFourModule, PhaseFiveModule, PhaseSixModule], controllers: [MocksController, MockRuntimeController], providers: [MocksRepository, MocksService] })
export class MocksModule {}
