# Data transfer — operator runbook
This utility has no write access to the source and does not execute D1 imports. It is a staging export, not a finished migration.

1. Keep production ordering paused; freeze owner changes, testimonials and traffic writes before the final consistent export. Take a source backup. Paginated reads are not a database snapshot, so compare counts and hashes again before cutover.
2. On a trusted local machine, use the existing Supabase runtime credentials through local environment variables, never chat, GitHub, command-line arguments or logs. Run from the repository with Node 22+ and dependencies installed: `node --import tsx scripts/export-cloudflare-migration.ts`. Set CARDONES_MIGRATION_DIR to a new private absolute directory outside the repository.
3. Review manifest counts and source schema. The source AI table name and all column definitions must be verified; any missing column/table stops export. Private files remain local, not committed. The SQL intentionally uses ordinary INSERT, never INSERT OR REPLACE or silent conflict ignoring.
4. Destination already contains the seeded main settings row. Compare it with the source and replace only through a separately reviewed guarded transaction. Do not run the generated SQL blindly. Store stays paused and bank transfers disabled. Preserve original values in the export for review.
5. Download referenced storage objects using existing authorized source access; verify hashes and sizes, then transfer into private R2 with conditional writes. Product URL rewriting and legacy photo/key normalization require explicit review. Do not remove source objects.
6. Validate source vs destination counts, canonical record hashes, foreign keys, unique normalized bank credits, receipt and photo references, and private access. Import verified historical orders before installing the new order triggers.
7. Re-run reconciliation after any interrupted import; conflicts must stop, not overwrite. Do not delete Supabase until all checks and production tests pass.

The export script has not been executed against the live source. The actual storage copy, conflict-aware import, and reconciliation are still outstanding.
