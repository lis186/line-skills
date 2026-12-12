# Add standalone LINE rich menu skill; organize line-skills

Adds offline image/area checks, official JSON validation, numbered menu previews and pt boxes, templates and official-spec references. Renames README/package metadata to line-skills while retaining the Flex skill directory, CLI, documentation and golden output. No new dependencies or version bumps.

Shared modules are vendored into each skill folder so copying one skill works independently. A sync check runs in npm test. Flex's established renderer/validator/preview stay unchanged; its shared copies are intentionally unused to avoid behavior changes.

Verified official constraints include image formats/dimensions/ratio/1 MB, 20 areas, 300/14-character field limits, validation responses and PC unavailability. Exact rich menu Unicode counting and MB byte convention remain qualified. Rich menu device geometry is explicitly uncalibrated.

Validation rerun at `5f0793accb7c8495889cc2f921600d7ab4258eb9`, with product code unchanged from implementation commit bc65712. Later commits touch only docs/pr/; scope proof is in docs/pr/1/code-scope.log and verification.log. `LINE_TEST_NO_LISTEN=1 npm test`: 5 file suites pass; detailed run: 382 cases, 324 pass, 0 fail, 58 skipped (**not run in sandbox**). Unrestricted `npm test` exits 1: file counts 5 total, 3 pass, 2 fail, 0 skipped; socket integrations cannot run here. Golden: 301 pass; security: 6 pass; two mutation probes pass; shared copies match; golden diff is empty.

The implementation-time and sandboxed Chrome attempts failed with `preview=error reason=Chrome exited or pipe failed`. Rerun outside the sandbox at `ea26b9666e2c6377d74e1f7b82f8c73809cf067a` on 2026-12-12: exit 0, [preview.png](preview.png) (1290×1020, 25803 bytes) committed and inspected — six numbered cells 1–6 and the chat bar 「選單 ▼」. Regenerated boxes are identical to the committed boxes.json. Unrestricted `npm test` outside the sandbox at the same commit: 382 tests, 382 pass, 0 fail, 0 skipped. No real-device accuracy is claimed. See [EVIDENCE.md](EVIDENCE.md) and logs under docs/pr/1/ for commands, counts and history.

Existing draft PR: https://github.com/lis186/line-skills/pull/1. Keep it draft; no merge performed. Push result is recorded in [push.log](push.log); this local description has not been applied remotely.
