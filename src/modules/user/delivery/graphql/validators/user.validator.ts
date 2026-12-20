import { ObjectType, Field, Int, Float } from '@nestjs/graphql';

@ObjectType()
export class TransactionView {
  @Field(() => Float)
  amount!: number;
  @Field()
  createdAt!: Date;
}

@ObjectType()
export class AccountView {
  @Field()
  currency!: string;

  @Field(() => Float)
  balance!: number;

  @Field(() => Float)
  available!: number;

  @Field(() => [TransactionView])
  transactions!: TransactionView[];
}

@ObjectType()
export class MonthlyStats {
  @Field({ description: 'YYYY-MM, UTC' })
  month!: string;

  @Field()
  currency!: string;

  @Field(() => Float)
  income!: number;

  @Field(() => Float)
  expense!: number;

  @Field(() => Int)
  count!: number;
}

@ObjectType()
export class UserView {
  @Field()
  name!: string;

  @Field(() => [AccountView])
  accounts!: AccountView[];

  @Field(() => [MonthlyStats])
  monthlyStats!: MonthlyStats[];
}
