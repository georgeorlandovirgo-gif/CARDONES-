# Cara: single-agent operating playbooks

Cara uses one existing Cloudflare Workers AI model, with the same activation flags, quota, rate limits and token ceiling. No paid model, extra inference pass, database migration, or new external integration.

## Workflow
1. Normalize the latest question and relevant conversation context.
2. Run privacy and safety gates.
3. Use deterministic toolbox handlers for verified transactions, delivery, private-order routing and supported consultations.
4. Select up to three relevant playbooks for a remaining AI question. Apply the shared workflow, toolbox and quality criteria.
5. Check the returned text in code; reject unsafe, private-data-seeking, malformed or unverified transactional outputs and use the offline guide instead.

## Toolbox
- Live catalogue, store status and approved delivery rates: cloudflare-store / customer-care.
- Product routines, blends, contact information and published guidance: care-knowledge, oil-routines, oil-blends, business-contact.
- Existing customer-care deterministic functions: safety, consultation, packaging and delivery.
- Existing client shopping controls: separate from explanation and care conversations.

## Maintain
Edit src/lib/cara-playbooks.ts for the relevant procedure and completion criteria. Edit the authoritative source (not the prompt) when a verified business policy changes. Add a regression test for each real failure in tests/cara-playbooks.test.ts or the relevant customer-care/shopping suite. Never store customer information or secrets in playbooks. Check examples with ambiguous wording, follow-ups, new topics, unavailability and privacy. Use the normal CI and production deployment process.

The language model's self-review is not independent verification. Output filtering catches selected risks but cannot guarantee semantic accuracy. Use deterministic tools for critical facts; escalate when uncertain. No automatic self-editing or learning from customer messages.
