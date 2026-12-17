-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CLERK', 'VAO', 'RI', 'TAHSILDAR');

-- CreateEnum
CREATE TYPE "IncomeType" AS ENUM ('SALARIED', 'FARMER', 'DAILY_WAGE', 'SELF_EMPLOYED');

-- CreateEnum
CREATE TYPE "Status" AS ENUM ('DOC_CHECK', 'FIELD_VERIFICATION', 'RI_REVIEW', 'TAHSILDAR_DECISION', 'RETURNED', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Application" (
    "id" TEXT NOT NULL,
    "refNo" TEXT NOT NULL,
    "applicantNameTa" TEXT NOT NULL,
    "applicantName" TEXT NOT NULL,
    "nameOnAadhaar" TEXT NOT NULL,
    "nameOnRationCard" TEXT NOT NULL,
    "parentName" TEXT NOT NULL,
    "aadhaarLast4" TEXT NOT NULL,
    "phoneLast4" TEXT NOT NULL,
    "village" TEXT NOT NULL,
    "villageEn" TEXT NOT NULL,
    "taluk" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "incomeType" "IncomeType" NOT NULL,
    "declaredIncome" INTEGER NOT NULL,
    "documents" TEXT[],
    "status" "Status" NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "fieldNotes" TEXT,
    "observedIncome" INTEGER,
    "riRecommendation" TEXT,
    "riRemarks" TEXT,
    "certifiedIncome" INTEGER,
    "returnReason" TEXT,
    "decisionLetter" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "actorId" TEXT,
    "actorRole" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "fromStatus" "Status",
    "toStatus" "Status",
    "note" TEXT,
    "aiSuggestion" TEXT,
    "aiSource" TEXT,
    "finalText" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Application_refNo_key" ON "Application"("refNo");

-- CreateIndex
CREATE INDEX "Application_status_dueAt_idx" ON "Application"("status", "dueAt");

-- CreateIndex
CREATE INDEX "Event_applicationId_createdAt_idx" ON "Event"("applicationId", "createdAt");

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
