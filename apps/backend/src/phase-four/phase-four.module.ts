import { Module } from '@nestjs/common';
import { EnvironmentsModule } from '../environments/environments.module';
import { InspectorController, InspectorService } from './inspector';
import { MockAuthenticationController, MockAuthenticationService } from './mock-auth';
import { PortabilityController, PortabilityService } from './portability';
@Module({imports:[EnvironmentsModule],controllers:[InspectorController,MockAuthenticationController,PortabilityController],providers:[InspectorService,MockAuthenticationService,PortabilityService],exports:[InspectorService,MockAuthenticationService]})
export class PhaseFourModule {}
