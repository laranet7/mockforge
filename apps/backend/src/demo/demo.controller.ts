import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { object } from '../collections/collection-data';
import { DemoService } from './demo.service';

@ApiTags('Examples')
@Controller('api/demo-projects')
export class DemoController {
  constructor(private readonly demo: DemoService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new isolated synthetic demo project (empty JSON object)' })
  @ApiBody({ schema: { type: 'object', additionalProperties: false, example: {} } })
  create(@Body() body: unknown) {
    if (Object.keys(object(body)).length) throw new BadRequestException('Demo request must be an empty JSON object');
    return this.demo.create();
  }
}
