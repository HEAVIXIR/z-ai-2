CREATE TABLE "AppPreviewBackupReplayClaim" (
    "tokenIdHash" TEXT NOT NULL,
    "repositoryId" TEXT NOT NULL,
    "workflowRef" TEXT NOT NULL,
    "workflowRunId" TEXT NOT NULL,
    "workflowRunAttempt" TEXT NOT NULL,
    "sourceSha" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AppPreviewBackupReplayClaim_pkey" PRIMARY KEY ("tokenIdHash")
);

CREATE INDEX "AppPreviewBackupReplayClaim_expiresAt_idx"
    ON "AppPreviewBackupReplayClaim"("expiresAt");

CREATE INDEX "AppPreviewBackupReplayClaim_workflowRunId_workflowRunAttempt_idx"
    ON "AppPreviewBackupReplayClaim"("workflowRunId", "workflowRunAttempt");
