-- Class packs and memberships (see PassProduct/Pass in schema.prisma), plus
-- the email codes students use to redeem them. Pass -> PassProduct is NO
-- ACTION rather than RESTRICT so deleting an instructor (which cascades to
-- both tables in one statement) isn't blocked mid-cascade.
-- CreateEnum
CREATE TYPE "PassKind" AS ENUM ('PACK', 'MEMBERSHIP');

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "passId" TEXT;

-- CreateTable
CREATE TABLE "PassProduct" (
    "id" TEXT NOT NULL,
    "instructorId" TEXT NOT NULL,
    "kind" "PassKind" NOT NULL,
    "name" TEXT NOT NULL,
    "credits" INTEGER,
    "price" INTEGER NOT NULL,
    "validityDays" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PassProduct_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pass" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "instructorId" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "studentEmail" TEXT NOT NULL,
    "studentPhone" TEXT,
    "kind" "PassKind" NOT NULL,
    "name" TEXT NOT NULL,
    "credits" INTEGER,
    "startsAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "amount" INTEGER NOT NULL,
    "currency" "CurrencyCode" NOT NULL,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "paystackReference" TEXT,
    "paystackFee" DOUBLE PRECISION,
    "source" "BookingSource" NOT NULL DEFAULT 'ONLINE',
    "reminderSentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pass_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentCode" (
    "id" TEXT NOT NULL,
    "instructorId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PassProduct_instructorId_idx" ON "PassProduct"("instructorId");

-- CreateIndex
CREATE UNIQUE INDEX "Pass_paystackReference_key" ON "Pass"("paystackReference");

-- CreateIndex
CREATE INDEX "Pass_instructorId_studentEmail_idx" ON "Pass"("instructorId", "studentEmail");

-- CreateIndex
CREATE UNIQUE INDEX "StudentCode_instructorId_email_key" ON "StudentCode"("instructorId", "email");

-- CreateIndex
CREATE INDEX "Booking_passId_idx" ON "Booking"("passId");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_passId_fkey" FOREIGN KEY ("passId") REFERENCES "Pass"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PassProduct" ADD CONSTRAINT "PassProduct_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "Instructor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pass" ADD CONSTRAINT "Pass_productId_fkey" FOREIGN KEY ("productId") REFERENCES "PassProduct"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pass" ADD CONSTRAINT "Pass_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "Instructor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentCode" ADD CONSTRAINT "StudentCode_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "Instructor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
