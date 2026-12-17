import { Module } from '@nestjs/common';
import { EnvironmentsModule } from '../environments/environments.module';
import { EnvironmentResetController, EnvironmentResetService } from './environment-reset';
import { MetricsController, MetricsService } from './metrics';

@Module({imports:[EnvironmentsModule],controllers:[MetricsController,EnvironmentResetController],providers:[MetricsService,EnvironmentResetService],exports:[MetricsService]})
export class PhaseSixModule {}
