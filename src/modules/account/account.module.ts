import { Module } from '@nestjs/common';
import { AccountResolver } from './delivery/graphql/account.resolver.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AccountRepository } from './repositories/account.repository.js';

@Module({
  providers: [AccountResolver, AccountRepository],
  imports: [PrismaModule],
})
export class AccountModule {}
