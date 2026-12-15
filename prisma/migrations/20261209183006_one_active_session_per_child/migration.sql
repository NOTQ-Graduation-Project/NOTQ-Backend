CREATE UNIQUE INDEX "learning_session_one_active_per_child_idx"
    ON "learning_session" ("child_id")
    WHERE "status" = 'IN_PROGRESS';