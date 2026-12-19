DO $$ BEGIN
  CREATE TYPE "otp_purpose" AS ENUM ('register', 'reset');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "email_otps"
  ADD COLUMN IF NOT EXISTS "purpose" "otp_purpose" NOT NULL DEFAULT 'register',
  ADD COLUMN IF NOT EXISTS "payload" JSONB;
