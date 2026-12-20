import { Resolver, Query, Args } from '@nestjs/graphql';
import { UserView } from './validators/user.validator.js';
import { UserService } from '../../services/user.service.js';

@Resolver()
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @Query(() => UserView, { nullable: true })
  async user(@Args('name') name: string) {
    return this.userService.getBalanceReport(name);
  }
}
