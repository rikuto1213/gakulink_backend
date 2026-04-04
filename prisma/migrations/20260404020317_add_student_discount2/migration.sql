-- CreateTable
CREATE TABLE "StudentDiscount2" (
    "id" SERIAL NOT NULL,
    "chain" TEXT NOT NULL,
    "discount" TEXT,
    "description" TEXT,
    "requirements" TEXT,
    "category" TEXT,
    "url" TEXT,
    "logoUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentDiscount2_pkey" PRIMARY KEY ("id")
);
