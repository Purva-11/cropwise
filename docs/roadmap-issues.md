# Roadmap issue drafts

These are paste-ready drafts only. No GitHub issues have been opened.

## 1. Add authentication and per-farmer data isolation

### Summary
Add authenticated farmer accounts and enforce authorization for every field, sensor, diagnosis,
and activity record. Current API records are not tenant-scoped, so CropWise must remain demo-only.

### Acceptance criteria
- Farmers can sign in and access only their own farms and records.
- Every read/write endpoint verifies ownership server-side.
- Database schema and policies support tenant isolation; service-role access cannot bypass API checks.
- Tests cover cross-farmer access denial and unauthenticated requests.
- README and demo-data warning are updated only after the security behavior is verified.

## 2. Expand automated tests and CI coverage

### Summary
Build focused automated tests beyond the current syntax checks and endpoint smoke checks, and run
them consistently in CI.

### Acceptance criteria
- Add automated tests for server validation, provider fallbacks, authentication/authorization,
  CORS, and rate-limit behavior as those features mature.
- Keep endpoint smoke checks deterministic and avoid depending on live public providers.
- CI runs install, tests, syntax checks, and production build on pull requests.
- Test failures produce actionable diagnostics.

## 3. Persist AppEEARS workflows

### Summary
Replace the in-memory AppEEARS task status with durable task records and a verified results flow.

### Acceptance criteria
- Persist task identifiers, status transitions, timestamps, requested coordinates, and failure details.
- Poll or retrieve task status without submitting duplicate jobs after restart.
- Download and validate result artifacts before exposing them to the client.
- Handle credentials and task ownership safely; document service limits and retries.
- Add tests for submission, polling, retries, failures, and completed results.

## 4. Optimise the client bundle

### Summary
Reduce initial JavaScript download and improve client startup performance; the current Vite build
reports a chunk above its 500 kB advisory.

### Acceptance criteria
- Identify heavy modules and introduce route-level or component-level code splitting where useful.
- Avoid loading map/chart code on routes that do not use it.
- Record before/after compressed bundle sizes and verify all routes still work.
- Keep production build output free of chunk-size warnings or document an evidence-based threshold.

## 5. Complete localisation

### Summary
Finish English, Hindi, and Marathi localisation across every user-facing screen and message.

### Acceptance criteria
- Replace remaining hard-coded interface text with translation keys.
- Provide complete, reviewed locale values for English, Hindi, and Marathi.
- Ensure validation, provider errors, loading states, and accessibility labels are translated.
- Add checks for missing keys and verify layout with longer translated strings.
