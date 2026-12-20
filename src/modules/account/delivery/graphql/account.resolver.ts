import { Args, Mutation, Resolver } from '@nestjs/graphql';
import {
  CreateDepositInput,
  depositSchema,
  withdrawSchema,
  Transaction,
  CreateWithdrawInput,
  type DepositRequest,
  type WithdrawRequest,
  CreateTransferInput,
  transferSchema,
  type TransferRequest,
} from './validators/account.validator.js';
import { ZodValidationPipe } from '../../../../common/pipes/zod-validation.pipe.js';
import { AccountRepository } from '../../repositories/account.repository.js';
import { AccountMapper } from './mappers/account.mapper.js';

@Resolver()
export class AccountResolver {
  constructor(private readonly accountRepository: AccountRepository) {}

  @Mutation(() => Transaction)
  async deposit(
    @Args(
      'input',
      { type: () => CreateDepositInput },
      new ZodValidationPipe(depositSchema),
    )
    request: DepositRequest,
  ): Promise<Transaction> {
    const transaction = await this.accountRepository.deposit(request);

    return AccountMapper.toTransactionResponse(transaction);
  }

  @Mutation(() => Transaction)
  async withdraw(
    @Args(
      'input',
      { type: () => CreateWithdrawInput },
      new ZodValidationPipe(withdrawSchema),
    )
    request: WithdrawRequest,
  ) {
    const transaction = await this.accountRepository.withdraw(request);

    return AccountMapper.toTransactionResponse(transaction);
  }

  @Mutation(() => Transaction)
  async transfer(
    @Args(
      'input',
      { type: () => CreateTransferInput },
      new ZodValidationPipe(transferSchema),
    )
    request: TransferRequest,
  ) {
    const transaction = await this.accountRepository.transfer(request);

    return AccountMapper.toTransactionResponse(transaction);
  }
}
