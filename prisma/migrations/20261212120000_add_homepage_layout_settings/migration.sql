-- Singleton public-homepage layout settings; safe to reconcile after partial Preview rollout.
CREATE TABLE IF NOT EXISTS "HomepageLayoutSettings" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "homepageSectionPaddingTopDesktop" DOUBLE PRECISION,
    "homepageSectionPaddingBottomDesktop" DOUBLE PRECISION,
    "homepageSectionPaddingTopTablet" DOUBLE PRECISION,
    "homepageSectionPaddingBottomTablet" DOUBLE PRECISION,
    "homepageSectionPaddingTopMobile" DOUBLE PRECISION,
    "homepageSectionPaddingBottomMobile" DOUBLE PRECISION,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedBy" TEXT,
    CONSTRAINT "HomepageLayoutSettings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "HomepageLayoutSettings_singleton_id_check" CHECK ("id" = 'main')
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'HomepageLayoutSettings_pkey'
      AND conrelid = '"HomepageLayoutSettings"'::regclass
  ) THEN
    ALTER TABLE "HomepageLayoutSettings"
      ADD CONSTRAINT "HomepageLayoutSettings_pkey" PRIMARY KEY ("id");
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'HomepageLayoutSettings_singleton_id_check'
      AND conrelid = '"HomepageLayoutSettings"'::regclass
  ) THEN
    ALTER TABLE "HomepageLayoutSettings"
      ADD CONSTRAINT "HomepageLayoutSettings_singleton_id_check"
      CHECK ("id" = 'main');
  END IF;
END $$;

INSERT INTO "HomepageLayoutSettings" (
    "id",
    "homepageSectionPaddingTopDesktop",
    "homepageSectionPaddingBottomDesktop",
    "homepageSectionPaddingTopTablet",
    "homepageSectionPaddingBottomTablet",
    "homepageSectionPaddingTopMobile",
    "homepageSectionPaddingBottomMobile",
    "updatedAt"
) VALUES ('main', 0, 0, 0, 0, 0, 0, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
