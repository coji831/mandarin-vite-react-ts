-- CreateTable
CREATE TABLE "CarryoverWeight" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "weight" DOUBLE PRECISION NOT NULL,
    "updated_by_admin_id" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CarryoverWeight_pkey" PRIMARY KEY ("id")
);

