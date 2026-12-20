import { Prisma, Transaction } from '../../../../../generated/prisma/client.js';

export class AccountMapper {
  static toTransactionResponse(transaction: Transaction) {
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
}
