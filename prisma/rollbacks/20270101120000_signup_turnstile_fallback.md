# Rollback for email verification

Deploy with MINDWINK_SIGNUP_FALLBACK unset or 0. Check that the migration
succeeded and that all old authentication instances have drained before
setting the runtime variable to 1 and redeploying the same revision.

To roll back, set MINDWINK_SIGNUP_FALLBACK=0 and redeploy the guarded
revision. Wait for healthy status and check the running revision and flag.
This disables email registration and resends, including requests from cached
forms. Existing confirmation links and the login check remain active.
Never run a pre-migration login handler while pending accounts exist.
Keep all three nullable columns. No data restoration or founder changes.
Rehearse with tests/signup-recovery.test.ts using the isolated database.
