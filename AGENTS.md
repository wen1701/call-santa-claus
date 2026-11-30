# Call Santa Claus — source repository

- The owner explicitly authorized publishing `zicojiao/call-santa-claus` on 2026-11-30. The separate development repository stays private. Recipes PR text must be reviewed before submission; repository publication does not authorize submitting that PR or deploying.
- Work on main for this authorized release preparation. Keep changes in a few coherent, reviewable commits. Do not import internal development history or rewrite existing remote history without authorization.
- Read README.md, docs/ai/RECIPE.md, docs/assets.md and docs/release-preparation.md before changing the release.
- Payments are disabled in this example, even if a Stripe key is present. Do not enable purchases without a complete, validated payment lifecycle.
- Public scope: reusable integration and minimal example prompts only. Production-tuned prompts, dialogue scripts, selected provider voices and internal operating policies stay in the private repository. Audit code, tests, docs, generated artifacts and Git history before syncing.
- Keep all credentials server-only. Never copy .dev.vars, internal reports, browser data, production analytics IDs, verification files or private account bindings from a deployment repository.
- Configuration must be portable: operator-owned origin and account; no analytics setup is required. Do not deploy to example.com or silently point forks at the live product.
- Preserve call quotas, short-lived RTC/RTM tokens, one-active-call guard, heartbeat/alarm cleanup and explicit provider budget errors. Never fake media success or bypass quotas for a demo.
- English UI strings belong in src/locales/en.json. Mobile bottom tabs and desktop sidebar serve different layouts. Calls have no displayed captions or More menu; local camera is optional, off by default and never published.
- Run npm test, npm run typecheck and npm run build for behavior changes. Provider/physical-device checks are separate and must be reported accurately.
- Keep both READMEs focused on how the app works, provider account setup and running your own instance; the Recipes draft adds deeper implementation decisions without duplicating them. Use only the Agora Conversational AI badge. Preserve Agora referral UTM parameters with a distinct template/operator source.

- Reusable UI updates are synchronized selectively: video-first preparation, call-local draft reset, latest-account-response protection, responsive cards, accessible settings and short policy templates. Keep production-specific capacity referral promotions and server tuning outside this example.
- Character card layout belongs in `src/characters.css`; settings layout belongs in `src/settings.css`.

- Keep the public example focused on building calls. Do not sync analytics scripts, event reporting, tracking IDs, reporting databases, conversion ledgers or unused payment-credit code. Preserve session state, quotas, cleanup and fixed Agora Recipes links; these are not a business-event collector.
