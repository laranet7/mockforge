-- Preserve all Phase 1 and 2 resources with disabled-by-default controls.
ALTER TABLE "Environment" ADD COLUMN "requireApiKey" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "MockEndpoint" ADD COLUMN "responseMode" TEXT NOT NULL DEFAULT 'static';
ALTER TABLE "MockEndpoint" ADD COLUMN "rulesJson" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "MockEndpoint" ADD COLUMN "jitterMs" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "MockEndpoint" ADD COLUMN "failureRate" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "MockEndpoint" ADD COLUMN "failureStatus" INTEGER NOT NULL DEFAULT 503;
CREATE TABLE "MockApiKey" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "environmentId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "digest" TEXT NOT NULL,
    "prefix" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MockApiKey_environmentId_fkey" FOREIGN KEY ("environmentId") REFERENCES "Environment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "MockApiKey_digest_key" ON "MockApiKey"("digest");
CREATE INDEX "MockApiKey_environmentId_idx" ON "MockApiKey"("environmentId");
