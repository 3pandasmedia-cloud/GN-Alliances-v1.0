ALTER TABLE "LakeeshopOrder" ADD COLUMN IF NOT EXISTS "retentionUntil" TIMESTAMP(3);
UPDATE "LakeeshopOrder" SET "retentionUntil" = "createdAt" + INTERVAL '1 year' WHERE "retentionUntil" IS NULL;
ALTER TABLE "LakeeshopOrder" ALTER COLUMN "retentionUntil" SET NOT NULL;
CREATE INDEX IF NOT EXISTS "LakeeshopOrder_retentionUntil_idx" ON "LakeeshopOrder"("retentionUntil");

ALTER TABLE "VouchagramOrder" ADD COLUMN IF NOT EXISTS "retentionUntil" TIMESTAMP(3);
UPDATE "VouchagramOrder" SET "retentionUntil" = "createdAt" + INTERVAL '1 year' WHERE "retentionUntil" IS NULL;
ALTER TABLE "VouchagramOrder" ALTER COLUMN "retentionUntil" SET NOT NULL;
CREATE INDEX IF NOT EXISTS "VouchagramOrder_retentionUntil_idx" ON "VouchagramOrder"("retentionUntil");
