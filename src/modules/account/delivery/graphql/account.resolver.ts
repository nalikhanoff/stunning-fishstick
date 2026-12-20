import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import {
  CreateDepositInput,
  depositSchema,
  Transaction,
  type DepositRequest,
} from './validators/account.validator.js';
import { ZodValidationPipe } from '../../../../common/pipes/zod-validation.pipe.js';
import { AccountNotFoundError } from '../../errors/account-not-found.js';
import { TransactionStatus } from '../../../../generated/prisma/enums.js';
import { Prisma } from '../../../../generated/prisma/client.js';
import { IdempotencyKeyReusedError } from '../../errors/idempotency-key-reused.js';

@Resolver()
export class AccountResolver {
  constructor(private readonly prisma: PrismaService) {}

  @Mutation(() => Transaction)
  async deposit(
    @Args(
      'input',
      { type: () => CreateDepositInput },
      new ZodValidationPipe(depositSchema),
    )
    request: DepositRequest,
  ) {
    const { accountId, amount: amountMinor, idempotencyKey } = request;

    const transaction = await this.prisma.$transaction(async (tx) => {
      const [account] = await tx.$queryRaw<
        Array<{ id: number }>
      >`SELECT id FROM accounts WHERE id = ${accountId} FOR UPDATE;`;

      if (!account) {
        throw new AccountNotFoundError();
      }

      const existingTransaction = await tx.transaction.findUnique({
        where: {
          idempotencyKey,
        },
      });

      if (existingTransaction) {
        const isDifferentRequest =
          !!existingTransaction.accountFromId ||
          existingTransaction.accountToId !== accountId ||
          existingTransaction.amountMinor !== amountMinor;

        if (isDifferentRequest) {
          throw new IdempotencyKeyReusedError();
        }

        return existingTransaction;
      }

      const deposit = await tx.transaction.create({
        data: {
          accountToId: accountId,
          amountMinor,
          idempotencyKey,
          status: TransactionStatus.COMPLETED,
          createdAt: new Date(),
        },
      });

      return deposit;
    });
    return {
      id: transaction.id,
      status: transaction.status,
      amount: new Prisma.Decimal(transaction.amountMinor).div(100),
      idempotencyKey: transaction?.idempotencyKey ?? null,
      accountToId: transaction.accountToId,
      accountFromId: transaction.accountFromId,
      createdAt: transaction.createdAt,
    };
  }
}
