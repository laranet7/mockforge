import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/** Prisma connects lazily, so process liveness does not depend on storage. */
@Injectable()
export class DatabaseService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({ datasourceUrl: process.env.DATABASE_URL || 'file:./mockforge.db' });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
