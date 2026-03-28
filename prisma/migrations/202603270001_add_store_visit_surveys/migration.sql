-- CreateTable
CREATE TABLE "StoreVisitSurvey" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "couponId" INTEGER NOT NULL,
    "appVisitTrigger" TEXT NOT NULL,
    "storeVisitCount" TEXT NOT NULL,
    "noAppVisitLikelihood" TEXT NOT NULL,
    "storeDiscoverySource" TEXT NOT NULL,
    "storeDiscoverySourceOtherText" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoreVisitSurvey_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StoreVisitSurvey_userId_idx" ON "StoreVisitSurvey"("userId");

-- CreateIndex
CREATE INDEX "StoreVisitSurvey_storeId_idx" ON "StoreVisitSurvey"("storeId");

-- CreateIndex
CREATE INDEX "StoreVisitSurvey_couponId_idx" ON "StoreVisitSurvey"("couponId");

-- AddForeignKey
ALTER TABLE "StoreVisitSurvey" ADD CONSTRAINT "StoreVisitSurvey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreVisitSurvey" ADD CONSTRAINT "StoreVisitSurvey_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreVisitSurvey" ADD CONSTRAINT "StoreVisitSurvey_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "Coupon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;