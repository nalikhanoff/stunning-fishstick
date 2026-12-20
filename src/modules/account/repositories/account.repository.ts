import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import {
  type DepositRequest,
  type WithdrawRequest,
  type TransferRequest,
} from '../delivery/graphql/validators/account.validator.js';
import { AccountNotFoundError } from '../errors/account-not-found.js';
import { TransactionStatus } from '../../../generated/prisma/enums.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { IdempotencyKeyReusedError } from '../errors/idempotency-key-reused.js';
import { InsufficientFundsError } from '../errors/insufficient-funds.js';
import { CurrencyMismatchError } from '../errors/currency-mismatch.js';

@Injectable()
export class AccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  async deposit(params: DepositRequest) {
    const { accountId, amount: amountMinor, idempotencyKey } = params;

    return this.prisma.$transaction(async (tx) => {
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
  }

  async withdraw(params: WithdrawRequest) {
    const { accountId, amount: amountMinor, idempotencyKey } = params;

    return this.prisma.$transaction(async (tx) => {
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
  }

  async transfer(params: TransferRequest) {
    const {
      accountFromId,
      accountToId,
      amount: amountMinor,
      idempotencyKey,
    } = params;

    return this.prisma.$transaction(async (tx) => {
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
