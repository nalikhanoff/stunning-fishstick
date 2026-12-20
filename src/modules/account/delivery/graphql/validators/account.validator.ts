import { z } from 'zod';
import { ObjectType, Field, ID, Int, InputType, Float } from '@nestjs/graphql';

@ObjectType()
export class Transaction {
  @Field(() => ID)
  id!: number;
  @Field(() => Float)
  amount!: number;
  @Field()
  status!: string;
  @Field(() => Int, { nullable: true })
  accountFromId!: number | null;
  @Field(() => Int, { nullable: true })
  accountToId!: number | null;
  @Field(() => String, { description: 'unique for each operation' })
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
  @Field(() => String, { description: 'unique for each operation' })
  idempotencyKey!: string;
}

@InputType()
export class CreateWithdrawInput extends CreateDepositInput {}

@InputType()
export class CreateTransferInput {
  @Field(() => Int)
  accountFromId!: number;
  @Field(() => Int)
  accountToId!: number;
  @Field(() => Float)
  amount!: number;
  @Field(() => String, { description: 'unique for each operation' })
  idempotencyKey!: string;
}

const amountSchema = z
  .number()
  .transform((value) => Math.round(Number(value) * 100))
  .pipe(z.int32().positive());

const idempotencyKeySchema = z.string().min(1).max(128);

export const depositSchema = z.object({
  accountId: z.int32().positive(),
  amount: amountSchema,
  idempotencyKey: idempotencyKeySchema,
});

export type DepositRequest = z.infer<typeof depositSchema>;

export const withdrawSchema = depositSchema;
export type WithdrawRequest = DepositRequest;

export const transferSchema = z
  .object({
    accountFromId: z.int32().positive(),
    accountToId: z.int32().positive(),
    amount: amountSchema,
    idempotencyKey: idempotencyKeySchema,
  })
  .refine((input) => input.accountFromId !== input.accountToId, {
    message: 'Cannot transfer to the same account',
    path: ['accountToId'],
  });

export type TransferRequest = z.infer<typeof transferSchema>;
