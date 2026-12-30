CREATE TABLE "VouchagramApiConfig" (
    "id" TEXT NOT NULL,
    "integrationName" TEXT NOT NULL DEFAULT 'GYFTR by Vouchagram',
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "environment" TEXT NOT NULL DEFAULT 'sandbox',
    "baseUrl" TEXT NOT NULL,
    "username" TEXT,
    "passwordEncrypted" TEXT,
    "providerKeyEncrypted" TEXT,
    "providerIvEncrypted" TEXT,
    "requestTimeoutMs" INTEGER NOT NULL DEFAULT 120000,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "VouchagramApiConfig_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "VouchagramApiTestLog" (
    "id" TEXT NOT NULL,
    "apiName" TEXT NOT NULL,
    "environment" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "httpStatus" INTEGER,
    "responseTimeMs" INTEGER,
    "message" TEXT NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VouchagramApiTestLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "VouchagramOrder" (
    "id" TEXT NOT NULL,
    "externalOrderId" TEXT NOT NULL,
    "brandProductCode" TEXT NOT NULL,
    "brandName" TEXT,
    "denomination" DOUBLE PRECISION NOT NULL,
    "quantity" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "voucherGuid" TEXT,
    "voucherData" JSONB,
    "recipientName" TEXT,
    "recipientEmail" TEXT,
    "recipientMobile" TEXT,
    "deliveryMessage" TEXT,
    "emailStatus" TEXT NOT NULL DEFAULT 'NOT_REQUESTED',
    "emailDeliveredAt" TIMESTAMP(3),
    "emailError" TEXT,
    "providerResponse" JSONB,
    "statusResponse" JSONB,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "VouchagramOrder_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "VouchagramOrder_externalOrderId_key" ON "VouchagramOrder"("externalOrderId");
CREATE INDEX "VouchagramApiTestLog_createdAt_idx" ON "VouchagramApiTestLog"("createdAt");
CREATE INDEX "VouchagramApiTestLog_apiName_status_idx" ON "VouchagramApiTestLog"("apiName", "status");
CREATE INDEX "VouchagramOrder_status_idx" ON "VouchagramOrder"("status");
CREATE INDEX "VouchagramOrder_createdAt_idx" ON "VouchagramOrder"("createdAt");
CREATE INDEX "VouchagramOrder_emailStatus_idx" ON "VouchagramOrder"("emailStatus");
