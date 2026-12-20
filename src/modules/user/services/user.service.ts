import { Injectable } from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository.js';
import { StatsByMonth } from './dto.js';
import { TransactionStatus } from '../../../generated/prisma/client.js';

@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async getBalanceReport(name: string) {
    const user = await this.userRepository.findByNameWithTransactions(name);

    if (!user) {
      return null;
    }

    const statsByMonthAndCurrency: StatsByMonth = {};
    const accounts = user.accounts.map((account) => {
      let balanceMinor = 0;
      let heldMinor = 0;

      const transactions: Array<{ amount: number; createdAt: Date }> = [];
      const all = [
        ...account.incoming,
        ...account.outgoing.map((tr) => ({
          ...tr,
          amountMinor: -tr.amountMinor,
        })),
      ];

      all.forEach((transaction) => {
        const amount = transaction.amountMinor;

        if (transaction.status === TransactionStatus.HELD) {
          heldMinor -= amount;

          transactions.push({
            amount: amount / 100,
            createdAt: transaction.createdAt,
          });
          return;
        }

        const month = transaction.createdAt.toISOString().slice(0, 7);
        const key = `${month}:${account.currency}`;

        const stat = statsByMonthAndCurrency[key] ?? {
          income: 0,
          expense: 0,
          count: 0,
          currency: account.currency,
          month,
        };

        if (amount > 0) {
          stat.income += amount;
        } else {
          stat.expense -= amount;
        }

        balanceMinor += amount;
        stat.count += 1;
        statsByMonthAndCurrency[key] = stat;

        transactions.push({
          amount: amount / 100,
          createdAt: transaction.createdAt,
        });
      });

      return {
        currency: account.currency,
        balance: balanceMinor / 100,
        available: (balanceMinor - heldMinor) / 100,
        transactions: transactions.toSorted(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
        ),
      };
    });

    const monthlyStats = Object.values(statsByMonthAndCurrency)
      .map((stat) => ({
        ...stat,
        expense: stat.expense / 100,
        income: stat.income / 100,
      }))
      .toSorted(
        (a, b) =>
          a.month.localeCompare(b.month) ||
          a.currency.localeCompare(b.currency),
      );

    return {
      name,
      accounts,
      monthlyStats,
    };
  }
}
