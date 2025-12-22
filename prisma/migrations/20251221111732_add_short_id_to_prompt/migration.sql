/*
  Warnings:

  - A unique constraint covering the columns `[shortId]` on the table `prompts` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `shortId` to the `prompts` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "prompts" ADD COLUMN     "shortId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "likes_userId_idx" ON "likes"("userId");

-- CreateIndex
CREATE INDEX "likes_promptId_idx" ON "likes"("promptId");

-- CreateIndex
CREATE INDEX "likes_createdAt_idx" ON "likes"("createdAt");

-- CreateIndex
CREATE INDEX "otps_email_idx" ON "otps"("email");

-- CreateIndex
CREATE INDEX "otps_createdAt_idx" ON "otps"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "prompts_shortId_key" ON "prompts"("shortId");

-- CreateIndex
CREATE INDEX "prompts_shortId_idx" ON "prompts"("shortId");

-- CreateIndex
CREATE INDEX "prompts_visibility_isDeleted_idx" ON "prompts"("visibility", "isDeleted");

-- CreateIndex
CREATE INDEX "prompts_ownerId_visibility_idx" ON "prompts"("ownerId", "visibility");

-- CreateIndex
CREATE INDEX "prompts_category_idx" ON "prompts"("category");

-- CreateIndex
CREATE INDEX "prompts_createdAt_idx" ON "prompts"("createdAt");

-- CreateIndex
CREATE INDEX "prompts_ownerId_idx" ON "prompts"("ownerId");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_username_idx" ON "users"("username");
