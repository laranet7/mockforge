import { Module } from '@nestjs/common';
import { EnvironmentsModule } from '../environments/environments.module';
import { OutboundController, OutboundService } from './outbound';
@Module({imports:[EnvironmentsModule],controllers:[OutboundController],providers:[OutboundService],exports:[OutboundService]})
export class PhaseFiveModule {}
