import { Module } from '@nestjs/common';
import { AccountResolver } from './delivery/graphql/account.resolver.js';
import { PrismaModule } from '../../prisma/prisma.module.js';

@Module({
  providers: [AccountResolver],
  imports: [PrismaModule],
})
export class AccountModule {}
