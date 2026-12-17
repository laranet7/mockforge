ALTER TABLE "MockEndpoint" ADD COLUMN "routeShape" TEXT NOT NULL DEFAULT '';
UPDATE "MockEndpoint" SET "routeShape" = "path";
CREATE UNIQUE INDEX "MockEndpoint_environmentId_method_routeShape_key" ON "MockEndpoint"("environmentId","method","routeShape");
ALTER TABLE "MockEndpoint" ADD COLUMN "sequenceJson" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "MockEndpoint" ADD COLUMN "sequenceMode" TEXT NOT NULL DEFAULT 'hold';
ALTER TABLE "MockEndpoint" ADD COLUMN "sequenceIndex" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Environment" ADD COLUMN "proxyEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Environment" ADD COLUMN "proxyOrigin" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Environment" ADD COLUMN "proxyMethods" TEXT NOT NULL DEFAULT '["GET"]';
ALTER TABLE "Environment" ADD COLUMN "proxyPaths" TEXT NOT NULL DEFAULT '[]';
CREATE TABLE "MockWebhook" ("id" TEXT NOT NULL PRIMARY KEY,"environmentId" TEXT NOT NULL,"name" TEXT NOT NULL,"origin" TEXT NOT NULL,"path" TEXT NOT NULL,"payloadJson" TEXT NOT NULL,"enabled" BOOLEAN NOT NULL DEFAULT true,
 CONSTRAINT "MockWebhook_environmentId_fkey" FOREIGN KEY ("environmentId") REFERENCES "Environment"("id") ON DELETE CASCADE ON UPDATE CASCADE);
CREATE UNIQUE INDEX "MockWebhook_environmentId_name_key" ON "MockWebhook"("environmentId","name");
