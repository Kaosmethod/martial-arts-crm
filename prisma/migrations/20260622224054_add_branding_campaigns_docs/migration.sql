-- AlterTable
ALTER TABLE "Campaign" ADD COLUMN "category" TEXT;

-- AlterTable
ALTER TABLE "Student" ADD COLUMN "trialEndsAt" DATETIME;

-- CreateTable
CREATE TABLE "SchoolBranding" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "schoolId" TEXT NOT NULL,
    "logoUrl" TEXT,
    "primaryColor" TEXT NOT NULL DEFAULT '#1a1a2e',
    "accentColor" TEXT NOT NULL DEFAULT '#c53030',
    "faviconUrl" TEXT,
    CONSTRAINT "SchoolBranding_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CampaignTrialSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "campaignId" TEXT NOT NULL,
    "trialDays" INTEGER NOT NULL DEFAULT 30,
    "autoConvert" BOOLEAN NOT NULL DEFAULT true,
    "convertToMembershipTypeId" TEXT,
    "maxStudents" INTEGER,
    CONSTRAINT "CampaignTrialSettings_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CampaignTrialSettings_convertToMembershipTypeId_fkey" FOREIGN KEY ("convertToMembershipTypeId") REFERENCES "MembershipType" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LeadCaptureForm" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "schoolId" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'Start Your Free Trial',
    "description" TEXT DEFAULT 'Sign up for a free class and experience our martial arts program!',
    "buttonText" TEXT NOT NULL DEFAULT 'Sign Up Free',
    "fields" TEXT NOT NULL DEFAULT '["firstName","lastName","email","phone"]',
    "redirectUrl" TEXT,
    "campaignId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LeadCaptureForm_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LeadCaptureForm_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DocumentTemplate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "schoolId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isBuiltIn" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DocumentTemplate_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GeneratedDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "schoolId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "filledContent" TEXT NOT NULL,
    "signedAt" DATETIME,
    "signatureData" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GeneratedDocument_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "GeneratedDocument_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "GeneratedDocument_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "DocumentTemplate" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "SchoolBranding_schoolId_key" ON "SchoolBranding"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "CampaignTrialSettings_campaignId_key" ON "CampaignTrialSettings"("campaignId");

-- CreateIndex
CREATE UNIQUE INDEX "LeadCaptureForm_schoolId_key" ON "LeadCaptureForm"("schoolId");

-- CreateIndex
CREATE INDEX "DocumentTemplate_schoolId_idx" ON "DocumentTemplate"("schoolId");

-- CreateIndex
CREATE INDEX "GeneratedDocument_schoolId_idx" ON "GeneratedDocument"("schoolId");

-- CreateIndex
CREATE INDEX "GeneratedDocument_studentId_idx" ON "GeneratedDocument"("studentId");
