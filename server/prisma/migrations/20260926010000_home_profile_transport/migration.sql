ALTER TABLE "UserPreferences" ADD COLUMN "homeCountry" TEXT;
ALTER TABLE "UserPreferences" ADD COLUMN "homeCity" TEXT;
ALTER TABLE "UserPreferences" ADD COLUMN "homeLatitude" DOUBLE PRECISION;
ALTER TABLE "UserPreferences" ADD COLUMN "homeLongitude" DOUBLE PRECISION;
ALTER TABLE "UserPreferences" ADD COLUMN "transportMode" TEXT NOT NULL DEFAULT 'UNSET';
ALTER TABLE "UserPreferences" ADD COLUMN "onboardingCompletedAt" TIMESTAMP(3);
