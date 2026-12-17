-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "parentNameEn" TEXT,
ADD COLUMN     "purposeEn" TEXT;

-- CreateIndex
CREATE INDEX "Application_villageEn_dueAt_idx" ON "Application"("villageEn", "dueAt");

-- CreateIndex
CREATE INDEX "Application_dueAt_idx" ON "Application"("dueAt");

-- CreateIndex
CREATE INDEX "Event_action_idx" ON "Event"("action");

