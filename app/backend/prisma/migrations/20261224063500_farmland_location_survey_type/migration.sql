-- AlterTable
ALTER TABLE "FarmLand"
ADD COLUMN "landType" TEXT,
ADD COLUMN "state" TEXT,
ADD COLUMN "district" TEXT,
ADD COLUMN "mandal" TEXT,
ADD COLUMN "village" TEXT,
ADD COLUMN "surveyNumber" TEXT,
ADD COLUMN "surveyNumberUnknown" BOOLEAN NOT NULL DEFAULT false;
