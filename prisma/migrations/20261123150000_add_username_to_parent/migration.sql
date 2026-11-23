-- AlterTable
ALTER TABLE "parent" ADD COLUMN     "username" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "parent_username_key" ON "parent"("username");
