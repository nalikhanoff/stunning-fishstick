import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { Prisma, TransactionStatus } from '../../../generated/prisma/client.js';

@Injectable()
export class UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByNameWithTransactions(name: string) {
    const TRANSACTION_SELECT = {
      select: {
        amountMinor: true,
        createdAt: true,
        status: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    } as const;

    return this.prisma.$transaction(
      async (tx) => {
        return tx.user.findUnique({
          where: {
            name,
          },
          select: {
            id: true,
            name: true,
            accounts: {
              orderBy: { currency: 'asc' },
              select: {
                id: true,
                currency: true,
                outgoing: {
                  select: TRANSACTION_SELECT.select,
                  orderBy: TRANSACTION_SELECT.orderBy,
                  where: {
                    OR: [
                      { status: TransactionStatus.COMPLETED },
                      {
                        status: TransactionStatus.HELD,
                        children: { none: {} },
                      },
                    ],
                  },
                },
                incoming: {
                  select: TRANSACTION_SELECT.select,
                  orderBy: TRANSACTION_SELECT.orderBy,
                  where: {
                    status: TransactionStatus.COMPLETED,
                  },
                },
              },
            },
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }
}
