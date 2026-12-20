import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { UserResolver } from './delivery/graphql/user.resolver.js';
import { UserService } from './services/user.service.js';
import { UserRepository } from './repositories/user.repository.js';

@Module({
  providers: [UserResolver, UserService, UserRepository],
  imports: [PrismaModule],
})
export class UserModule {}
