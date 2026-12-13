# Cloudflare migration staging

Production remains on Supabase until the replacement is tested. This branch is not a production cutover.

## Infrastructure confirmed by owner
- D1 binding CARDONES_DB; initial ten tables installed; store paused.
- Private R2 bindings CARDONES_RECEIPTS, CARDONES_PRODUCTS, CARDONES_TESTIMONIALS.
- Cloudflare Access app with owner email policy and one-time PIN. Runtime variables CF_ACCESS_TEAM_DOMAIN, CF_ACCESS_AUD, CF_ACCESS_OWNER_EMAIL.
- Preserve these bindings and existing runtime secrets during deploy; verify Wrangler configuration before merging.

## Implementation sequence
1. Validate Access assertions cryptographically (initial module and tests included). Do not accept unsigned identity headers.
2. Add explicit supported OpenNext adapter dependency and deployment configuration, then access bindings through getCloudflareContext. Pin compatible versions and regenerate lockfile.
3. Inventory every Supabase query, RPC and storage action. Implement equivalent D1 prepared statements and atomic batches, constraints, normalized bank references, audit records, one-use bot tokens and rate limits. Preserve fail-closed store settings.
4. Implement R2 authorized downloads and uploads; no public receipts, no unmoderated testimonial images. Verify file signatures and size limits.
5. Replace admin client login, identity checks, logout, bank-change reauthentication and test checkout authentication. Require same-origin mutation checks and recent strong authentication for bank changes; never silently drop the existing password confirmation safeguard.
6. Migrate catalogue/settings and any actual records/files, reconcile counts. Keep store paused. Test on isolated infrastructure; avoid production DB access from previews.
7. Verify all administrative routes, customer checkout and tracking, concurrent payment submissions, receipt storage, bot protection, email, AI, backup and restore. Confirm public storefront remains public.
8. Only after successful cutover and verified backup, remove Supabase credentials and retire the project.

Reference: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
Reference: https://opennext.js.org/cloudflare/bindings

No live route uses the new verifier yet. No data migration has been performed.
