import { BadRequestException, Body, Controller, Injectable, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
import { DatabaseService } from '../database/database.service';
import { EnvironmentsService } from '../environments/environments.service';
import { parseSeed } from '../collections/collection-data';

class ResetDto { @IsBoolean() confirm!: boolean; }

@Injectable()
export class EnvironmentResetService {
  constructor(private readonly db:DatabaseService,private readonly envs:EnvironmentsService) {}
  async reset(p:string,e:string,confirm:boolean) {
    if (confirm !== true) throw new BadRequestException('Explicit reset confirmation required');
    await this.envs.get(p,e);
    return this.db.$transaction(async tx => {
      const collections = await tx.collection.findMany({where:{environmentId:e},select:{id:true},take:101});
      if(collections.length>100) throw new BadRequestException('Environment reset supports at most 100 collections');
      let records=0, bytes=0;
      for(const {id} of collections) {
        const c=await tx.collection.findUniqueOrThrow({where:{id},select:{seedJson:true}});
        bytes+=Buffer.byteLength(c.seedJson);
        if(bytes>10*1024*1024) throw new BadRequestException('Environment reset exceeds 10 MiB of seed data');
        const seed=parseSeed(JSON.parse(c.seedJson));
        records+=seed.length;
        if(records>10_000) throw new BadRequestException('Environment reset supports at most 10000 seed records');
        await tx.mockRecord.deleteMany({where:{collectionId:id}});
        if(seed.length) await tx.mockRecord.createMany({data:seed.map(({recordKey,dataJson})=>({collectionId:id,recordKey,dataJson}))});
      }
      const cursors=await tx.mockEndpoint.updateMany({where:{environmentId:e,sequenceIndex:{not:0}},data:{sequenceIndex:0}});
      return {collections:collections.length,records,sequenceCursors:cursors.count};
    },{timeout:20000});
  }
}
@ApiTags('Environment automation')
@Controller('api/projects/:p/environments/:e/reset')
export class EnvironmentResetController {
  constructor(private readonly resetService:EnvironmentResetService) {}
  @Post() reset(@Param('p') p:string,@Param('e') e:string,@Body() dto:ResetDto) {return this.resetService.reset(p,e,dto.confirm);}
}
