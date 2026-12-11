/*
  Warnings:

  - The `patronoId` column on the `Member` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "Member" DROP COLUMN "patronoId",
ADD COLUMN     "patronoId" INTEGER;

-- AddForeignKey
ALTER TABLE "Member" ADD CONSTRAINT "Member_patronoId_fkey" FOREIGN KEY ("patronoId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;
