ALTER TABLE "Environment" ADD COLUMN "inspectorEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Environment" ADD COLUMN "inspectorBodies" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Environment" ADD COLUMN "mockAuthEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Environment" ADD COLUMN "mockAuthPolicies" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "Environment" ADD COLUMN "mockAuthTtl" INTEGER NOT NULL DEFAULT 900;
CREATE TABLE "MockUser" (
 "id" TEXT NOT NULL PRIMARY KEY, "environmentId" TEXT NOT NULL, "username" TEXT NOT NULL,
 "passwordHash" TEXT NOT NULL, "rolesJson" TEXT NOT NULL DEFAULT '[]', "permissionsJson" TEXT NOT NULL DEFAULT '[]',
 "blocked" BOOLEAN NOT NULL DEFAULT false,
 CONSTRAINT "MockUser_environmentId_fkey" FOREIGN KEY ("environmentId") REFERENCES "Environment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "MockUser_environmentId_username_key" ON "MockUser"("environmentId", "username");
