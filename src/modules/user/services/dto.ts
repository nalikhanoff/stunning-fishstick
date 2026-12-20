export type StatsByMonth = Record<
  string,
  {
    income: number;
    expense: number;
    count: number;
    currency: string;
    month: string;
  }
>;
