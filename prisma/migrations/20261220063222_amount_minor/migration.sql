/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `users` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_parent_id_fkey";

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "amount_minor" INTEGER;

-- Fill column
UPDATE transactions SET amount_minor = round(amount::numeric * 100);

-- AddCheckConstraint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_account_ids_not_null" CHECK (account_from IS NOT NULL OR account_to IS NOT NULL);
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_currency_check" CHECK (currency ~ '^[A-Z]{3}$');

-- CreateIndex
CREATE UNIQUE INDEX "users_name_key" ON "users"("name");

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
