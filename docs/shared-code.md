# Independent skill folders

`shared/*.mjs` are development sources. `node tools/sync-shared.mjs` copies them byte-for-byte to **both** skills' `scripts/lib/`. `node tools/sync-shared.mjs --check` fails on missing or changed copies and runs in `npm test`. Commit source and copies together. No npm dependencies were added.

Flex's existing `validate.sh`, `preview.mjs`, renderer, calibration tools and golden files remain untouched. Its new library copies are intentionally unused: replacing mature shell validation or device rendering during this feature would risk changes in output or CLI behavior. Rich menu uses the new libraries, adapted from Flex's token precedence, allowlist policy and private Chrome CDP pipe approach. Future Flex migration needs separate compatibility evidence.

The shared device helpers handle ruler scaling and numeric comparison only. Flex's feature-specific Python image analysis stays in place; rich menu has no measurements yet. Never reuse Flex's measured text metrics as rich menu calibration.

To test where sockets are prohibited, set `LINE_TEST_NO_LISTEN=1`; socket-based tests explicitly skip as **not run in sandbox**, while all pure and process tests run. Default `npm test` still runs the fake local server integrations on an unrestricted machine. All tests use fixtures and loopback servers, never LINE or external assets.
