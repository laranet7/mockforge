import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { DatabaseService } from '../database/database.service';
import type { MockDefinition } from './mock-definition';
import { comparePaths, matchPath } from '../phase-five/dynamic-path';
import type { SequenceStep } from './response-controls';

@Injectable()
export class MocksRepository {
  constructor(private readonly db: DatabaseService) {}
  private async check(tx:Prisma.TransactionClient, environmentId:string,data:MockDefinition,id?:string,projectId?:string){
    const env=await tx.environment.findUniqueOrThrow({where:{id:environmentId,...(projectId?{projectId}:{})}});
    if(env.mockAuthEnabled&&(data.path==='/auth'||data.path.startsWith('/auth/')))throw new ConflictException('Path reserved for mock authentication');
    if(data.path.includes(':')&&await tx.mockEndpoint.count({where:{environmentId,path:{contains:':'},...(id?{id:{not:id}}:{})}})>=200)throw new ConflictException('At most 200 parameterized endpoints per environment');
  }
  create(environmentId: string, data: MockDefinition) { return this.db.$transaction(async tx => {
    await this.check(tx,environmentId,data);
    return tx.mockEndpoint.create({data:{...data,environmentId}});
  }); }
  list(projectId: string, environmentId: string) { return this.db.mockEndpoint.findMany({ where: { environmentId, environment: { projectId } }, orderBy: [{ path: 'asc' }, { method: 'asc' }] }); }
  find(projectId: string, environmentId: string, id: string) { return this.db.mockEndpoint.findFirst({ where: { id, environmentId, environment: { projectId } } }); }
  update(projectId: string, environmentId: string, id: string, data: MockDefinition) {
    return this.db.$transaction(async tx => {
      await this.check(tx,environmentId,data,id,projectId);
      const current=await tx.mockEndpoint.findUniqueOrThrow({where:{id,environmentId,environment:{projectId}}});
      const reset=current.sequenceJson!==data.sequenceJson||current.sequenceMode!==data.sequenceMode;
      return tx.mockEndpoint.update({where:{id,environmentId,environment:{projectId}},data:{...data,...(reset?{sequenceIndex:0}:{})}});
    });
  }
  delete(projectId: string, environmentId: string, id: string) { return this.db.mockEndpoint.delete({ where: { id, environmentId, environment: { projectId } } }); }
  async match(projectSlug:string, environmentSlug:string, method:string,path:string){
    const where={method,enabled:true,environment:{slug:environmentSlug,project:{slug:projectSlug}}};
    const exact=await this.db.mockEndpoint.findFirst({where:{...where,path}});
    if(exact&&!exact.path.includes(':'))return {row:exact,params:{} as Record<string,string>};
    const candidates=await this.db.mockEndpoint.findMany({where:{...where,path:{contains:':'}},select:{id:true,path:true}});
    const matched=candidates.sort((a,b)=>comparePaths(a.path,b.path)).find(c=>matchPath(c.path,path)!==null);
    if(!matched)return null;
    const row=await this.db.mockEndpoint.findFirst({where:{...where,id:matched.id,path:matched.path}});
    return row?{row,params:matchPath(row.path,path)!}:null;
  }
  reset(projectId:string,environmentId:string,id:string){return this.db.mockEndpoint.update({where:{id,environmentId,environment:{projectId}},data:{sequenceIndex:0}});}
  async advance(id:string,environmentId:string,expected:SequenceStep[],mode:string){
    const sequenceJson=JSON.stringify(expected);
    for(let attempt=0;attempt<20;attempt++){
      const row=await this.db.mockEndpoint.findFirst({where:{id,environmentId,enabled:true},select:{sequenceIndex:true,sequenceJson:true,sequenceMode:true}});
      if(!row)throw new NotFoundException('Mock endpoint not found');
      if(row.sequenceJson!==sequenceJson||row.sequenceMode!==mode)throw new ConflictException('Sequence changed; retry request');
      const index=Math.min(row.sequenceIndex,expected.length-1);
      const next=mode==='cycle'?(index+1)%expected.length:Math.min(index+1,expected.length-1);
      const result=await this.db.mockEndpoint.updateMany({where:{id,environmentId,enabled:true,sequenceJson,sequenceMode:mode,sequenceIndex:row.sequenceIndex},data:{sequenceIndex:next}});
      if(result.count===1)return {step:expected[index],index};
    }
    throw new ConflictException('Concurrent sequence update; retry request');
  }
}
