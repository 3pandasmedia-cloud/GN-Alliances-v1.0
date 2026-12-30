ALTER TABLE "VouchagramOrder"
  ADD COLUMN IF NOT EXISTS "recipientName" TEXT,
  ADD COLUMN IF NOT EXISTS "recipientEmail" TEXT,
  ADD COLUMN IF NOT EXISTS "recipientMobile" TEXT,
  ADD COLUMN IF NOT EXISTS "deliveryMessage" TEXT,
  ADD COLUMN IF NOT EXISTS "emailStatus" TEXT NOT NULL DEFAULT 'NOT_REQUESTED',
  ADD COLUMN IF NOT EXISTS "emailDeliveredAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "emailError" TEXT;

CREATE INDEX IF NOT EXISTS "VouchagramOrder_emailStatus_idx" ON "VouchagramOrder"("emailStatus");
