-- Session revocation: JWTs carry the version they were minted with and are
-- rejected once the database value moves ahead.
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
