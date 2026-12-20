import { z } from 'zod';
import { ObjectType, Field, ID, Int, InputType, Float } from '@nestjs/graphql';

@ObjectType()
export class Transaction {
  @Field(() => ID)
  id!: number;
  @Field(() => Float)
  amount!: number;
  @Field(() => Int, { nullable: true })
  accountFromId!: number | null;
  @Field(() => Int, { nullable: true })
  accountToId!: number | null;
  @Field()
  idempotencyKey!: string;
  @Field()
  createdAt!: Date;
}

@InputType()
export class CreateDepositInput {
  @Field(() => Int)
  accountId!: number;
  @Field(() => Float)
  amount!: number;
  @Field()
  idempotencyKey!: string;
}

export const depositSchema = z.object({
  accountId: z.int().positive(),
  amount: z
    .number()
    .transform((value) => Math.round(Number(value) * 100))
    .pipe(z.number().int().positive()),
  idempotencyKey: z.string().min(1).max(128),
});

export type DepositRequest = z.infer<typeof depositSchema>;
