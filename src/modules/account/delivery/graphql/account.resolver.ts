import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { PrismaService } from '../../../../prisma/prisma.service.js';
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
import { AccountNotFoundError } from '../../errors/account-not-found.js';
import { TransactionStatus } from '../../../../generated/prisma/enums.js';
import { Prisma } from '../../../../generated/prisma/client.js';
import { IdempotencyKeyReusedError } from '../../errors/idempotency-key-reused.js';
import { InsufficientFundsError } from '../../errors/insufficient-funds.js';
import { CurrencyMismatchError } from '../../errors/currency-mismatch.js';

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
  ): Promise<Transaction> {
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
      amount: new Prisma.Decimal(transaction.amountMinor).div(100).toNumber(),
      idempotencyKey: transaction.idempotencyKey!,
      accountToId: transaction.accountToId,
      accountFromId: transaction.accountFromId,
      createdAt: transaction.createdAt,
    };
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
          !!existingTransaction.accountToId ||
          existingTransaction.accountFromId !== accountId ||
          existingTransaction.amountMinor !== amountMinor;

        if (isDifferentRequest) {
          throw new IdempotencyKeyReusedError();
        }

        return existingTransaction;
      }

      const available = await this.getAvailableMinor({ tx, accountId });

      if (available < amountMinor) {
        throw new InsufficientFundsError();
      }

      const withdrawal = await tx.transaction.create({
        data: {
          accountFromId: accountId,
          amountMinor,
          idempotencyKey,
          status: TransactionStatus.COMPLETED,
          createdAt: new Date(),
        },
      });

      return withdrawal;
    });
    return {
      id: transaction.id,
      status: transaction.status,
      amount: new Prisma.Decimal(transaction.amountMinor).div(100).toNumber(),
      idempotencyKey: transaction.idempotencyKey!,
      accountToId: transaction.accountToId,
      accountFromId: transaction.accountFromId,
      createdAt: transaction.createdAt,
    };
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
    const {
      accountFromId,
      accountToId,
      amount: amountMinor,
      idempotencyKey,
    } = request;

    const transaction = await this.prisma.$transaction(async (tx) => {
      const lockedAccounts = await tx.$queryRaw<
        Array<{ id: number; currency: string }>
      >`SELECT id, currency FROM accounts 
      WHERE id IN (${accountFromId}, ${accountToId})
      ORDER BY id FOR UPDATE;`;

      if (lockedAccounts.length !== 2) {
        throw new AccountNotFoundError();
      }

      if (lockedAccounts[0].currency !== lockedAccounts[1].currency) {
        throw new CurrencyMismatchError();
      }

      const existingTransaction = await tx.transaction.findUnique({
        where: {
          idempotencyKey,
        },
      });

      if (existingTransaction) {
        const isDifferentRequest =
          existingTransaction.amountMinor !== amountMinor ||
          existingTransaction.accountToId !== accountToId ||
          existingTransaction.accountFromId !== accountFromId;

        if (isDifferentRequest) {
          throw new IdempotencyKeyReusedError();
        }

        return existingTransaction;
      }

      const available = await this.getAvailableMinor({
        tx,
        accountId: accountFromId,
      });

      if (available < amountMinor) {
        throw new InsufficientFundsError();
      }

      const createdAt = new Date();

      const outgoing = await tx.transaction.create({
        data: {
          accountFromId,
          accountToId,
          amountMinor,
          idempotencyKey,
          status: TransactionStatus.COMPLETED,
          createdAt,
        },
      });

      return outgoing;
    });

    return {
      id: transaction.id,
      status: transaction.status,
      amount: new Prisma.Decimal(transaction.amountMinor).div(100).toNumber(),
      idempotencyKey: transaction.idempotencyKey!,
      accountToId: transaction.accountToId,
      accountFromId: transaction.accountFromId,
      createdAt: transaction.createdAt,
    };
  }

  private async getAvailableMinor({
    tx,
    accountId,
  }: {
    tx: Prisma.TransactionClient;
    accountId: number;
  }) {
    const [incomeAgg, expensesAgg] = await Promise.all([
      tx.transaction.aggregate({
        where: {
          accountToId: accountId,
          status: TransactionStatus.COMPLETED,
        },
        _sum: {
          amountMinor: true,
        },
      }),
      tx.transaction.aggregate({
        where: {
          accountFromId: accountId,
          OR: [
            { status: TransactionStatus.COMPLETED },
            { status: TransactionStatus.HELD, children: { none: {} } },
          ],
        },
        _sum: {
          amountMinor: true,
        },
      }),
    ]);

    const incomingMinor = incomeAgg._sum.amountMinor ?? 0;
    const outgoingMinor = expensesAgg._sum.amountMinor ?? 0;

    return incomingMinor - outgoingMinor;
  }
}
