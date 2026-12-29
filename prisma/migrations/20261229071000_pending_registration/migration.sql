CREATE TABLE "PendingRegistration" (
  "email" TEXT PRIMARY KEY,
  "locale" TEXT NOT NULL,
  "notice" TEXT NOT NULL,
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
